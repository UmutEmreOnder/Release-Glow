import type { StorageAdapter } from '../types';

/**
 * Default localStorage adapter with in-memory fallback.
 * Handles QuotaExceededError and SecurityError gracefully.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private fallbackStorage = new Map<string, string>();
  private useFallback = false;
  private onError?: (error: Error) => void;

  constructor(onError?: (error: Error) => void) {
    this.onError = onError;
  }

  async getItem(key: string): Promise<string | null> {
    if (this.useFallback) {
      return this.fallbackStorage.get(key) ?? null;
    }

    try {
      return localStorage.getItem(key);
    } catch (error) {
      // SecurityError in some browsers when localStorage disabled
      this.useFallback = true;
      return this.fallbackStorage.get(key) ?? null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackStorage.set(key, value);
      return;
    }

    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // QuotaExceededError or SecurityError
      this.useFallback = true;
      this.fallbackStorage.set(key, value);

      // DOMException does not extend Error in all environments (e.g. jsdom).
      // Normalise to Error so the callback signature is always satisfied.
      if (this.onError) {
        this.onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  async removeItem(key: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackStorage.delete(key);
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch (error) {
      this.useFallback = true;
      this.fallbackStorage.delete(key);
    }
  }
}
