/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Camera, Sparkles, Cpu, HardDrive } from 'lucide-react';

interface SplashViewProps {
  onDismiss: () => void;
}

export const SplashView: React.FC<SplashViewProps> = ({ onDismiss }) => {
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setTimeout(onDismiss, 300);
          return 100;
        }
        return p + 20;
      });
    }, 120);

    return () => clearInterval(timer);
  }, [onDismiss]);

  return (
    <div className="fixed inset-0 z-50 bg-[#050811] flex flex-col items-center justify-center p-6 text-slate-100 select-none">
      {/* Brand Icon Glow */}
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-cyan-500/20 rounded-3xl blur-2xl animate-pulse" />
        <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 p-0.5 shadow-2xl flex items-center justify-center">
          <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
            <Camera className="w-12 h-12 text-cyan-400" />
          </div>
        </div>
      </div>

      <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">DualVision AI</h1>
      <p className="text-xs text-slate-400 max-w-sm text-center mb-8">
        Mobile AI-Enabled Dual-Camera Capture, On-Device Neural Enhancement, and Adaptive Compression
      </p>

      {/* Progress Bar & Subsystem Initialization Status */}
      <div className="w-64 flex flex-col gap-2">
        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
          <div
            className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-500">
          <span>
            {progress < 40
              ? 'Probing dual cameras...'
              : progress < 75
              ? 'Loading TFLite GPU delegate...'
              : 'Opening database...'}
          </span>
          <span>{progress}%</span>
        </div>
      </div>

      {/* Skip Button */}
      <button
        onClick={onDismiss}
        className="mt-8 text-xs text-slate-500 hover:text-slate-300 transition-colors underline underline-offset-4"
      >
        Skip splash
      </button>
    </div>
  );
};
