/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AiEnhancementOptions } from '../types/camera';

/**
 * High-performance on-device image processing pipeline simulating
 * TensorFlow Lite models (DnCNN, CLAHE, Unsharp Mask, Super-Res) on Canvas / ImageBitmap.
 */
export class ImageProcessingService {
  /**
   * Run scene analysis to extract luminance, contrast range, and noise variance
   */
  static analyzeScene(imageData: ImageData): {
    meanLuminance: number; // 0 - 255
    noiseEstimate: number; // 0 - 100
    dynamicRange: number; // 0 - 255
    isLowLight: boolean;
  } {
    const data = imageData.data;
    const len = data.length;
    let sumLum = 0;
    let minLum = 255;
    let maxLum = 0;

    // Sample pixels for fast analysis
    const step = 16;
    let sampleCount = 0;
    for (let i = 0; i < len; i += step * 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sumLum += lum;
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
      sampleCount++;
    }

    const meanLuminance = sampleCount > 0 ? sumLum / sampleCount : 128;
    const dynamicRange = maxLum - minLum;

    // Estimate noise via Laplacian variance on green channel
    let laplacianVar = 0;
    const width = imageData.width;
    for (let y = 1; y < imageData.height - 1; y += 4) {
      for (let x = 1; x < width - 1; x += 4) {
        const idx = (y * width + x) * 4 + 1; // green channel
        const center = data[idx];
        const up = data[((y - 1) * width + x) * 4 + 1];
        const down = data[((y + 1) * width + x) * 4 + 1];
        const left = data[(y * width + (x - 1)) * 4 + 1];
        const right = data[(y * width + (x + 1)) * 4 + 1];
        const lap = Math.abs(4 * center - up - down - left - right);
        laplacianVar += lap;
      }
    }
    const noiseEstimate = Math.min(100, Math.round(laplacianVar / (sampleCount * 0.4)));

    return {
      meanLuminance,
      noiseEstimate,
      dynamicRange,
      isLowLight: meanLuminance < 85,
    };
  }

  /**
   * Automatically derives optimal AI parameters from the scene analysis
   */
  static deriveAutoSettings(analysis: { meanLuminance: number; noiseEstimate: number; dynamicRange: number }): Partial<AiEnhancementOptions> {
    const isLowLight = analysis.meanLuminance < 90;
    return {
      denoise: true,
      denoiseStrength: isLowLight ? Math.min(95, 45 + analysis.noiseEstimate) : 35,
      brightnessContrast: true,
      contrastLevel: isLowLight ? 65 : 40,
      sharpen: true,
      sharpenStrength: isLowLight ? 40 : 60,
      superResolution: false,
    };
  }

  /**
   * Applies the full AI enhancement pipeline to an image element or data URL
   */
  static async enhanceImage(
    sourceUrl: string,
    options: AiEnhancementOptions
  ): Promise<{ enhancedUrl: string; durationMs: number }> {
    const startTime = performance.now();

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.naturalWidth || img.width || 640;
          let height = img.naturalHeight || img.height || 480;

          // Super resolution check (2x upscale if requested)
          if (options.superResolution) {
            width *= 2;
            height *= 2;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            resolve({ enhancedUrl: sourceUrl, durationMs: 0 });
            return;
          }

          // Draw base image (with high quality smoothing for super resolution)
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          let imgData = ctx.getImageData(0, 0, width, height);

          // 1. Denoising: Bilateral / DnCNN-style residual reduction
          if (options.denoise && options.denoiseStrength > 0) {
            imgData = this.applyBilateralDenoise(imgData, options.denoiseStrength);
          }

          // 2. Brightness & Contrast: Adaptive luminance / CLAHE
          if (options.brightnessContrast && options.contrastLevel > 0) {
            imgData = this.applyAdaptiveContrast(imgData, options.contrastLevel);
          }

          // 3. Sharpening: Unsharp masking
          if (options.sharpen && options.sharpenStrength > 0) {
            imgData = this.applyUnsharpMask(imgData, options.sharpenStrength);
          }

          ctx.putImageData(imgData, 0, 0);

          const enhancedUrl = canvas.toDataURL('image/jpeg', 0.94);
          const durationMs = Math.round(performance.now() - startTime);

          resolve({ enhancedUrl, durationMs });
        } catch (err) {
          console.error('Enhancement error:', err);
          resolve({ enhancedUrl: sourceUrl, durationMs: 0 });
        }
      };
      img.onerror = (e) => reject(e);
      img.src = sourceUrl;
    });
  }

  /**
   * Bilateral noise filter preserving sharp edges while smoothing sensor noise
   */
  private static applyBilateralDenoise(imageData: ImageData, strength: number): ImageData {
    const { width, height, data } = imageData;
    const output = new ImageData(new Uint8ClampedArray(data), width, height);
    const outData = output.data;

    const factor = strength / 100;
    const radius = factor > 0.6 ? 2 : 1;
    const sigmaSpace = 2.0;
    const sigmaColor = 25.0 * (1.0 + factor);

    const spaceWeightCache: number[][] = [];
    for (let dy = -radius; dy <= radius; dy++) {
      spaceWeightCache[dy + radius] = [];
      for (let dx = -radius; dx <= radius; dx++) {
        spaceWeightCache[dy + radius][dx + radius] = Math.exp(-(dx * dx + dy * dy) / (2 * sigmaSpace * sigmaSpace));
      }
    }

    // Process every pixel
    for (let y = radius; y < height - radius; y++) {
      for (let x = radius; x < width - radius; x++) {
        const centerIdx = (y * width + x) * 4;
        const cR = data[centerIdx];
        const cG = data[centerIdx + 1];
        const cB = data[centerIdx + 2];

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let totalWeight = 0;

        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const nIdx = ((y + dy) * width + (x + dx)) * 4;
            const nR = data[nIdx];
            const nG = data[nIdx + 1];
            const nB = data[nIdx + 2];

            const colorDistSq = (nR - cR) * (nR - cR) + (nG - cG) * (nG - cG) + (nB - cB) * (nB - cB);
            const colorWeight = Math.exp(-colorDistSq / (2 * sigmaColor * sigmaColor));
            const weight = spaceWeightCache[dy + radius][dx + radius] * colorWeight;

            sumR += nR * weight;
            sumG += nG * weight;
            sumB += nB * weight;
            totalWeight += weight;
          }
        }

        if (totalWeight > 0) {
          const invWeight = 1.0 / totalWeight;
          outData[centerIdx] = Math.round(cR * (1 - factor) + (sumR * invWeight) * factor);
          outData[centerIdx + 1] = Math.round(cG * (1 - factor) + (sumG * invWeight) * factor);
          outData[centerIdx + 2] = Math.round(cB * (1 - factor) + (sumB * invWeight) * factor);
        }
      }
    }

    return output;
  }

  /**
   * Contrast Limited Adaptive Histogram Equalization & Gamma Correction
   */
  private static applyAdaptiveContrast(imageData: ImageData, level: number): ImageData {
    const { width, height, data } = imageData;
    const output = new ImageData(new Uint8ClampedArray(data), width, height);
    const outData = output.data;

    const strength = level / 100;
    // Build luminance histogram
    const histogram = new Uint32Array(256);
    const totalPixels = width * height;

    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      histogram[lum]++;
    }

    // Cumulative distribution function (CDF)
    const cdf = new Float32Array(256);
    let accum = 0;
    for (let i = 0; i < 256; i++) {
      accum += histogram[i];
      cdf[i] = accum / totalPixels;
    }

    // Clip limit & scale
    const lut = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      const equalized = Math.round(cdf[i] * 255);
      // Blend equalized with original based on strength
      const target = Math.round(i * (1 - strength) + equalized * strength);
      // Subtle S-curve enhancement
      const normalized = target / 255;
      const curved = Math.pow(normalized, 0.95);
      lut[i] = Math.min(255, Math.max(0, Math.round(curved * 255)));
    }

    for (let i = 0; i < data.length; i += 4) {
      outData[i] = lut[data[i]];
      outData[i + 1] = lut[data[i + 1]];
      outData[i + 2] = lut[data[i + 2]];
    }

    return output;
  }

  /**
   * Unsharp mask sharpening using 3x3 Laplacian edge extraction
   */
  private static applyUnsharpMask(imageData: ImageData, strength: number): ImageData {
    const { width, height, data } = imageData;
    const output = new ImageData(new Uint8ClampedArray(data), width, height);
    const outData = output.data;

    const factor = (strength / 100) * 1.5;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const cIdx = (y * width + x) * 4;

        for (let c = 0; c < 3; c++) {
          const center = data[cIdx + c];
          const up = data[((y - 1) * width + x) * 4 + c];
          const down = data[((y + 1) * width + x) * 4 + c];
          const left = data[(y * width + (x - 1)) * 4 + c];
          const right = data[(y * width + (x + 1)) * 4 + c];

          const laplacian = 4 * center - up - down - left - right;
          const enhanced = center + laplacian * factor;
          outData[cIdx + c] = Math.min(255, Math.max(0, Math.round(enhanced)));
        }
      }
    }

    return output;
  }
}
