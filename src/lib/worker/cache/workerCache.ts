interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expires: number;
}

class WorkerCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private defaultTTL = 5 * 60 * 1000; // 5 minutos

  set<T>(key: string, data: T, ttl: number = this.defaultTTL): void {
    const expires = Date.now() + ttl;
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expires
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  invalidate(pattern?: string): void {
    if (!pattern) {
      this.cache.clear();
      return;
    }
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  // Métodos específicos para Worker
  setWorkers(workers: unknown[]): void {
    this.set('workers', workers);
  }

  getWorkers(): unknown[] | null {
    return this.get('workers');
  }

  setWorkerById(workerId: string, worker: unknown): void {
    this.set(`worker-${workerId}`, worker);
  }

  getWorkerById(workerId: string): unknown | null {
    return this.get(`worker-${workerId}`);
  }

  invalidateWorker(workerId: string): void {
    this.invalidate(`worker-${workerId}`);
  }
}

export const workerCache = new WorkerCache();