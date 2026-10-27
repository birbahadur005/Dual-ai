/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Sliders, 
  Layers, 
  Check, 
  X, 
  ArrowLeftRight, 
  Zap, 
  HardDrive, 
  Cpu, 
  Eye, 
  Download,
  Share2,
  RefreshCw,
  Sun,
  ShieldAlert
} from 'lucide-react';
import { AiEnhancementOptions, CompressionStats, NetworkType, CameraMode } from '../types/camera';
import { ImageProcessingService } from '../services/imageProcessing';
import { CompressionEngine } from '../services/compressionEngine';

interface EnhancementModalProps {
  frontUrl: string;
  backUrl: string;
  isConcurrent: boolean;
  mode: CameraMode;
  onSave: (enhancedData: {
    frontEnhancedUrl: string;
    backEnhancedUrl: string;
    aiSettings: AiEnhancementOptions;
    compression: CompressionStats;
  }) => void;
  onCancel: () => void;
}

export const EnhancementModal: React.FC<EnhancementModalProps> = ({
  frontUrl,
  backUrl,
  isConcurrent,
  mode,
  onSave,
  onCancel,
}) => {
  // Active viewport selection: 'front', 'back', or 'side-by-side'
  const [activeLens, setActiveLens] = useState<'front' | 'back'>('front');

  // AI settings
  const [aiSettings, setAiSettings] = useState<AiEnhancementOptions>({
    autoEnhance: true,
    denoise: true,
    denoiseStrength: 75,
    brightnessContrast: true,
    contrastLevel: 65,
    sharpen: true,
    sharpenStrength: 55,
    superResolution: false,
    useGpuDelegate: true,
  });

  // Processed images & metrics
  const [enhancedFrontUrl, setEnhancedFrontUrl] = useState<string>(frontUrl);
  const [enhancedBackUrl, setEnhancedBackUrl] = useState<string>(backUrl);
  const [isProcessing, setIsProcessing] = useState<boolean>(true);
  const [processingTimeMs, setProcessingTimeMs] = useState<number>(0);

  // Before / After Slider Position (0 to 100)
  const [sliderPos, setSliderPos] = useState<number>(50);
  const sliderContainerRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Network simulation for adaptive compression
  const [networkType, setNetworkType] = useState<NetworkType>('cellular_5g');
  const [compressionPreview, setCompressionPreview] = useState<CompressionStats | null>(null);

  // Run initial scene auto-tuning & enhancement
  useEffect(() => {
    let isCancelled = false;

    async function process() {
      setIsProcessing(true);

      try {
        const [frontRes, backRes] = await Promise.all([
          ImageProcessingService.enhanceImage(frontUrl, aiSettings),
          ImageProcessingService.enhanceImage(backUrl, aiSettings),
        ]);

        if (isCancelled) return;

        setEnhancedFrontUrl(frontRes.enhancedUrl);
        setEnhancedBackUrl(backRes.enhancedUrl);
        setProcessingTimeMs(frontRes.durationMs + backRes.durationMs);

        // Calculate preview compression stats
        const comp = await CompressionEngine.processDualCompression(
          frontRes.enhancedUrl,
          backRes.enhancedUrl,
          networkType
        );

        if (!isCancelled) {
          setCompressionPreview(comp.stats);
        }
      } catch (err) {
        console.error('Enhancement pipeline error:', err);
      } finally {
        if (!isCancelled) setIsProcessing(false);
      }
    }

    process();

    return () => {
      isCancelled = true;
    };
  }, [aiSettings, networkType, frontUrl, backUrl]);

  // Handle Dragging Slider
  const handlePointerDown = () => setIsDragging(true);
  const handlePointerUp = () => setIsDragging(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percent = (x / rect.width) * 100;
    setSliderPos(percent);
  };

  const handleSaveAndCommit = () => {
    if (!compressionPreview) return;
    onSave({
      frontEnhancedUrl: enhancedFrontUrl,
      backEnhancedUrl: enhancedBackUrl,
      aiSettings,
      compression: compressionPreview,
    });
  };

  const currentOriginal = activeLens === 'front' ? frontUrl : backUrl;
  const currentEnhanced = activeLens === 'front' ? enhancedFrontUrl : backUrl;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col overflow-hidden text-slate-100">
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>AI Neural Enhancement & Adaptive Compression</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{isConcurrent ? 'Concurrent Dual Shot' : 'Sequential Fallback Shot'}</span>
              <span aria-hidden="true">·</span>
              <span>{processingTimeMs > 0 ? `${processingTimeMs} ms latency` : 'Inferring...'}</span>
              <span aria-hidden="true">·</span>
              <span>TFLite GPU Delegate</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveAndCommit}
            disabled={isProcessing}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-medium text-xs rounded-xl shadow-lg shadow-cyan-600/30 flex items-center gap-2 transition-all"
          >
            <Check className="w-4 h-4" />
            <span>Save & Compress</span>
          </button>
        </div>
      </div>

      {/* Main Body: Split into Interactive Viewport (Left/Top) and Filter Controls (Right/Bottom) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Viewport with Interactive Before / After Split Slider */}
        <div className="flex-1 flex flex-col p-4 md:p-6 bg-slate-950 items-center justify-center overflow-hidden">
          {/* Lens Switcher Tab */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-4">
            <button
              onClick={() => setActiveLens('front')}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeLens === 'front'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Front Camera (Selfie)
            </button>
            <button
              onClick={() => setActiveLens('back')}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeLens === 'back'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Rear Camera (Environment)
            </button>
          </div>

          {/* Interactive Comparison Canvas */}
          <div
            ref={sliderContainerRef}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerMove={handlePointerMove}
            className="relative w-full max-w-2xl aspect-video rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-black select-none cursor-ew-resize"
          >
            {/* Background: Enhanced Image */}
            <img
              src={currentEnhanced}
              alt="Enhanced view"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />

            {/* Foreground: Original Image clipped by slider position */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <img
                src={currentOriginal}
                alt="Original sensor capture"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>

            {/* Visual Divider Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.8)] pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              {/* Drag Handle Bubble */}
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-cyan-500 border-2 border-white shadow-lg flex items-center justify-center text-slate-950">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
            </div>

            {/* Floating Badges */}
            <div className="absolute bottom-4 left-4 pointer-events-none bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-mono font-medium text-slate-300 border border-white/10">
              ORIGINAL SENSOR
            </div>
            <div className="absolute bottom-4 right-4 pointer-events-none bg-cyan-950/80 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-mono font-medium text-cyan-300 border border-cyan-500/40">
              AI ENHANCED (TFLITE)
            </div>

            {isProcessing && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-20">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
                  <span className="text-xs font-mono text-cyan-200">Applying neural filter graph...</span>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500 mt-3 text-center">
            Drag the handle horizontally to compare raw capture vs AI enhanced output
          </p>
        </div>

        {/* Right: Neural Filter Parameters & Adaptive Compression Telemetry */}
        <div className="w-full lg:w-96 p-6 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/60 overflow-y-auto flex flex-col gap-6">
          {/* Auto Enhance Header Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-slate-900 rounded-xl border border-cyan-500/30 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-semibold text-white">Auto Enhance</span>
                <p className="text-[11px] text-slate-400">Scene brightness & noise auto-tune</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiSettings.autoEnhance}
              onChange={(e) => {
                const auto = e.target.checked;
                setAiSettings((prev) => ({
                  ...prev,
                  autoEnhance: auto,
                  ...(auto
                    ? {
                        denoise: true,
                        denoiseStrength: 75,
                        brightnessContrast: true,
                        contrastLevel: 65,
                        sharpen: true,
                        sharpenStrength: 50,
                      }
                    : {}),
                }));
              }}
              className="w-5 h-5 rounded accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* AI Filter Sliders */}
          <div className="flex flex-col gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Neural Processing Pipeline
            </span>

            {/* 1. Denoising */}
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={aiSettings.denoise}
                    onChange={(e) =>
                      setAiSettings((p) => ({ ...p, denoise: e.target.checked, autoEnhance: false }))
                    }
                    className="rounded accent-cyan-500"
                  />
                  <span>CNN Denoising (DnCNN)</span>
                </label>
                <span className="text-xs font-mono text-cyan-400">{aiSettings.denoiseStrength}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                disabled={!aiSettings.denoise}
                value={aiSettings.denoiseStrength}
                onChange={(e) =>
                  setAiSettings((p) => ({
                    ...p,
                    denoiseStrength: Number(e.target.value),
                    autoEnhance: false,
                  }))
                }
                className="w-full cursor-pointer disabled:opacity-30"
              />
            </div>

            {/* 2. CLAHE Brightness & Contrast */}
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={aiSettings.brightnessContrast}
                    onChange={(e) =>
                      setAiSettings((p) => ({
                        ...p,
                        brightnessContrast: e.target.checked,
                        autoEnhance: false,
                      }))
                    }
                    className="rounded accent-cyan-500"
                  />
                  <span>Auto Brightness & CLAHE</span>
                </label>
                <span className="text-xs font-mono text-cyan-400">{aiSettings.contrastLevel}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                disabled={!aiSettings.brightnessContrast}
                value={aiSettings.contrastLevel}
                onChange={(e) =>
                  setAiSettings((p) => ({
                    ...p,
                    contrastLevel: Number(e.target.value),
                    autoEnhance: false,
                  }))
                }
                className="w-full cursor-pointer disabled:opacity-30"
              />
            </div>

            {/* 3. Sharpening */}
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={aiSettings.sharpen}
                    onChange={(e) =>
                      setAiSettings((p) => ({ ...p, sharpen: e.target.checked, autoEnhance: false }))
                    }
                    className="rounded accent-cyan-500"
                  />
                  <span>Edge-Detail Sharpening</span>
                </label>
                <span className="text-xs font-mono text-cyan-400">{aiSettings.sharpenStrength}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                disabled={!aiSettings.sharpen}
                value={aiSettings.sharpenStrength}
                onChange={(e) =>
                  setAiSettings((p) => ({
                    ...p,
                    sharpenStrength: Number(e.target.value),
                    autoEnhance: false,
                  }))
                }
                className="w-full cursor-pointer disabled:opacity-30"
              />
            </div>

            {/* 4. Super-Resolution & GPU Delegate Toggles */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={aiSettings.superResolution}
                  onChange={(e) =>
                    setAiSettings((p) => ({ ...p, superResolution: e.target.checked }))
                  }
                  className="rounded accent-cyan-500"
                />
                <span>2x Super-Resolution</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={aiSettings.useGpuDelegate}
                  onChange={(e) =>
                    setAiSettings((p) => ({ ...p, useGpuDelegate: e.target.checked }))
                  }
                  className="rounded accent-cyan-500"
                />
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-cyan-400" />
                  GPU Delegate
                </span>
              </label>
            </div>
          </div>

          {/* Adaptive Compression Report Card */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                Adaptive Compression
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {compressionPreview ? `${compressionPreview.savingsPercentage}% Saved` : 'Calculating'}
              </span>
            </div>

            {/* Network condition selector for adaptive tuning */}
            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg text-[11px]">
              {(['wifi', 'cellular_5g', 'cellular_4g', 'metered'] as NetworkType[]).map((net) => (
                <button
                  key={net}
                  onClick={() => setNetworkType(net)}
                  className={`flex-1 py-1 rounded capitalize font-mono transition-colors ${
                    networkType === net
                      ? 'bg-slate-800 text-cyan-300 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {net.replace('cellular_', '')}
                </button>
              ))}
            </div>

            {compressionPreview && (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Raw Capture (Dual):</span>
                  <span className="font-mono text-slate-200">
                    {(compressionPreview.totalOriginalBytes / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Adaptive Compressed:</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {(compressionPreview.totalCompressedBytes / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full transition-all duration-300"
                    style={{ width: `${100 - compressionPreview.savingsPercentage}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Front Q: {compressionPreview.adaptiveQualityFront}</span>
                  <span>Rear Q: {compressionPreview.adaptiveQualityBack}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
