/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FileCode, 
  FolderTree, 
  Download, 
  Copy, 
  Check, 
  Terminal, 
  ExternalLink,
  BookOpen,
  Layers,
  Cpu,
  HardDrive,
  Camera
} from 'lucide-react';
import JSZip from 'jszip';
import { ANDROID_PROJECT_FILES, AndroidFile } from '../services/androidCodebase';

export const AndroidCodeModal: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<AndroidFile>(ANDROID_PROJECT_FILES[0]);
  const [copied, setCopied] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();

      // Add top-level Gradle files
      zip.file(
        'build.gradle.kts',
        `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.kapt) apply false
    alias(libs.plugins.compose.compiler) apply false
}`
      );
      zip.file(
        'settings.gradle.kts',
        `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "DualVisionAI"
include(":app")`
      );
      zip.file(
        'gradle.properties',
        `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.enableJetifier=true
kotlin.code.style=official`
      );

      // Add all project source files
      for (const file of ANDROID_PROJECT_FILES) {
        zip.file(file.path, file.content);
      }

      // Generate blob
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'DualVisionAI_Android_Project.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-semibold uppercase tracking-wider mb-1">
            <Terminal className="w-4 h-4" />
            <span>Production Android Codebase</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            DualVision AI — Kotlin & Jetpack Compose
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Complete Android Studio project files featuring CameraX ConcurrentCamera bindings, TensorFlow Lite GPU Delegate neural inference, adaptive compression engine, and Room database.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0 flex-wrap">
          <a
            href="/downloads/DualVisionAI-v1.0.apk"
            download="DualVisionAI-v1.0.apk"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download APK (.apk)</span>
          </a>

          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-semibold text-xs shadow-lg shadow-cyan-600/30 flex items-center gap-2 transition-all disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{isZipping ? 'Generating Zip...' : 'Download Project (.zip)'}</span>
          </button>
        </div>
      </div>

      {/* Main Code Explorer: File Tree (Left) + Code Viewer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[640px]">
        {/* Left: Project File Tree */}
        <div className="lg:col-span-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FolderTree className="w-3.5 h-3.5 text-cyan-400" />
              Project Structure
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {ANDROID_PROJECT_FILES.length} Files
            </span>
          </div>

          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[560px] pr-1">
            {ANDROID_PROJECT_FILES.map((file) => {
              const isSelected = selectedFile.path === file.path;
              return (
                <div
                  key={file.path}
                  onClick={() => setSelectedFile(file)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-cyan-950/50 border-cyan-500/60 text-white shadow-sm'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-medium truncate">{file.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-slate-500">
                      {file.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{file.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Code Viewer */}
        <div className="lg:col-span-8 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex flex-col">
          {/* File Header */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900/90 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-cyan-400" />
              <span className="font-mono text-xs font-semibold text-white">
                {selectedFile.path}
              </span>
            </div>

            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          {/* Description bar */}
          <div className="px-5 py-2 bg-slate-900/40 border-b border-slate-800/60 text-xs text-slate-400">
            {selectedFile.description}
          </div>

          {/* Code lines container */}
          <div className="flex-1 p-4 overflow-x-auto overflow-y-auto max-h-[540px] font-mono text-xs text-slate-300 leading-relaxed bg-[#060a12]">
            <pre className="select-text whitespace-pre">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </div>

      {/* Build & Run Instructions Box */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Android Studio Build & Execution Instructions</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <div className="font-semibold text-cyan-400 mb-1">1. Open in Android Studio</div>
            <p className="text-slate-400">
              Download and extract the zip file. Open Android Studio (Ladybug 2024.2.1+ or newer) and select <strong>File &gt; Open</strong> pointing to the extracted folder.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <div className="font-semibold text-cyan-400 mb-1">2. Sync Gradle & TFLite Models</div>
            <p className="text-slate-400">
              Let Gradle download CameraX, TFLite GPU delegate, and Room. Drop your optimized <code className="text-cyan-300">dncnn_denoise_float16.tflite</code> in <code className="text-cyan-300">app/src/main/assets/models/</code>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <div className="font-semibold text-cyan-400 mb-1">3. Run on Device</div>
            <p className="text-slate-400">
              Connect a physical Android device (min SDK 28) and execute <code className="text-cyan-300">./gradlew assembleDebug</code> or click <strong>Run</strong> in Android Studio.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
