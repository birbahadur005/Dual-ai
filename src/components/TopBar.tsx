/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Camera, Image as ImageIcon, BarChart3, Settings, Code2 } from 'lucide-react';

export type ActiveTab = 'camera' | 'gallery' | 'dashboard' | 'settings' | 'android-code';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onQuickCapture?: () => void;
  onOpenApkModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  onQuickCapture,
  onOpenApkModal,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-50">
      {/* Zone 1: Brand Wordmark */}
      <div 
        onClick={() => onTabChange('camera')}
        className="flex items-center gap-2.5 cursor-pointer text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-400 transition-colors"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
          <Camera className="w-4 h-4" />
        </div>
        <span>DualVision AI</span>
      </div>

      {/* Zone 2: Navigation Links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
        <button
          onClick={() => onTabChange('camera')}
          className={`flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
            activeTab === 'camera' ? 'text-cyan-400 font-semibold' : ''
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Camera</span>
        </button>

        <button
          onClick={() => onTabChange('gallery')}
          className={`flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
            activeTab === 'gallery' ? 'text-cyan-400 font-semibold' : ''
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Gallery</span>
        </button>

        <button
          onClick={() => onTabChange('dashboard')}
          className={`flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
            activeTab === 'dashboard' ? 'text-cyan-400 font-semibold' : ''
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => onTabChange('android-code')}
          className={`flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
            activeTab === 'android-code' ? 'text-cyan-400 font-semibold' : ''
          }`}
        >
          <Code2 className="w-4 h-4" />
          <span>Android Source</span>
        </button>

        <button
          onClick={() => onTabChange('settings')}
          className={`flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
            activeTab === 'settings' ? 'text-cyan-400 font-semibold' : ''
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>
      </nav>

      {/* Zone 3: Primary Action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={onOpenApkModal}
          className="px-4 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-lg hover:bg-cyan-500 active:scale-95 transition-all shadow-sm shadow-cyan-600/30 whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Download APK</span>
        </button>
      </div>
    </header>
  );
};
