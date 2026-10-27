/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CameraLayout = 'split' | 'pip' | 'single-front' | 'single-back';
export type CameraMode = 'photo' | 'video';
export type NetworkType = 'wifi' | 'cellular_5g' | 'cellular_4g' | 'metered';

export interface AiEnhancementOptions {
  autoEnhance: boolean;
  denoise: boolean; // DnCNN / FFDNet-style CNN filter
  denoiseStrength: number; // 0 - 100
  brightnessContrast: boolean; // CLAHE adaptive luminance
  contrastLevel: number; // 0 - 100
  sharpen: boolean; // High-pass unsharp mask
  sharpenStrength: number; // 0 - 100
  superResolution: boolean; // 2x Edge-directed interpolation
  useGpuDelegate: boolean; // TFLite GPU delegate vs CPU fallback
}

export interface CompressionStats {
  originalFrontBytes: number;
  originalBackBytes: number;
  compressedFrontBytes: number;
  compressedBackBytes: number;
  totalOriginalBytes: number;
  totalCompressedBytes: number;
  bytesSaved: number;
  savingsPercentage: number;
  compressionFormat: 'JPEG' | 'HEIC' | 'WEBP';
  adaptiveQualityFront: number; // 0 - 100
  adaptiveQualityBack: number; // 0 - 100
  networkUsed: NetworkType;
  processingDurationMs: number;
}

export interface CapturePair {
  id: string;
  timestamp: number;
  title: string;
  frontOriginalUrl: string;
  frontEnhancedUrl: string;
  backOriginalUrl: string;
  backEnhancedUrl: string;
  thumbnailUrl: string;
  isConcurrent: boolean; // true if simultaneous, false if sequential fallback
  mode: CameraMode;
  aiSettings: AiEnhancementOptions;
  compression: CompressionStats;
  notes?: string;
  tags?: string[];
  cloudUploaded?: boolean;
  cloudUrl?: string;
}

export interface DeviceHardwareStatus {
  hasDualCameras: boolean;
  supportsConcurrentCapture: boolean;
  activeFrontDevice: string | null;
  activeBackDevice: string | null;
  gpuDelegateAvailable: boolean;
  currentNetwork: NetworkType;
  batteryLevel: number;
  isBatteryFriendlyMode: boolean;
}
