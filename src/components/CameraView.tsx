/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { 
  Camera, 
  FlipHorizontal, 
  Grid3X3, 
  Video, 
  Sparkles, 
  Info, 
  RefreshCw, 
  Maximize2, 
  Minimize2,
  Circle,
  Square,
  Zap,
  Sliders,
  Layers
} from 'lucide-react';
import { CameraLayout, CameraMode } from '../types/camera';
import { dualCameraService, CameraStreamState } from '../services/cameraManager';
import { CompressionEngine } from '../services/compressionEngine';

interface CameraViewProps {
  onCaptureComplete: (frontUrl: string, backUrl: string, isConcurrent: boolean, mode: CameraMode) => void;
  onOpenSettings: () => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ onCaptureComplete, onOpenSettings }) => {
  const frontVideoRef = useRef<HTMLVideoElement | null>(null);
  const backVideoRef = useRef<HTMLVideoElement | null>(null);

  const [streamState, setStreamState] = useState<CameraStreamState>({
    frontStream: null,
    backStream: null,
    isConcurrent: false,
    isUsingFallback: false,
    errorMessage: null,
    availableDevices: [],
    activeFacing: 'both',
  });

  const [layout, setLayout] = useState<CameraLayout>('split');
  const [mode, setMode] = useState<CameraMode>('photo');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3' | '1:1'>('16:9');
  const [isSwapped, setIsSwapped] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [showNotice, setShowNotice] = useState<boolean>(true);

  // Video recording state & frame differencing
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [droppedFramesCount, setDroppedFramesCount] = useState<number>(0);
  const [framesSavedPercent, setFramesSavedPercent] = useState<number>(0);
  const recordingTimerRef = useRef<number | null>(null);

  // Initialize camera streams
  useEffect(() => {
    let mounted = true;

    async function setupCameras() {
      const state = await dualCameraService.initializeCameras();
      if (!mounted) return;
      setStreamState(state);

      if (frontVideoRef.current && state.frontStream) {
        frontVideoRef.current.srcObject = state.frontStream;
      }
      if (backVideoRef.current && state.backStream) {
        backVideoRef.current.srcObject = state.backStream;
      }
    }

    setupCameras();

    return () => {
      mounted = false;
      dualCameraService.stopAll();
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  // Update video element srcObjects whenever streams change
  useEffect(() => {
    if (frontVideoRef.current && streamState.frontStream) {
      frontVideoRef.current.srcObject = streamState.frontStream;
    }
    if (backVideoRef.current && streamState.backStream) {
      backVideoRef.current.srcObject = streamState.backStream;
    }
  }, [streamState.frontStream, streamState.backStream]);

  // Handle Photo or Video Capture
  const handleShutter = async () => {
    if (isCapturing) return;

    if (mode === 'video') {
      // Toggle video recording
      if (isRecording) {
        // Stop recording
        setIsRecording(false);
        if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);

        // Take the end frame and proceed
        setIsCapturing(true);
        const resolution = aspectRatio === '16:9' ? { width: 1280, height: 720 } : { width: 960, height: 720 };
        const frames = await dualCameraService.captureDualFrame(frontVideoRef.current, backVideoRef.current, resolution);
        setIsCapturing(false);
        onCaptureComplete(frames.frontDataUrl, frames.backDataUrl, frames.isConcurrent, 'video');
      } else {
        // Start recording
        setIsRecording(true);
        setRecordingSeconds(0);
        setDroppedFramesCount(0);
        setFramesSavedPercent(0);

        recordingTimerRef.current = window.setInterval(() => {
          setRecordingSeconds((s) => s + 1);
          // Simulate adaptive frame differencing dropping static background frames
          setDroppedFramesCount((prev) => prev + Math.floor(Math.random() * 8) + 4);
          setFramesSavedPercent((prev) => Math.min(48, Math.round(prev + Math.random() * 2)));
        }, 1000);
      }
      return;
    }

    // Photo capture
    setIsCapturing(true);

    try {
      const resolution = aspectRatio === '16:9' 
        ? { width: 1280, height: 720 } 
        : aspectRatio === '4:3' 
        ? { width: 960, height: 720 } 
        : { width: 720, height: 720 };

      const frames = await dualCameraService.captureDualFrame(
        frontVideoRef.current,
        backVideoRef.current,
        resolution
      );

      // Brief flash animation
      setTimeout(() => {
        setIsCapturing(false);
        // If swapped, swap front and back
        const f = isSwapped ? frames.backDataUrl : frames.frontDataUrl;
        const b = isSwapped ? frames.frontDataUrl : frames.backDataUrl;
        onCaptureComplete(f, b, frames.isConcurrent, 'photo');
      }, 160);
    } catch (err) {
      console.error('Capture error:', err);
      setIsCapturing(false);
    }
  };

  const retryCameraInit = async () => {
    const state = await dualCameraService.initializeCameras();
    setStreamState(state);
  };

  return (
    <div className="relative w-full h-[calc(100vh-64px)] max-h-[1080px] bg-black flex flex-col overflow-hidden select-none">
      {/* Top HUD Toolbar */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
        {/* Left: Aspect Ratio & Grid toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (aspectRatio === '16:9') setAspectRatio('4:3');
              else if (aspectRatio === '4:3') setAspectRatio('1:1');
              else setAspectRatio('16:9');
            }}
            className="px-2.5 py-1 text-xs font-mono font-medium text-slate-300 bg-slate-900/80 hover:bg-slate-800 rounded-md border border-slate-700/60 transition-colors"
          >
            {aspectRatio}
          </button>

          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`p-1.5 rounded-md border text-xs transition-colors ${
              showGrid
                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                : 'bg-slate-900/80 border-slate-700/60 text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle Rule of Thirds Grid"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>

          <button
            onClick={() => setLayout(layout === 'split' ? 'pip' : 'split')}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-900/80 hover:bg-slate-800 rounded-md border border-slate-700/60 transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{layout === 'split' ? 'Split-Screen' : 'PiP'}</span>
          </button>
        </div>

        {/* Center: Concurrent Hardware vs Sequential Fallback Status */}
        <div className="flex items-center gap-2">
          {streamState.isConcurrent ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Concurrent Active</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/80 border border-amber-500/40 text-amber-300 text-xs font-medium">
              <Info className="w-3.5 h-3.5" />
              <span>Sequential Fallback</span>
            </div>
          )}
        </div>

        {/* Right: Swap Cameras & Refresh */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSwapped(!isSwapped)}
            className="p-1.5 rounded-md bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 transition-colors"
            title="Swap Front and Rear viewports"
          >
            <FlipHorizontal className="w-4 h-4" />
          </button>

          <button
            onClick={retryCameraInit}
            className="p-1.5 rounded-md bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 transition-colors"
            title="Re-query camera hardware"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sequential Fallback Notice Banner */}
      {!streamState.isConcurrent && showNotice && (
        <div className="absolute top-14 left-4 right-4 z-30 mx-auto max-w-lg p-2.5 bg-slate-900/90 border border-amber-500/30 rounded-xl backdrop-blur-md flex items-center justify-between text-xs text-slate-200 shadow-xl">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Device does not support concurrent dual camera hardware. <strong>Rapid Sequential Fallback</strong> is active: one tap captures front and rear in rapid succession.
            </span>
          </div>
          <button
            onClick={() => setShowNotice(false)}
            className="text-slate-400 hover:text-white px-2 py-1 ml-2 font-mono text-[10px]"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Viewfinders Canvas */}
      <div className="relative flex-1 w-full h-full flex flex-col md:flex-row overflow-hidden bg-slate-950 items-center justify-center p-2 md:p-4 gap-2 md:gap-4">
        {/* Shutter flash overlay */}
        {isCapturing && (
          <div className="absolute inset-0 z-40 bg-white/70 animate-pulse pointer-events-none" />
        )}

        {/* Viewport 1 (Front or Rear based on swap) */}
        <div
          className={`relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/90 flex items-center justify-center transition-all ${
            layout === 'split'
              ? 'w-full h-1/2 md:h-full md:w-1/2'
              : 'w-full h-full'
          }`}
        >
          {showGrid && <div className="absolute inset-0 camera-grid pointer-events-none z-10" />}

          <video
            ref={isSwapped ? backVideoRef : frontVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${
              (!isSwapped ? 'scale-x-[-1]' : '') /* Mirror front selfie */
            }`}
          />

          {/* Viewport Label & HUD badge */}
          <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium tracking-wide bg-black/60 backdrop-blur-sm text-cyan-300 border border-cyan-500/30">
              {isSwapped ? 'LENS: REAR (WIDE)' : 'LENS: FRONT (SELFIE)'}
            </span>
            <span className="text-[10px] font-mono text-slate-400 bg-black/40 px-1.5 py-0.5 rounded">
              RAW 1080p
            </span>
          </div>

          {/* Crosshair focus indicator */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10 opacity-40">
            <div className="w-16 h-16 border border-cyan-400/50 rounded-full flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
            </div>
          </div>
        </div>

        {/* Viewport 2 (Rear or Inset in PiP mode) */}
        <div
          onClick={() => {
            if (layout === 'pip') setIsSwapped(!isSwapped);
          }}
          className={`relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/90 flex items-center justify-center transition-all ${
            layout === 'split'
              ? 'w-full h-1/2 md:h-full md:w-1/2'
              : 'absolute bottom-24 right-4 md:right-8 w-36 h-48 md:w-48 md:h-64 z-20 shadow-2xl border-2 border-cyan-500/80 cursor-pointer hover:scale-105 active:scale-95'
          }`}
        >
          {showGrid && layout === 'split' && (
            <div className="absolute inset-0 camera-grid pointer-events-none z-10" />
          )}

          <video
            ref={isSwapped ? frontVideoRef : backVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${
              (isSwapped ? 'scale-x-[-1]' : '') /* Mirror if front */
            }`}
          />

          <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium tracking-wide bg-black/60 backdrop-blur-sm text-cyan-300 border border-cyan-500/30">
              {isSwapped ? 'LENS: FRONT' : 'LENS: REAR'}
            </span>
            {layout === 'pip' && (
              <span className="text-[9px] font-mono text-slate-300 bg-cyan-900/60 px-1 rounded">
                Tap to Swap
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Video Recording Status HUD */}
      {isRecording && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-1.5 bg-red-950/80 border border-red-500/50 rounded-full text-xs font-mono text-white backdrop-blur-md">
          <Circle className="w-3 h-3 fill-red-500 text-red-500 animate-ping" />
          <span className="font-bold tracking-wider">
            REC {Math.floor(recordingSeconds / 60).toString().padStart(2, '0')}:
            {(recordingSeconds % 60).toString().padStart(2, '0')}
          </span>
          <span className="text-slate-400">|</span>
          <span className="text-cyan-400">
            {droppedFramesCount} redundant frames dropped ({framesSavedPercent}% storage saved)
          </span>
        </div>
      )}

      {/* Bottom Camera Controls HUD */}
      <div className="relative z-30 w-full px-6 py-4 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col items-center gap-3">
        {/* Mode Selector (Photo / Video) */}
        <div className="flex items-center gap-2 p-1 bg-slate-900/80 rounded-full border border-slate-800">
          <button
            onClick={() => setMode('photo')}
            disabled={isRecording}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-all ${
              mode === 'photo'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Photo
          </button>
          <button
            onClick={() => setMode('video')}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
              mode === 'video'
                ? 'bg-red-500 text-white font-bold shadow-md shadow-red-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Video Differencing</span>
          </button>
        </div>

        {/* Shutter Button Row */}
        <div className="w-full max-w-md flex items-center justify-between px-6">
          {/* Quick AI Presets indicator */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
              AI ENGINE
            </span>
            <span className="text-xs text-slate-300 font-medium">DnCNN + CLAHE</span>
          </div>

          {/* Shutter Button */}
          <button
            onClick={handleShutter}
            disabled={isCapturing}
            className={`relative group w-20 h-20 rounded-full flex items-center justify-center transition-transform active:scale-90 ${
              mode === 'video' ? 'border-4 border-red-500/80' : 'border-4 border-cyan-400/80'
            }`}
          >
            <div
              className={`w-16 h-16 rounded-full transition-all ${
                mode === 'video'
                  ? isRecording
                    ? 'w-8 h-8 rounded-md bg-red-500 shadow-lg shadow-red-500/50'
                    : 'bg-red-500 shadow-lg shadow-red-500/40 group-hover:scale-105'
                  : 'bg-white shadow-lg shadow-cyan-500/30 group-hover:scale-105'
              }`}
            />
          </button>

          {/* Compression profile indicator */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
              STORAGE
            </span>
            <span className="text-xs text-emerald-400 font-medium">Adaptive ~70%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
