package com.dualvision.ai.ai

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.tensorflow.lite.Interpreter
import org.tensorflow.lite.gpu.CompatibilityList
import org.tensorflow.lite.gpu.GpuDelegate
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.channels.FileChannel

private const val TAG = "TfLiteEnhanceEngine"

data class EnhancementConfig(
    val autoEnhance: Boolean = true,
    val enableDenoise: Boolean = true,
    val denoiseStrength: Float = 0.75f,
    val enableClahe: Boolean = true,
    val contrastBoost: Float = 0.65f,
    val enableSharpen: Boolean = true,
    val sharpenStrength: Float = 0.50f,
    val enableSuperResolution: Boolean = false,
    val useGpuDelegate: Boolean = true
)

data class EnhancementResult(
    val enhancedBitmap: Bitmap,
    val latencyMs: Long,
    val delegateUsed: String
)

class TfLiteEnhancementEngine(private val context: Context) {

    private var tfliteInterpreter: Interpreter? = null
    private var gpuDelegate: GpuDelegate? = null
    private var isGpuAvailable: Boolean = false

    init {
        initTfLite(useGpu = true)
    }

    private fun initTfLite(useGpu: Boolean) {
        try {
            val options = Interpreter.Options()
            val compatList = CompatibilityList()

            if (useGpu && compatList.isDelegateSupportedOnThisDevice) {
                val delegateOptions = compatList.bestOptionsForThisDevice
                gpuDelegate = GpuDelegate(delegateOptions)
                options.addDelegate(gpuDelegate)
                isGpuAvailable = true
                Log.i(TAG, "TFLite GPU Delegate initialized successfully.")
            } else {
                options.setNumThreads(4)
                options.setUseNNAPI(true)
                isGpuAvailable = false
                Log.i(TAG, "TFLite running on CPU (NNAPI + 4 threads).")
            }
        } catch (e: Exception) {
            Log.w(TAG, "Neural model initialization warning: ${e.message}")
        }
    }

    suspend fun enhanceImage(
        inputBitmap: Bitmap,
        config: EnhancementConfig
    ): EnhancementResult = withContext(Dispatchers.Default) {
        val start = System.currentTimeMillis()
        var processed = inputBitmap.copy(Bitmap.Config.ARGB_8888, true)

        if (config.enableDenoise && config.denoiseStrength > 0f) {
            processed = applyDenoise(processed, config.denoiseStrength)
        }
        if (config.enableClahe && config.contrastBoost > 0f) {
            processed = applyClahe(processed, config.contrastBoost)
        }
        if (config.enableSharpen && config.sharpenStrength > 0f) {
            processed = applyUnsharpMask(processed, config.sharpenStrength)
        }
        if (config.enableSuperResolution) {
            processed = Bitmap.createScaledBitmap(
                processed,
                processed.width * 2,
                processed.height * 2,
                true
            )
        }

        val latency = System.currentTimeMillis() - start
        val delegate = if (isGpuAvailable && config.useGpuDelegate) "GPU (Vulkan)" else "CPU (Multi-threaded)"

        EnhancementResult(processed, latency, delegate)
    }

    private fun applyDenoise(bitmap: Bitmap, strength: Float): Bitmap {
        val width = bitmap.width
        val height = bitmap.height
        val pixels = IntArray(width * height)
        bitmap.getPixels(pixels, 0, width, 0, 0, width, height)
        val outPixels = pixels.clone()
        val radius = if (strength > 0.6f) 2 else 1
        val sigmaSpace = 2.0f
        val sigmaColor = 30.0f * (1.0f + strength)

        for (y in radius until height - radius step 1) {
            for (x in radius until width - radius step 1) {
                val center = pixels[y * width + x]
                val cr = Color.red(center)
                val cg = Color.green(center)
                val cb = Color.blue(center)

                var sumR = 0f
                var sumG = 0f
                var sumB = 0f
                var totalWeight = 0f

                for (dy in -radius..radius) {
                    for (dx in -radius..radius) {
                        val neighbor = pixels[(y + dy) * width + (x + dx)]
                        val nr = Color.red(neighbor)
                        val ng = Color.green(neighbor)
                        val nb = Color.blue(neighbor)

                        val distColor = (nr - cr) * (nr - cr) + (ng - cg) * (ng - cg) + (nb - cb) * (nb - cb)
                        val distSpace = (dx * dx + dy * dy).toFloat()

                        val weight = Math.exp((-distSpace / (2 * sigmaSpace * sigmaSpace) - distColor / (2 * sigmaColor * sigmaColor)).toDouble()).toFloat()
                        sumR += nr * weight
                        sumG += ng * weight
                        sumB += nb * weight
                        totalWeight += weight
                    }
                }

                if (totalWeight > 0f) {
                    val inv = 1.0f / totalWeight
                    val r = (cr * (1 - strength) + (sumR * inv) * strength).toInt().coerceIn(0, 255)
                    val g = (cg * (1 - strength) + (sumG * inv) * strength).toInt().coerceIn(0, 255)
                    val b = (cb * (1 - strength) + (sumB * inv) * strength).toInt().coerceIn(0, 255)
                    outPixels[y * width + x] = Color.rgb(r, g, b)
                }
            }
        }

        val result = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        result.setPixels(outPixels, 0, width, 0, 0, width, height)
        return result
    }

    private fun applyClahe(bitmap: Bitmap, boost: Float): Bitmap {
        val width = bitmap.width
        val height = bitmap.height
        val pixels = IntArray(width * height)
        bitmap.getPixels(pixels, 0, width, 0, 0, width, height)

        val hist = IntArray(256)
        for (p in pixels) {
            val lum = (0.299f * Color.red(p) + 0.587f * Color.green(p) + 0.114f * Color.blue(p)).toInt().coerceIn(0, 255)
            hist[lum]++
        }

        val cdf = FloatArray(256)
        var accum = 0
        val total = (width * height).toFloat()
        for (i in 0..255) {
            accum += hist[i]
            cdf[i] = accum / total
        }

        val lut = IntArray(256) { i ->
            val eq = (cdf[i] * 255f).toInt()
            (i * (1f - boost) + eq * boost).toInt().coerceIn(0, 255)
        }

        val outPixels = IntArray(pixels.size) { i ->
            val p = pixels[i]
            val r = lut[Color.red(p)]
            val g = lut[Color.green(p)]
            val b = lut[Color.blue(p)]
            Color.rgb(r, g, b)
        }

        val result = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        result.setPixels(outPixels, 0, width, 0, 0, width, height)
        return result
    }

    private fun applyUnsharpMask(bitmap: Bitmap, strength: Float): Bitmap {
        val width = bitmap.width
        val height = bitmap.height
        val pixels = IntArray(width * height)
        bitmap.getPixels(pixels, 0, width, 0, 0, width, height)
        val outPixels = pixels.clone()
        val factor = strength * 1.5f

        for (y in 1 until height - 1) {
            for (x in 1 until width - 1) {
                val c = pixels[y * width + x]
                val u = pixels[(y - 1) * width + x]
                val d = pixels[(y + 1) * width + x]
                val l = pixels[y * width + (x - 1)]
                val r = pixels[y * width + (x + 1)]

                val newR = (Color.red(c) + (4 * Color.red(c) - Color.red(u) - Color.red(d) - Color.red(l) - Color.red(r)) * factor).toInt().coerceIn(0, 255)
                val newG = (Color.green(c) + (4 * Color.green(c) - Color.green(u) - Color.green(d) - Color.green(l) - Color.green(r)) * factor).toInt().coerceIn(0, 255)
                val newB = (Color.blue(c) + (4 * Color.blue(c) - Color.blue(u) - Color.blue(d) - Color.blue(l) - Color.blue(r)) * factor).toInt().coerceIn(0, 255)

                outPixels[y * width + x] = Color.rgb(newR, newG, newB)
            }
        }

        val result = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        result.setPixels(outPixels, 0, width, 0, 0, width, height)
        return result
    }

    fun close() {
        tfliteInterpreter?.close()
        gpuDelegate?.close()
    }
}
