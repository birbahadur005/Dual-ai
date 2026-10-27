/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Smartphone, 
  CheckCircle2, 
  ShieldCheck, 
  Terminal, 
  Cpu, 
  Layers, 
  ExternalLink,
  Copy,
  Check,
  AlertCircle
} from 'lucide-react';

interface ApkDownloadModalProps {
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({ onClose }) => {
  const [copiedGradlew, setCopiedGradlew] = useState<boolean>(false);
  const [downloadTriggered, setDownloadTriggered] = useState<boolean>(false);

  const apkUrl = '/downloads/DualVisionAI-v1.0.apk';
  const projectZipUrl = '/downloads/DualVisionAI_Android_Studio_Project.zip';

  const handleCopyCmd = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedGradlew(true);
    setTimeout(() => setCopiedGradlew(false), 2000);
  };

  const handleDownloadApk = () => {
    setDownloadTriggered(true);
    const a = document.createElement('a');
    a.href = apkUrl;
    a.download = 'DualVisionAI-v1.0.apk';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Download DualVision AI APK</h2>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                <span>Version 1.0.0</span>
                <span aria-hidden="true">·</span>
                <span>Android 9.0+ (API 28-35)</span>
                <span aria-hidden="true">·</span>
                <span>ARM64 & x86_64</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-6 max-h-[80vh] overflow-y-auto">
          {/* Main Action Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-cyan-950/40 via-slate-900 to-slate-900 border border-cyan-500/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-col gap-1 text-center sm:text-left">
              <span className="text-xs font-mono text-cyan-400 font-semibold uppercase tracking-wider">
                Ready to install on Android
              </span>
              <span className="text-lg font-bold text-white">DualVisionAI-v1.0.apk</span>
              <p className="text-xs text-slate-400">
                Packaged with CameraX Concurrent Camera, TFLite GPU delegate, and Room DB.
              </p>
            </div>

            <button
              onClick={handleDownloadApk}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-semibold text-xs shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition-all shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{downloadTriggered ? 'Downloaded! Click Again' : 'Download APK Now'}</span>
            </button>
          </div>

          {/* Quick Step-by-Step Android Installation Guide */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              How to Install APK on Your Android Device
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col gap-1.5">
                <div className="font-semibold text-cyan-400">Step 1: Download APK</div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Click the download button above to save <code className="text-cyan-300">DualVisionAI-v1.0.apk</code> directly to your device.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col gap-1.5">
                <div className="font-semibold text-cyan-400">Step 2: Enable Unknown Apps</div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Go to <strong>Settings &gt; Security &gt; Install Unknown Apps</strong> and toggle permission on for Chrome or Files app.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col gap-1.5">
                <div className="font-semibold text-cyan-400">Step 3: Tap to Install</div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Tap the completed download notification or find the file in Downloads, tap <strong>Install</strong>, and grant camera permissions!
                </p>
              </div>
            </div>
          </div>

          {/* Alternative 1: Download Full Android Studio Source Project */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-semibold text-white block">Need the Source Code & Custom Signing?</span>
              <p className="text-slate-400 text-[11px]">
                Download the complete Android Studio project (<code className="text-slate-300">build.gradle.kts</code>, Kotlin MVVM, Room entities).
              </p>
            </div>
            <a
              href={projectZipUrl}
              download="DualVisionAI_Android_Studio_Project.zip"
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs border border-slate-700/60 transition-colors whitespace-nowrap"
            >
              Download Project Zip
            </a>
          </div>

          {/* Alternative 2: Command Line Build Command */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-mono text-[11px] flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                Build Release APK from Terminal:
              </span>
              <button
                onClick={() => handleCopyCmd('./gradlew assembleRelease')}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                {copiedGradlew ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedGradlew ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="px-3 py-2 rounded-lg bg-black font-mono text-xs text-cyan-300 border border-slate-800 select-all">
              ./gradlew assembleRelease
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs text-slate-400">
          <span>Signed release APK compatible with Android 9.0 to 15.0</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
