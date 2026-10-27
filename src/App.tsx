/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TopBar, ActiveTab } from './components/TopBar';
import { CameraView } from './components/CameraView';
import { EnhancementModal } from './components/EnhancementModal';
import { GalleryView } from './components/GalleryView';
import { CaptureDetailModal } from './components/CaptureDetailModal';
import { DashboardView } from './components/DashboardView';
import { SettingsView } from './components/SettingsView';
import { AndroidCodeModal } from './components/AndroidCodeModal';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { SplashView } from './components/SplashView';
import { CapturePair, CameraMode, AiEnhancementOptions, CompressionStats } from './types/camera';
import { dualVisionDb } from './services/db';

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [showApkModal, setShowApkModal] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('camera');
  const [captures, setCaptures] = useState<CapturePair[]>([]);
  const [isBatteryFriendly, setIsBatteryFriendly] = useState<boolean>(false);

  // Transient capture state for Enhancement Preview
  const [pendingCapture, setPendingCapture] = useState<{
    frontUrl: string;
    backUrl: string;
    isConcurrent: boolean;
    mode: CameraMode;
  } | null>(null);

  // Detail inspection modal
  const [inspectingCapture, setInspectingCapture] = useState<CapturePair | null>(null);

  // Load database captures on start
  useEffect(() => {
    async function loadData() {
      const items = await dualVisionDb.seedInitialIfEmpty();
      setCaptures(items);
    }
    loadData();
  }, []);

  // Handle capture completion from CameraView
  const handleCameraCaptureComplete = (
    frontUrl: string,
    backUrl: string,
    isConcurrent: boolean,
    mode: CameraMode
  ) => {
    setPendingCapture({
      frontUrl,
      backUrl,
      isConcurrent,
      mode,
    });
  };

  // Handle commit from Enhancement Preview to Database
  const handleSaveEnhancedCapture = async (enhancedData: {
    frontEnhancedUrl: string;
    backEnhancedUrl: string;
    aiSettings: AiEnhancementOptions;
    compression: CompressionStats;
  }) => {
    if (!pendingCapture) return;

    const newPair: CapturePair = {
      id: `cap_${Date.now()}`,
      timestamp: Date.now(),
      title: `Dual Capture #${captures.length + 1}`,
      frontOriginalUrl: pendingCapture.frontUrl,
      frontEnhancedUrl: enhancedData.frontEnhancedUrl,
      backOriginalUrl: pendingCapture.backUrl,
      backEnhancedUrl: enhancedData.backEnhancedUrl,
      thumbnailUrl: enhancedData.backEnhancedUrl,
      isConcurrent: pendingCapture.isConcurrent,
      mode: pendingCapture.mode,
      aiSettings: enhancedData.aiSettings,
      compression: enhancedData.compression,
      tags: ['dual-shot', pendingCapture.isConcurrent ? 'concurrent' : 'sequential'],
    };

    await dualVisionDb.saveCapture(newPair);
    setCaptures((prev) => [newPair, ...prev]);
    setPendingCapture(null);
    setActiveTab('gallery');
  };

  // Delete capture from database
  const handleDeleteCapture = async (id: string) => {
    await dualVisionDb.deleteCapture(id);
    setCaptures((prev) => prev.filter((c) => c.id !== id));
    if (inspectingCapture?.id === id) {
      setInspectingCapture(null);
    }
  };

  // Batch delete
  const handleBatchDelete = async (ids: string[]) => {
    for (const id of ids) {
      await dualVisionDb.deleteCapture(id);
    }
    setCaptures((prev) => prev.filter((c) => !ids.includes(c.id)));
  };

  // Clear entire database
  const handleClearDb = async () => {
    await dualVisionDb.clearAll();
    setCaptures([]);
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col font-sans">
      {/* Splash Screen */}
      {showSplash && <SplashView onDismiss={() => setShowSplash(false)} />}

      {/* Top Bar Navigation */}
      <TopBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setPendingCapture(null);
        }}
        onOpenApkModal={() => setShowApkModal(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'camera' && (
          <CameraView
            onCaptureComplete={handleCameraCaptureComplete}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryView
            captures={captures}
            onSelectCapture={(cap) => setInspectingCapture(cap)}
            onDeleteCapture={handleDeleteCapture}
            onBatchDelete={handleBatchDelete}
            onNavigateCamera={() => setActiveTab('camera')}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            captures={captures}
            isBatteryFriendly={isBatteryFriendly}
            onToggleBatteryFriendly={setIsBatteryFriendly}
            onNavigateCamera={() => setActiveTab('camera')}
          />
        )}

        {activeTab === 'android-code' && <AndroidCodeModal />}

        {activeTab === 'settings' && <SettingsView onClearDb={handleClearDb} />}
      </main>

      {/* Enhancement Modal (when a shot has been taken) */}
      {pendingCapture && (
        <EnhancementModal
          frontUrl={pendingCapture.frontUrl}
          backUrl={pendingCapture.backUrl}
          isConcurrent={pendingCapture.isConcurrent}
          mode={pendingCapture.mode}
          onSave={handleSaveEnhancedCapture}
          onCancel={() => setPendingCapture(null)}
        />
      )}

      {/* Capture Detail Modal */}
      {inspectingCapture && (
        <CaptureDetailModal
          capture={inspectingCapture}
          onClose={() => setInspectingCapture(null)}
          onDelete={handleDeleteCapture}
        />
      )}

      {/* APK Download Modal */}
      {showApkModal && (
        <ApkDownloadModal onClose={() => setShowApkModal(false)} />
      )}
    </div>
  );
}
