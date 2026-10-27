/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Settings, 
  Camera, 
  HardDrive, 
  Cpu, 
  Palette, 
  UploadCloud, 
  Check, 
  Info,
  Folder
} from 'lucide-react';

interface SettingsViewProps {
  onClearDb: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onClearDb }) => {
  const [resolution, setResolution] = useState<'1080p' | '4k' | '720p'>('1080p');
  const [compressionAggression, setCompressionAggression] = useState<'balanced' | 'aggressive' | 'fidelity'>('balanced');
  const [storageLocation, setStorageLocation] = useState<'internal' | 'dcim'>('internal');
  const [defaultDenoise, setDefaultDenoise] = useState<boolean>(true);
  const [defaultClahe, setDefaultClahe] = useState<boolean>(true);
  const [defaultSharpen, setDefaultSharpen] = useState<boolean>(true);
  const [defaultSuperRes, setDefaultSuperRes] = useState<boolean>(false);
  const [cloudEndpoint, setCloudEndpoint] = useState<string>('https://api.dualvision.ai/v1/captures/upload');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const handleSave = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Application Settings</h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure camera capture resolution, adaptive compression thresholds, and AI model preferences.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg shadow-sm shadow-cyan-600/30 flex items-center gap-1.5 transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{savedNotice ? 'Saved!' : 'Save Preferences'}</span>
        </button>
      </div>

      {/* Settings Sections */}
      <div className="flex flex-col gap-5">
        {/* Section 1: Camera & Capture */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span>Dual Camera Capture Resolution</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: '1080p', label: '1080p Full HD', desc: '1920x1080 · Optimal balance' },
              { id: '4k', label: '4K Ultra HD', desc: '3840x2160 · High detail' },
              { id: '720p', label: '720p HD', desc: '1280x720 · Maximum FPS' },
            ].map((res) => (
              <div
                key={res.id}
                onClick={() => setResolution(res.id as any)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  resolution === res.id
                    ? 'bg-cyan-950/40 border-cyan-500 text-cyan-300'
                    : 'bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold">{res.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{res.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Adaptive Compression Level */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <HardDrive className="w-4 h-4 text-emerald-400" />
            <span>Adaptive Smart Compression Profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'balanced',
                label: 'Balanced (Recommended)',
                desc: '65–75% reduction based on entropy',
              },
              {
                id: 'aggressive',
                label: 'Maximum Compression',
                desc: '75–85% reduction · Low data mode',
              },
              {
                id: 'fidelity',
                label: 'High Fidelity',
                desc: '50–60% reduction · Archival quality',
              },
            ].map((prof) => (
              <div
                key={prof.id}
                onClick={() => setCompressionAggression(prof.id as any)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  compressionAggression === prof.id
                    ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold">{prof.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{prof.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Default AI Enhancements */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Default Neural Filters (TFLite Engine)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span>Enable DnCNN Low-Light Denoising</span>
              <input
                type="checkbox"
                checked={defaultDenoise}
                onChange={(e) => setDefaultDenoise(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span>Enable Adaptive CLAHE Contrast</span>
              <input
                type="checkbox"
                checked={defaultClahe}
                onChange={(e) => setDefaultClahe(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span>Enable Unsharp Mask Edge Detail</span>
              <input
                type="checkbox"
                checked={defaultSharpen}
                onChange={(e) => setDefaultSharpen(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span>Enable 2x Super-Resolution Upscaling</span>
              <input
                type="checkbox"
                checked={defaultSuperRes}
                onChange={(e) => setDefaultSuperRes(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-500"
              />
            </label>
          </div>
        </div>

        {/* Section 4: Storage Location & Cloud Endpoint */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Folder className="w-4 h-4 text-amber-400" />
            <span>Storage & Cloud Upload</span>
          </div>

          <div className="flex flex-col gap-3 text-xs">
            <div>
              <label className="text-slate-300 font-medium mb-1 block">Storage Directory</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setStorageLocation('internal')}
                  className={`px-3 py-1.5 rounded-lg border font-mono transition-colors ${
                    storageLocation === 'internal'
                      ? 'bg-slate-800 border-cyan-500 text-cyan-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  Internal App Storage (Private Room DB)
                </button>
                <button
                  onClick={() => setStorageLocation('dcim')}
                  className={`px-3 py-1.5 rounded-lg border font-mono transition-colors ${
                    storageLocation === 'dcim'
                      ? 'bg-slate-800 border-cyan-500 text-cyan-300'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  MediaStore Public DCIM/DualVisionAI
                </button>
              </div>
            </div>

            <div className="pt-2">
              <label className="text-slate-300 font-medium mb-1 block">Cloud Upload Endpoint URL</label>
              <input
                type="text"
                value={cloudEndpoint}
                onChange={(e) => setCloudEndpoint(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        {/* Danger Zone: Reset Database */}
        <div className="p-5 rounded-2xl bg-red-950/20 border border-red-900/40 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-semibold text-red-300">Clear Room Database Storage</h4>
            <p className="text-[11px] text-slate-400">
              Deletes all stored front and rear captures and resets aggregate statistics.
            </p>
          </div>
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete all captures?')) {
                onClearDb();
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-200 text-xs font-medium border border-red-700/50 transition-colors"
          >
            Clear Database
          </button>
        </div>
      </div>
    </div>
  );
};
