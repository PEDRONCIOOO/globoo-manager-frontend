interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expires: number;
}

class TimeSheetCache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private defaultTTL = 30 * 1000; // 30 segundos para dados de hoje (críticos)
  private longTTL = 5 * 60 * 1000; // 5 minutos para dados históricos 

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
    
    if (!entry) {
      return null;
    }
    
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

  // Métodos específicos para TimeSheet
  setWorkerTimeSheets(workerId: string, timeSheets: unknown[]): void {
    this.set(`worker-timesheets-${workerId}`, timeSheets);
  }

  getWorkerTimeSheets(workerId: string): unknown[] | null {
    return this.get(`worker-timesheets-${workerId}`);
  }

  // NOVO: Cache específico para dados de hoje (TTL menor)
  setTodayTimeSheets(data: unknown[]): void {
    const today = new Date().toISOString().split('T')[0];
    this.set(`today-timesheets-${today}`, data, this.defaultTTL);
  }

  getTodayTimeSheets(): unknown[] | null {
    const today = new Date().toISOString().split('T')[0];
    return this.get(`today-timesheets-${today}`);
  }

  // NOVO: Cache para dados históricos (TTL maior)
  setHistoricalTimeSheets(key: string, data: unknown[]): void {
    this.set(`historical-${key}`, data, this.longTTL);
  }

  invalidateWorker(workerId: string): void {
    // Log para debug em produção
    console.log(`[TimeSheetCache] Invalidando cache para worker: ${workerId}`);
    
    // Invalidar múltiplos padrões relacionados ao worker
    const patterns = [
      `worker-timesheets-${workerId}`,
      `timesheet-${workerId}`,
      'all-timesheets'
    ];
    
    patterns.forEach(pattern => {
      this.invalidate(pattern);
      console.log(`[TimeSheetCache] Invalidado padrão: ${pattern}`);
    });
  }

  // Método adicional para forçar limpeza total em caso de inconsistências
  forceRefresh(): void {
    console.log('[TimeSheetCache] Limpeza forçada do cache');
    this.cache.clear();
  }

  // Método para debug - verificar estado do cache
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

export const timeSheetCache = new TimeSheetCache();