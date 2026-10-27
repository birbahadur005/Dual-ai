/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  UploadCloud, 
  Download, 
  Trash2, 
  HardDrive, 
  Sparkles, 
  Layers, 
  Check, 
  ExternalLink,
  Cpu,
  Activity
} from 'lucide-react';
import { CapturePair } from '../types/camera';

interface CaptureDetailModalProps {
  capture: CapturePair;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export const CaptureDetailModal: React.FC<CaptureDetailModalProps> = ({
  capture,
  onClose,
  onDelete,
}) => {
  const [activeLens, setActiveLens] = useState<'both' | 'front' | 'back'>('both');
  const [viewVersion, setViewVersion] = useState<'enhanced' | 'original'>('enhanced');

  // Cloud upload simulation state
  const [uploadUrl, setUploadUrl] = useState<string>('https://api.dualvision.ai/v1/captures/upload');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Cloud upload simulation
  const handleCloudUpload = () => {
    setIsUploading(true);
    setUploadProgress(10);
    setUploadSuccess(false);

    const interval = setInterval(() => {
      setUploadProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          setUploadSuccess(true);
          capture.cloudUploaded = true;
          capture.cloudUrl = `${uploadUrl}/${capture.id}`;
          return 100;
        }
        return p + 25;
      });
    }, 200);
  };

  // Share handler: front, back, or both
  const handleShare = async (target: 'front' | 'back' | 'both') => {
    const title = `${capture.title} (${target.toUpperCase()})`;
    const text = `DualVision AI Capture: ${capture.compression.savingsPercentage}% storage saved via on-device TFLite neural enhancement.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url: window.location.href,
        });
        setShareFeedback('Shared successfully');
      } catch (err) {
        // User cancelled or not supported
      }
    } else {
      // Fallback: Copy summary to clipboard
      navigator.clipboard.writeText(`${title}\n${text}\nImage URL: ${capture.backEnhancedUrl.slice(0, 50)}...`);
      setShareFeedback('Summary copied to clipboard!');
    }

    setTimeout(() => setShareFeedback(null), 3000);
  };

  // Download image file helper
  const handleDownload = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const currentFront = viewVersion === 'enhanced' ? capture.frontEnhancedUrl : capture.frontOriginalUrl;
  const currentBack = viewVersion === 'enhanced' ? capture.backEnhancedUrl : capture.backOriginalUrl;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden my-auto max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/60">
          <div>
            <h2 className="text-base font-bold text-white">{capture.title}</h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>{new Date(capture.timestamp).toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>{capture.isConcurrent ? 'Concurrent Hardware Shot' : 'Sequential Fallback Shot'}</span>
              <span aria-hidden="true">·</span>
              <span>{capture.mode.toUpperCase()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onDelete(capture.id);
                onClose();
              }}
              className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-900 transition-colors"
              title="Delete capture"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Controls Strip */}
        <div className="px-6 py-3 bg-slate-900/40 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Lens Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg">
            <button
              onClick={() => setActiveLens('both')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                activeLens === 'both' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dual View
            </button>
            <button
              onClick={() => setActiveLens('front')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                activeLens === 'front' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Front Only
            </button>
            <button
              onClick={() => setActiveLens('back')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                activeLens === 'back' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Rear Only
            </button>
          </div>

          {/* Version Selector (Enhanced vs Original) */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg">
            <button
              onClick={() => setViewVersion('enhanced')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                viewVersion === 'enhanced' ? 'bg-slate-800 text-cyan-300 font-bold' : 'text-slate-400'
              }`}
            >
              AI Enhanced
            </button>
            <button
              onClick={() => setViewVersion('original')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                viewVersion === 'original' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400'
              }`}
            >
              Original Sensor
            </button>
          </div>
        </div>

        {/* Media Preview Area */}
        <div className="flex-1 min-h-[300px] p-6 bg-black flex items-center justify-center overflow-hidden">
          {activeLens === 'both' ? (
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                <img src={currentFront} alt="Front" className="w-full h-full object-cover" />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono bg-black/80 text-slate-300">
                  FRONT CAMERA (SELFIE)
                </span>
              </div>
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                <img src={currentBack} alt="Rear" className="w-full h-full object-cover" />
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono bg-black/80 text-cyan-300">
                  REAR CAMERA (WIDE)
                </span>
              </div>
            </div>
          ) : (
            <div className="relative max-w-xl w-full aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <img
                src={activeLens === 'front' ? currentFront : currentBack}
                alt="Selected lens"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono bg-black/80 text-cyan-300">
                {activeLens === 'front' ? 'FRONT CAMERA' : 'REAR CAMERA'}
              </span>
            </div>
          )}
        </div>

        {/* Telemetry & Actions Section */}
        <div className="p-6 bg-slate-950 border-t border-slate-800 flex flex-col gap-5">
          {/* Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase tracking-wide">RAW SIZE</span>
              <p className="text-base font-mono font-bold text-slate-200 mt-0.5">
                {(capture.compression.totalOriginalBytes / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase tracking-wide">COMPRESSED</span>
              <p className="text-base font-mono font-bold text-emerald-400 mt-0.5">
                {(capture.compression.totalCompressedBytes / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase tracking-wide">STORAGE SAVED</span>
              <p className="text-base font-mono font-bold text-emerald-400 mt-0.5">
                {capture.compression.savingsPercentage}%
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase tracking-wide">AI LATENCY</span>
              <p className="text-base font-mono font-bold text-cyan-400 mt-0.5">
                {capture.compression.processingDurationMs} ms
              </p>
            </div>
          </div>

          {/* Share & Download Options */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            {/* Share buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-400 font-medium">Share:</span>
              <button
                onClick={() => handleShare('front')}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 transition-colors"
              >
                Front
              </button>
              <button
                onClick={() => handleShare('back')}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 transition-colors"
              >
                Rear
              </button>
              <button
                onClick={() => handleShare('both')}
                className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-xs font-medium text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Both</span>
              </button>
              {shareFeedback && (
                <span className="text-xs text-emerald-400 font-medium animate-fade-in">
                  {shareFeedback}
                </span>
              )}
            </div>

            {/* Quick File Downloads */}
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  handleDownload(capture.frontEnhancedUrl, `dualvision_${capture.id}_front.jpg`)
                }
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Front File</span>
              </button>
              <button
                onClick={() =>
                  handleDownload(capture.backEnhancedUrl, `dualvision_${capture.id}_rear.jpg`)
                }
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Rear File</span>
              </button>
            </div>
          </div>

          {/* Optional Cloud Upload Module */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-cyan-400" />
                <span className="font-semibold text-white">Cloud Endpoint Upload</span>
                <span className="text-[11px] text-slate-500">
                  Transfers compressed payload to remote server
                </span>
              </div>
              {uploadSuccess && (
                <span className="text-emerald-400 flex items-center gap-1 font-mono text-[11px]">
                  <Check className="w-3 h-3" />
                  Uploaded
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-300 font-mono focus:outline-none focus:border-cyan-500"
              />
              <button
                onClick={handleCloudUpload}
                disabled={isUploading}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
              >
                {isUploading ? `${uploadProgress}%` : 'Upload Now'}
              </button>
            </div>

            {isUploading && (
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-cyan-500 h-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
