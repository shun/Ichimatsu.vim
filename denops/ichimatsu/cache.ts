// Cache for ichimatsu.vim

import type { CsvData } from "./types.ts";

/**
 * Cache entry
 */
type CacheEntry<T> = {
  value: T;
  timestamp: number;
};

/**
 * Simple LRU cache
 */
type Cache<T> = {
  data: Map<string, CacheEntry<T>>;
  maxSize: number;
  ttl: number; // Time to live in milliseconds
};

/**
 * Create cache
 */
export function createCache<T>(
  maxSize: number = 100,
  ttl: number = 60000,
): Cache<T> {
  return {
    data: new Map(),
    maxSize,
    ttl,
  };
}

/**
 * Get value from cache
 */
export function cacheGet<T>(
  cache: Cache<T>,
  key: string,
): T | undefined {
  const entry = cache.data.get(key);
  if (!entry) return undefined;

  // Check if expired
  const now = Date.now();
  if (now - entry.timestamp > cache.ttl) {
    cache.data.delete(key);
    return undefined;
  }

  return entry.value;
}

/**
 * Set value in cache
 */
export function cacheSet<T>(
  cache: Cache<T>,
  key: string,
  value: T,
): void {
  // Evict oldest if at capacity
  if (cache.data.size >= cache.maxSize) {
    const firstKey = cache.data.keys().next().value;
    if (firstKey) {
      cache.data.delete(firstKey);
    }
  }

  cache.data.set(key, {
    value,
    timestamp: Date.now(),
  });
}

/**
 * Clear cache
 */
export function cacheClear<T>(cache: Cache<T>): void {
  cache.data.clear();
}

/**
 * Create cache key for line range
 */
export function createRangeKey(
  startLine: number,
  endLine: number,
  delimiter: string,
): string {
  return `${startLine}-${endLine}-${delimiter}`;
}

/**
 * Parse cache (for parsed CSV data)
 */
export type ParseCache = Cache<CsvData>;

/**
 * Column width cache
 */
export type ColumnWidthCache = Cache<number[]>;
