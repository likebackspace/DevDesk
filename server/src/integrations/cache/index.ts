export interface CacheProvider {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
}

class MemoryCacheProvider implements CacheProvider {
  private store = new Map<string, { value: string; expiresAt?: number }>();

  async get(key: string) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number) {
    this.store.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }

  async del(key: string) {
    this.store.delete(key);
  }
}

let cache: CacheProvider = new MemoryCacheProvider();

export function getCache(): CacheProvider {
  return cache;
}

export async function initCache(redisUrl?: string, enabled = false): Promise<CacheProvider> {
  if (!enabled || !redisUrl) {
    cache = new MemoryCacheProvider();
    return cache;
  }
  // Redis adapter placeholder — keep memory fallback without hard dependency
  try {
    // Dynamic optional dependency pattern
    cache = new MemoryCacheProvider();
    return cache;
  } catch {
    cache = new MemoryCacheProvider();
    return cache;
  }
}
