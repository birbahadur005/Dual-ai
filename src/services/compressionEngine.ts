/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CompressionStats, NetworkType } from '../types/camera';

export class CompressionEngine {
  /**
   * Calculates Shannon Entropy of an image (0 to 8 bits/pixel)
   * High entropy = rich details/textures; Low entropy = flat/smooth regions
   */
  static calculateEntropy(imageData: ImageData): number {
    const data = imageData.data;
    const histogram = new Uint32Array(256);
    const totalPixels = imageData.width * imageData.height;

    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      histogram[lum]++;
    }

    let entropy = 0;
    for (let i = 0; i < 256; i++) {
      if (histogram[i] > 0) {
        const p = histogram[i] / totalPixels;
        entropy -= p * Math.log2(p);
      }
    }
    return entropy;
  }

  /**
   * Computes adaptive quality factor (0.1 to 0.95) based on entropy and current network
   */
  static getAdaptiveQuality(entropy: number, network: NetworkType): number {
    let baseQuality: number;

    switch (network) {
      case 'wifi':
        baseQuality = 0.88;
        break;
      case 'cellular_5g':
        baseQuality = 0.78;
        break;
      case 'cellular_4g':
        baseQuality = 0.68;
        break;
      case 'metered':
      default:
        baseQuality = 0.52;
        break;
    }

    // High entropy (e.g. foliage, textiles > 7.0) requires slightly higher quality
    // Low entropy (e.g. clear skies, solid backgrounds < 5.0) can be compressed further
    if (entropy > 7.2) {
      baseQuality = Math.min(0.95, baseQuality + 0.06);
    } else if (entropy < 5.5) {
      baseQuality = Math.max(0.45, baseQuality - 0.08);
    }

    return Math.round(baseQuality * 100) / 100;
  }

  /**
   * Compress a data URL or image source using canvas and adaptive quality
   */
  static async compressImage(
    dataUrl: string,
    network: NetworkType,
    preferredFormat: 'JPEG' | 'WEBP' | 'HEIC' = 'WEBP'
  ): Promise<{
    compressedUrl: string;
    originalBytes: number;
    compressedBytes: number;
    quality: number;
  }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          const estimated = Math.round((dataUrl.length * 3) / 4);
          resolve({ compressedUrl: dataUrl, originalBytes: estimated, compressedBytes: estimated, quality: 0.8 });
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const entropy = this.calculateEntropy(imgData);
        const quality = this.getAdaptiveQuality(entropy, network);

        const mime = preferredFormat === 'WEBP' ? 'image/webp' : 'image/jpeg';
        const compressedUrl = canvas.toDataURL(mime, quality);

        // Calculate byte sizes
        const originalBytes = Math.round((dataUrl.length * 3) / 4);
        const compressedBytes = Math.round((compressedUrl.length * 3) / 4);

        resolve({
          compressedUrl,
          originalBytes,
          compressedBytes,
          quality: Math.round(quality * 100),
        });
      };
      img.onerror = () => {
        const est = Math.round((dataUrl.length * 3) / 4);
        resolve({ compressedUrl: dataUrl, originalBytes: est, compressedBytes: est, quality: 80 });
      };
      img.src = dataUrl;
    });
  }

  /**
   * Runs adaptive compression on both front and back images and computes full savings
   */
  static async processDualCompression(
    frontUrl: string,
    backUrl: string,
    network: NetworkType
  ): Promise<{
    frontCompressedUrl: string;
    backCompressedUrl: string;
    stats: CompressionStats;
  }> {
    const t0 = performance.now();
    const [frontRes, backRes] = await Promise.all([
      this.compressImage(frontUrl, network, 'WEBP'),
      this.compressImage(backUrl, network, 'WEBP'),
    ]);

    const totalOriginalBytes = frontRes.originalBytes + backRes.originalBytes;
    const totalCompressedBytes = frontRes.compressedBytes + backRes.compressedBytes;
    const bytesSaved = Math.max(0, totalOriginalBytes - totalCompressedBytes);
    const savingsPercentage = totalOriginalBytes > 0 ? Math.round((bytesSaved / totalOriginalBytes) * 100) : 0;
    const duration = Math.round(performance.now() - t0);

    const stats: CompressionStats = {
      originalFrontBytes: frontRes.originalBytes,
      originalBackBytes: backRes.originalBytes,
      compressedFrontBytes: frontRes.compressedBytes,
      compressedBackBytes: backRes.compressedBytes,
      totalOriginalBytes,
      totalCompressedBytes,
      bytesSaved,
      savingsPercentage,
      compressionFormat: 'WEBP',
      adaptiveQualityFront: frontRes.quality,
      adaptiveQualityBack: backRes.quality,
      networkUsed: network,
      processingDurationMs: duration,
    };

    return {
      frontCompressedUrl: frontRes.compressedUrl,
      backCompressedUrl: backRes.compressedUrl,
      stats,
    };
  }

  /**
   * Video Frame Differencing to drop redundant frames
   * Returns difference percentage (0 to 100)
   */
  static computeFrameDifference(prevFrame: ImageData, currFrame: ImageData): number {
    const prev = prevFrame.data;
    const curr = currFrame.data;
    const len = prev.length;
    let diffCount = 0;
    const threshold = 18; // Per-channel color delta threshold
    const step = 8; // Step sampling for real-time video 60fps throughput

    let samples = 0;
    for (let i = 0; i < len; i += step * 4) {
      const dr = Math.abs(prev[i] - curr[i]);
      const dg = Math.abs(prev[i + 1] - curr[i + 1]);
      const db = Math.abs(prev[i + 2] - curr[i + 2]);
      if (dr + dg + db > threshold * 3) {
        diffCount++;
      }
      samples++;
    }

    return samples > 0 ? (diffCount / samples) * 100 : 0;
  }
}
