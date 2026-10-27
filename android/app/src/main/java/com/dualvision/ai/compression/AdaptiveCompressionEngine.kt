package com.dualvision.ai.compression

import android.content.Context
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import kotlin.math.log2

data class CompressionResult(
    val compressedBytes: ByteArray,
    val originalSizeBytes: Long,
    val compressedSizeBytes: Long,
    val qualityUsed: Int,
    val format: String,
    val entropy: Float,
    val savingsPercent: Float
)

class AdaptiveCompressionEngine(private val context: Context) {

    fun calculateEntropy(bitmap: Bitmap): Float {
        val width = bitmap.width
        val height = bitmap.height
        val totalPixels = (width * height).toFloat()
        val hist = IntArray(256)

        val pixels = IntArray(width * height)
        bitmap.getPixels(pixels, 0, width, 0, 0, width, height)

        for (p in pixels) {
            val lum = ((p shr 16 and 0xFF) * 0.299f + (p shr 8 and 0xFF) * 0.587f + (p and 0xFF) * 0.114f).toInt()
            hist[lum.coerceIn(0, 255)]++
        }

        var entropy = 0f
        for (count in hist) {
            if (count > 0) {
                val p = count / totalPixels
                entropy -= (p * (log2(p.toDouble()))).toFloat()
            }
        }
        return entropy
    }

    suspend fun compressAdaptively(bitmap: Bitmap): CompressionResult = withContext(Dispatchers.IO) {
        val originalSize = (bitmap.allocationByteCount).toLong()
        val entropy = calculateEntropy(bitmap)
        val isWifi = isConnectedToWifi()

        var quality = if (isWifi) 88 else 72

        if (entropy > 7.0f) {
            quality = (quality + 6).coerceAtMost(95)
        } else if (entropy < 5.0f) {
            quality = (quality - 10).coerceAtLeast(45)
        }

        val outputStream = ByteArrayOutputStream()
        val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Bitmap.CompressFormat.WEBP_LOSSY
        } else {
            Bitmap.CompressFormat.JPEG
        }

        bitmap.compress(format, quality, outputStream)
        val bytes = outputStream.toByteArray()
        val compressedSize = bytes.size.toLong()
        val savings = if (originalSize > 0) ((originalSize - compressedSize).toFloat() / originalSize.toFloat()) * 100f else 0f

        CompressionResult(
            compressedBytes = bytes,
            originalSizeBytes = originalSize,
            compressedSizeBytes = compressedSize,
            qualityUsed = quality,
            format = format.name,
            entropy = entropy,
            savingsPercent = savings.coerceAtLeast(0f)
        )
    }

    private fun isConnectedToWifi(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
    }
}
