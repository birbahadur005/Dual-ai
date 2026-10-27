/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CapturePair, CompressionStats, AiEnhancementOptions } from '../types/camera';

const DB_NAME = 'dualvision_ai_db';
const STORE_NAME = 'captures';
const DB_VERSION = 1;

export class DualVisionDatabase {
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor() {
    this.initDb();
  }

  private initDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('mode', 'mode', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  async getAllCaptures(): Promise<CapturePair[]> {
    try {
      const db = await this.initDb();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const index = store.index('timestamp');
        const req = index.openCursor(null, 'prev'); // newest first
        const results: CapturePair[] = [];

        req.onsuccess = (e) => {
          const cursor = (e.target as IDBRequest).result as IDBCursorWithValue;
          if (cursor) {
            results.push(cursor.value);
            cursor.continue();
          } else {
            resolve(results);
          }
        };

        req.onerror = () => resolve(this.getFallbackLocalStorage());
      });
    } catch {
      return this.getFallbackLocalStorage();
    }
  }

  async saveCapture(capture: CapturePair): Promise<void> {
    try {
      const db = await this.initDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(capture);
        req.onsuccess = () => {
          this.syncToLocalStorage(capture);
          resolve();
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      this.syncToLocalStorage(capture);
    }
  }

  async deleteCapture(id: string): Promise<void> {
    try {
      const db = await this.initDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(id);
        req.onsuccess = () => {
          this.deleteFromLocalStorage(id);
          resolve();
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      this.deleteFromLocalStorage(id);
    }
  }

  async clearAll(): Promise<void> {
    try {
      const db = await this.initDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
    } catch {
      // ignore
    }
    localStorage.removeItem('dualvision_captures_backup');
  }

  private syncToLocalStorage(capture: CapturePair) {
    try {
      const current = this.getFallbackLocalStorage();
      const filtered = current.filter((c) => c.id !== capture.id);
      filtered.unshift(capture);
      // Keep up to 25 items in localStorage to stay well below quotas
      localStorage.setItem('dualvision_captures_backup', JSON.stringify(filtered.slice(0, 25)));
    } catch (e) {
      console.warn('LocalStorage quota exceeded or unavailable:', e);
    }
  }

  private deleteFromLocalStorage(id: string) {
    try {
      const current = this.getFallbackLocalStorage();
      const filtered = current.filter((c) => c.id !== id);
      localStorage.setItem('dualvision_captures_backup', JSON.stringify(filtered));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }

  private getFallbackLocalStorage(): CapturePair[] {
    try {
      const stored = localStorage.getItem('dualvision_captures_backup');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  /**
   * Seed initial mock captures if database is completely empty
   */
  async seedInitialIfEmpty(): Promise<CapturePair[]> {
    const existing = await this.getAllCaptures();
    if (existing.length > 0) return existing;

    const sample1 = this.createMockPair(
      'Urban Skyline & Dual Reaction',
      Date.now() - 3600 * 1000 * 2,
      true,
      {
        autoEnhance: true,
        denoise: true,
        denoiseStrength: 75,
        brightnessContrast: true,
        contrastLevel: 65,
        sharpen: true,
        sharpenStrength: 50,
        superResolution: false,
        useGpuDelegate: true,
      },
      {
        originalFrontBytes: 1420500,
        originalBackBytes: 2840200,
        compressedFrontBytes: 420100,
        compressedBackBytes: 790400,
        totalOriginalBytes: 4260700,
        totalCompressedBytes: 1210500,
        bytesSaved: 3050200,
        savingsPercentage: 71.6,
        compressionFormat: 'WEBP',
        adaptiveQualityFront: 78,
        adaptiveQualityBack: 82,
        networkUsed: 'cellular_5g',
        processingDurationMs: 84,
      }
    );

    const sample2 = this.createMockPair(
      'Night Walk - Low Light Test',
      Date.now() - 3600 * 1000 * 24,
      false, // sequential capture fallback
      {
        autoEnhance: true,
        denoise: true,
        denoiseStrength: 90,
        brightnessContrast: true,
        contrastLevel: 80,
        sharpen: true,
        sharpenStrength: 65,
        superResolution: true,
        useGpuDelegate: true,
      },
      {
        originalFrontBytes: 1650000,
        originalBackBytes: 3120000,
        compressedFrontBytes: 390000,
        compressedBackBytes: 810000,
        totalOriginalBytes: 4770000,
        totalCompressedBytes: 1200000,
        bytesSaved: 3570000,
        savingsPercentage: 74.8,
        compressionFormat: 'WEBP',
        adaptiveQualityFront: 70,
        adaptiveQualityBack: 74,
        networkUsed: 'wifi',
        processingDurationMs: 112,
      }
    );

    await this.saveCapture(sample1);
    await this.saveCapture(sample2);
    return [sample1, sample2];
  }

  private createMockPair(
    title: string,
    timestamp: number,
    isConcurrent: boolean,
    aiSettings: AiEnhancementOptions,
    compression: CompressionStats
  ): CapturePair {
    // Generate SVG data URLs for mock thumbnails
    const frontSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#1e293b"/><circle cx="300" cy="180" r="90" fill="#d97706"/><circle cx="270" cy="165" r="10" fill="#ffffff"/><circle cx="330" cy="165" r="10" fill="#ffffff"/><path d="M 260 215 Q 300 245 340 215" stroke="#ffffff" stroke-width="6" fill="transparent"/><text x="300" y="340" fill="#94a3b8" font-size="22" font-family="sans-serif" text-anchor="middle">Front / Selfie Camera</text></svg>`;
    const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#0f172a"/><path d="M 0 320 L 150 210 L 320 280 L 480 180 L 600 290 L 600 400 L 0 400 Z" fill="#0284c7"/><circle cx="480" cy="100" r="45" fill="#facc15"/><text x="300" y="370" fill="#e2e8f0" font-size="22" font-family="sans-serif" text-anchor="middle">Rear / Environment Camera</text></svg>`;

    const frontDataUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(frontSvg);
    const backDataUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(backSvg);

    return {
      id: 'cap_' + timestamp,
      timestamp,
      title,
      frontOriginalUrl: frontDataUrl,
      frontEnhancedUrl: frontDataUrl,
      backOriginalUrl: backDataUrl,
      backEnhancedUrl: backDataUrl,
      thumbnailUrl: backDataUrl,
      isConcurrent,
      mode: 'photo',
      aiSettings,
      compression,
      tags: ['dual-shot', isConcurrent ? 'concurrent' : 'sequential', 'ai-enhanced'],
    };
  }
}

export const dualVisionDb = new DualVisionDatabase();
