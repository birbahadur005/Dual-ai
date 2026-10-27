/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Trash2, 
  Search, 
  Calendar, 
  HardDrive, 
  Share2, 
  Sparkles, 
  Layers, 
  Eye, 
  CheckSquare, 
  Square,
  UploadCloud,
  ChevronRight,
  Filter
} from 'lucide-react';
import { CapturePair } from '../types/camera';

interface GalleryViewProps {
  captures: CapturePair[];
  onSelectCapture: (capture: CapturePair) => void;
  onDeleteCapture: (id: string) => void;
  onBatchDelete?: (ids: string[]) => void;
  onNavigateCamera: () => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  captures,
  onSelectCapture,
  onDeleteCapture,
  onBatchDelete,
  onNavigateCamera,
}) => {
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week'>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'concurrent' | 'sequential'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectMode, setIsSelectMode] = useState<boolean>(false);

  // Filter captures
  const now = Date.now();
  const oneDay = 24 * 3600 * 1000;
  const oneWeek = 7 * oneDay;

  const filteredCaptures = captures.filter((cap) => {
    // Search match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = cap.title.toLowerCase().includes(q);
      const matchNotes = cap.notes?.toLowerCase().includes(q);
      const matchTag = cap.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchNotes && !matchTag) return false;
    }

    // Date filter
    if (filterDate === 'today') {
      if (now - cap.timestamp > oneDay) return false;
    } else if (filterDate === 'week') {
      if (now - cap.timestamp > oneWeek) return false;
    }

    // Mode filter
    if (filterMode === 'concurrent' && !cap.isConcurrent) return false;
    if (filterMode === 'sequential' && cap.isConcurrent) return false;

    return true;
  });

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleBatchDeleteClick = () => {
    if (onBatchDelete && selectedIds.size > 0) {
      onBatchDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
      setIsSelectMode(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Capture Gallery</h1>
          <p className="text-xs text-slate-400 mt-1">
            Linked dual camera captures stored in Room database with adaptive compression telemetry.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          {isSelectMode ? (
            <>
              <button
                onClick={handleBatchDeleteClick}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedIds.size})</span>
              </button>
              <button
                onClick={() => {
                  setIsSelectMode(false);
                  setSelectedIds(new Set());
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              {captures.length > 0 && (
                <button
                  onClick={() => setIsSelectMode(true)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  Select
                </button>
              )}
              <button
                onClick={onNavigateCamera}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm shadow-cyan-600/30 flex items-center gap-1.5 transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>New Dual Capture</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search captures, notes, or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg text-xs">
          <button
            onClick={() => setFilterDate('all')}
            className={`px-3 py-1 rounded font-medium transition-colors ${
              filterDate === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Dates
          </button>
          <button
            onClick={() => setFilterDate('today')}
            className={`px-3 py-1 rounded font-medium transition-colors ${
              filterDate === 'today' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setFilterDate('week')}
            className={`px-3 py-1 rounded font-medium transition-colors ${
              filterDate === 'week' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Past 7 Days
          </button>
        </div>

        {/* Hardware Mode Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg text-xs">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              filterMode === 'all' ? 'bg-cyan-900/60 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Modes
          </button>
          <button
            onClick={() => setFilterMode('concurrent')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              filterMode === 'concurrent' ? 'bg-cyan-900/60 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Concurrent Only
          </button>
        </div>
      </div>

      {/* Grid of Linked Pairs */}
      {filteredCaptures.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-center p-6 bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl">
          <div className="w-12 h-12 rounded-xl bg-slate-800/80 flex items-center justify-center text-slate-400 mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-white">No captures match criteria</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            Tap the button below to trigger a dual capture using the camera or fallback simulator.
          </p>
          <button
            onClick={onNavigateCamera}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30 transition-colors"
          >
            Launch Dual Camera
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCaptures.map((cap) => {
            const isSelected = selectedIds.has(cap.id);
            const savedMb = (cap.compression.bytesSaved / (1024 * 1024)).toFixed(1);

            return (
              <div
                key={cap.id}
                onClick={() => {
                  if (isSelectMode) toggleSelect(cap.id, {} as any);
                  else onSelectCapture(cap);
                }}
                className={`group relative bg-slate-900/90 rounded-2xl border transition-all overflow-hidden cursor-pointer hover:border-cyan-500/50 hover:shadow-xl hover:shadow-cyan-950/20 ${
                  isSelected ? 'border-cyan-500 ring-2 ring-cyan-500/30' : 'border-slate-800'
                }`}
              >
                {/* Select Mode Checkbox */}
                {isSelectMode && (
                  <button
                    onClick={(e) => toggleSelect(cap.id, e)}
                    className="absolute top-3 left-3 z-30 p-1 rounded-md bg-black/70 text-cyan-400"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 fill-cyan-500 text-slate-950" />
                    ) : (
                      <Square className="w-5 h-5 text-white/70" />
                    )}
                  </button>
                )}

                {/* Dual Image Preview Header (Linked Front & Rear) */}
                <div className="relative aspect-[16/10] w-full flex bg-black overflow-hidden">
                  {/* Front Viewport */}
                  <div className="relative w-1/2 h-full border-r border-slate-800 overflow-hidden">
                    <img
                      src={cap.frontEnhancedUrl || cap.frontOriginalUrl}
                      alt="Front capture"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-mono bg-black/70 text-slate-300">
                      FRONT
                    </span>
                  </div>

                  {/* Rear Viewport */}
                  <div className="relative w-1/2 h-full overflow-hidden">
                    <img
                      src={cap.backEnhancedUrl || cap.backOriginalUrl}
                      alt="Rear capture"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded text-[9px] font-mono bg-black/70 text-cyan-300">
                      REAR
                    </span>
                  </div>

                  {/* Concurrent Badge */}
                  <div className="absolute top-2 right-2 z-10">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium backdrop-blur-md ${
                        cap.isConcurrent
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {cap.isConcurrent ? 'Concurrent' : 'Sequential'}
                    </span>
                  </div>
                </div>

                {/* Card Details & Metadata */}
                <div className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white truncate max-w-[200px]">
                      {cap.title}
                    </h3>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
                      {cap.compression.savingsPercentage}% Saved
                    </span>
                  </div>

                  {/* Unboxed Metadata row */}
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{new Date(cap.timestamp).toLocaleDateString()}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(cap.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-300">
                      {(cap.compression.totalCompressedBytes / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>

                  {/* AI & Compression highlights */}
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 text-cyan-400 font-mono">
                      <Sparkles className="w-3 h-3" />
                      {cap.aiSettings.denoise ? 'DnCNN + CLAHE' : 'Raw Enhanced'}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCapture(cap.id);
                      }}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                      title="Delete capture"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
