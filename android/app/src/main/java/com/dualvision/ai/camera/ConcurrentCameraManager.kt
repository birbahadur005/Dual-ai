package com.dualvision.ai.camera

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.util.Log
import androidx.camera.core.*
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.concurrent.Executors
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.coroutines.suspendCancellableCoroutine

private const val TAG = "ConcurrentCameraMgr"

data class CameraCaptureResult(
    val frontBitmap: Bitmap,
    val backBitmap: Bitmap,
    val isConcurrent: Boolean,
    val captureTimeMs: Long
)

class ConcurrentCameraManager(private val context: Context) {

    private val cameraExecutor = Executors.newSingleThreadExecutor()
    private var cameraProvider: ProcessCameraProvider? = null

    private var frontImageCapture: ImageCapture? = null
    private var backImageCapture: ImageCapture? = null

    private val _isConcurrentSupported = MutableStateFlow(false)
    val isConcurrentSupported: StateFlow<Boolean> = _isConcurrentSupported.asStateFlow()

    private val _isInitialized = MutableStateFlow(false)
    val isInitialized: StateFlow<Boolean> = _isInitialized.asStateFlow()

    /**
     * Checks if the device hardware supports concurrent front & back streaming
     */
    suspend fun initialize(): ProcessCameraProvider = suspendCancellableCoroutine { cont ->
        val future = ProcessCameraProvider.getInstance(context)
        future.addListener({
            try {
                val provider = future.get()
                this.cameraProvider = provider

                val availableConcurrentCameras = provider.availableConcurrentCameraInfos
                val hasConcurrent = availableConcurrentCameras.any { combo ->
                    val hasFront = combo.any { it.lensFacing == CameraSelector.LENS_FACING_FRONT }
                    val hasBack = combo.any { it.lensFacing == CameraSelector.LENS_FACING_BACK }
                    hasFront && hasBack
                }

                _isConcurrentSupported.value = hasConcurrent
                _isInitialized.value = true
                Log.d(TAG, "Camera initialized. Concurrent camera supported: $hasConcurrent")
                cont.resume(provider)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to get CameraProvider", e)
                cont.resumeWithException(e)
            }
        }, ContextCompat.getMainExecutor(context))
    }

    fun bindCameras(
        lifecycleOwner: LifecycleOwner,
        frontPreviewView: PreviewView,
        backPreviewView: PreviewView
    ) {
        val provider = cameraProvider ?: return
        provider.unbindAll()

        val frontSelector = CameraSelector.Builder()
            .requireLensFacing(CameraSelector.LENS_FACING_FRONT)
            .build()

        val backSelector = CameraSelector.Builder()
            .requireLensFacing(CameraSelector.LENS_FACING_BACK)
            .build()

        frontImageCapture = ImageCapture.Builder()
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .setTargetRotation(frontPreviewView.display?.rotation ?: 0)
            .build()

        backImageCapture = ImageCapture.Builder()
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .setTargetRotation(backPreviewView.display?.rotation ?: 0)
            .build()

        // Fallback or concurrent binding
        val backPreview = Preview.Builder().build().also {
            it.setSurfaceProvider(backPreviewView.surfaceProvider)
        }
        val frontPreview = Preview.Builder().build().also {
            it.setSurfaceProvider(frontPreviewView.surfaceProvider)
        }

        try {
            provider.bindToLifecycle(lifecycleOwner, backSelector, backPreview, backImageCapture)
            provider.bindToLifecycle(lifecycleOwner, frontSelector, frontPreview, frontImageCapture)
        } catch (e: Exception) {
            Log.w(TAG, "Single stream fallback mode active: ${e.message}")
            provider.unbindAll()
            provider.bindToLifecycle(lifecycleOwner, backSelector, backPreview, backImageCapture)
        }
    }

    suspend fun captureDual(): CameraCaptureResult = withContext(Dispatchers.IO) {
        val startTime = System.currentTimeMillis()

        if (_isConcurrentSupported.value && frontImageCapture != null && backImageCapture != null) {
            val frontDeferred = async { captureSingle(frontImageCapture!!) }
            val backDeferred = async { captureSingle(backImageCapture!!) }

            val frontBitmap = frontDeferred.await()
            val backBitmap = backDeferred.await()
            val duration = System.currentTimeMillis() - startTime

            return@withContext CameraCaptureResult(
                frontBitmap = frontBitmap,
                backBitmap = backBitmap,
                isConcurrent = true,
                captureTimeMs = duration
            )
        } else {
            val backBitmap = captureSingle(backImageCapture ?: throw IllegalStateException("Back camera not bound"))
            val frontBitmap = captureSingle(frontImageCapture ?: backImageCapture!!)
            val duration = System.currentTimeMillis() - startTime

            return@withContext CameraCaptureResult(
                frontBitmap = frontBitmap,
                backBitmap = backBitmap,
                isConcurrent = false,
                captureTimeMs = duration
            )
        }
    }

    private suspend fun captureSingle(imageCapture: ImageCapture): Bitmap =
        suspendCancellableCoroutine { continuation ->
            imageCapture.takePicture(
                cameraExecutor,
                object : ImageCapture.OnImageCapturedCallback() {
                    override fun onCaptureSuccess(image: ImageProxy) {
                        val bitmap = imageProxyToBitmap(image)
                        image.close()
                        continuation.resume(bitmap)
                    }

                    override fun onError(exception: ImageCaptureException) {
                        Log.e(TAG, "Image capture failed: ${exception.message}", exception)
                        continuation.resumeWithException(exception)
                    }
                }
            )
        }

    private fun imageProxyToBitmap(image: ImageProxy): Bitmap {
        val plane = image.planes[0]
        val buffer = plane.buffer
        val bytes = ByteArray(buffer.remaining())
        buffer.get(bytes)
        val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        val rotation = image.imageInfo.rotationDegrees
        return if (rotation != 0) {
            val matrix = Matrix().apply { postRotate(rotation.toFloat()) }
            Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        } else {
            bitmap
        }
    }

    fun shutdown() {
        cameraExecutor.shutdown()
        cameraProvider?.unbindAll()
    }
}
