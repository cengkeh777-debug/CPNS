import crypto from 'node:crypto';

export type BudgetAlertStatus = 'normal' | 'warning' | 'critical';

export interface CostControlConfig {
  perUserDailyLimit: number;
  dailyGlobalLimit: number;
  rateLimitPerMinute: number;
  cacheTtlMs: number;
  maxCacheEntries: number;
  budgetAlertThresholdPct: number;
  deepResearchEnabled: boolean;
}

export interface UsageLogEntry {
  id: string;
  timestamp: string;
  endpoint: string;
  model: string;
  userKey: string;
  cacheHit: boolean;
  status: 'success' | 'cached' | 'rate_limited' | 'quota_exceeded' | 'duplicate_blocked' | 'error';
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
}

export interface CacheEntry<T = unknown> {
  value: T;
  createdAt: number;
  expiresAt: number;
  hits: number;
}

export interface CheckAccessResult {
  allowed: boolean;
  reason?: 'rate_limited' | 'user_quota_exceeded' | 'global_quota_exceeded' | 'duplicate_in_flight';
  retryAfterSeconds?: number;
  message?: string;
}

export const DEFAULT_COST_CONTROL_CONFIG: CostControlConfig = {
  perUserDailyLimit: 25,
  dailyGlobalLimit: 250,
  rateLimitPerMinute: 6,
  cacheTtlMs: 24 * 60 * 60 * 1000, // 24 hours
  maxCacheEntries: 200,
  budgetAlertThresholdPct: 80,
  deepResearchEnabled: false, // Never auto-activate paid services
};

export class CostControlManager {
  private config: CostControlConfig;
  private currentDay: string;
  private globalDailyCalls = 0;
  private userDailyCalls = new Map<string, number>();
  private rateWindow = new Map<string, number[]>();
  private cache = new Map<string, CacheEntry>();
  private inFlight = new Map<string, number>();
  private logs: UsageLogEntry[] = [];

  private stats = {
    totalRequests: 0,
    geminiApiCalls: 0,
    cacheHits: 0,
    duplicateBlocked: 0,
    rateLimitedBlocked: 0,
    quotaBlocked: 0,
    estimatedInputTokens: 0,
    estimatedOutputTokens: 0,
  };

  constructor(initialConfig: Partial<CostControlConfig> = {}) {
    this.config = { ...DEFAULT_COST_CONTROL_CONFIG, ...initialConfig };
    this.currentDay = this.getDayKey(Date.now());
  }

  private getDayKey(nowMs: number): string {
    return new Date(nowMs).toISOString().slice(0, 10);
  }

  private rolloverIfNeeded(nowMs: number): void {
    const day = this.getDayKey(nowMs);
    if (day !== this.currentDay) {
      this.currentDay = day;
      this.globalDailyCalls = 0;
      this.userDailyCalls.clear();
    }
  }

  public static buildCacheKey(namespace: string, payload: unknown): string {
    const serialized = JSON.stringify({ namespace, payload });
    return crypto.createHash('sha256').update(serialized).digest('hex');
  }

  public static estimateTokensFromText(text: string): number {
    if (!text) return 0;
    return Math.max(1, Math.ceil(text.length / 4));
  }

  public getConfig(): CostControlConfig {
    return { ...this.config };
  }

  public updateConfig(patch: Partial<CostControlConfig>): CostControlConfig {
    if (typeof patch.perUserDailyLimit === 'number' && patch.perUserDailyLimit >= 1 && patch.perUserDailyLimit <= 500) {
      this.config.perUserDailyLimit = Math.floor(patch.perUserDailyLimit);
    }
    if (typeof patch.dailyGlobalLimit === 'number' && patch.dailyGlobalLimit >= 10 && patch.dailyGlobalLimit <= 10000) {
      this.config.dailyGlobalLimit = Math.floor(patch.dailyGlobalLimit);
    }
    if (typeof patch.rateLimitPerMinute === 'number' && patch.rateLimitPerMinute >= 1 && patch.rateLimitPerMinute <= 60) {
      this.config.rateLimitPerMinute = Math.floor(patch.rateLimitPerMinute);
    }
    if (typeof patch.budgetAlertThresholdPct === 'number' && patch.budgetAlertThresholdPct >= 50 && patch.budgetAlertThresholdPct <= 99) {
      this.config.budgetAlertThresholdPct = Math.floor(patch.budgetAlertThresholdPct);
    }
    if (typeof patch.deepResearchEnabled === 'boolean') {
      this.config.deepResearchEnabled = patch.deepResearchEnabled;
    }
    return this.getConfig();
  }

  public getCached<T>(key: string, nowMs = Date.now()): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (nowMs > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    entry.hits += 1;
    // Refresh LRU order
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.value as T;
  }

  public setCached<T>(key: string, value: T, nowMs = Date.now()): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    while (this.cache.size >= this.config.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (!oldestKey) break;
      this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      value,
      createdAt: nowMs,
      expiresAt: nowMs + this.config.cacheTtlMs,
      hits: 0,
    });
  }

  public clearCache(): number {
    const count = this.cache.size;
    this.cache.clear();
    return count;
  }

  public recordCacheHit(endpoint: string, model: string, userKey: string, nowMs = Date.now()): void {
    this.rolloverIfNeeded(nowMs);
    this.stats.totalRequests += 1;
    this.stats.cacheHits += 1;
    this.appendLog({
      id: crypto.randomUUID(),
      timestamp: new Date(nowMs).toISOString(),
      endpoint,
      model,
      userKey: this.maskUserKey(userKey),
      cacheHit: true,
      status: 'cached',
      estimatedInputTokens: 0,
      estimatedOutputTokens: 0,
    });
  }

  public checkAndReserveExecution(
    userKey: string,
    requestHash: string,
    endpoint: string,
    model: string,
    nowMs = Date.now()
  ): CheckAccessResult {
    this.rolloverIfNeeded(nowMs);
    this.stats.totalRequests += 1;

    // 1. Duplicate in-flight prevention (ignore stale locks > 2 minutes)
    const activeSince = this.inFlight.get(requestHash);
    if (activeSince !== undefined && nowMs - activeSince < 120_000) {
      this.stats.duplicateBlocked += 1;
      this.appendLog({
        id: crypto.randomUUID(),
        timestamp: new Date(nowMs).toISOString(),
        endpoint,
        model,
        userKey: this.maskUserKey(userKey),
        cacheHit: false,
        status: 'duplicate_blocked',
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
      });
      return {
        allowed: false,
        reason: 'duplicate_in_flight',
        message: 'Permintaan serupa sedang diproses. Mohon tunggu hingga selesai untuk mencegah duplikasi kuota.',
      };
    }

    // 2. Sliding-window rate limit (per minute)
    const windowStart = nowMs - 60_000;
    const timestamps = (this.rateWindow.get(userKey) ?? []).filter((ts) => ts > windowStart);
    if (timestamps.length >= this.config.rateLimitPerMinute) {
      const oldestInWindow = timestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + 60_000 - nowMs) / 1000));
      this.rateWindow.set(userKey, timestamps);
      this.stats.rateLimitedBlocked += 1;
      this.appendLog({
        id: crypto.randomUUID(),
        timestamp: new Date(nowMs).toISOString(),
        endpoint,
        model,
        userKey: this.maskUserKey(userKey),
        cacheHit: false,
        status: 'rate_limited',
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
      });
      return {
        allowed: false,
        reason: 'rate_limited',
        retryAfterSeconds,
        message: `Batas kecepatan permintaan tercapai (${this.config.rateLimitPerMinute}/menit). Coba lagi dalam ${retryAfterSeconds} detik.`,
      };
    }

    // 3. Per-user daily quota
    const userCount = this.userDailyCalls.get(userKey) ?? 0;
    if (userCount >= this.config.perUserDailyLimit) {
      this.stats.quotaBlocked += 1;
      this.appendLog({
        id: crypto.randomUUID(),
        timestamp: new Date(nowMs).toISOString(),
        endpoint,
        model,
        userKey: this.maskUserKey(userKey),
        cacheHit: false,
        status: 'quota_exceeded',
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
      });
      return {
        allowed: false,
        reason: 'user_quota_exceeded',
        message: `Batas harian AI peserta (${this.config.perUserDailyLimit} permintaan/hari) telah tercapai. Materi, Bank Soal Publik, dan Simulasi CAT tetap dapat digunakan tanpa batas.`,
      };
    }

    // 4. Global daily quota
    if (this.globalDailyCalls >= this.config.dailyGlobalLimit) {
      this.stats.quotaBlocked += 1;
      this.appendLog({
        id: crypto.randomUUID(),
        timestamp: new Date(nowMs).toISOString(),
        endpoint,
        model,
        userKey: this.maskUserKey(userKey),
        cacheHit: false,
        status: 'quota_exceeded',
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
      });
      return {
        allowed: false,
        reason: 'global_quota_exceeded',
        message: 'Kuota harian AI platform gratis telah mencapai batas pengaman hari ini untuk mencegah biaya berlebih. Fitur non-AI tetap tersedia gratis.',
      };
    }

    // Reserve execution slot
    timestamps.push(nowMs);
    this.rateWindow.set(userKey, timestamps);
    this.inFlight.set(requestHash, nowMs);
    this.userDailyCalls.set(userKey, userCount + 1);
    this.globalDailyCalls += 1;
    this.stats.geminiApiCalls += 1;

    return { allowed: true };
  }

  public releaseExecution(
    requestHash: string,
    endpoint: string,
    model: string,
    userKey: string,
    success: boolean,
    estimatedInputTokens: number,
    estimatedOutputTokens: number,
    rollbackQuotaOnError = false,
    nowMs = Date.now()
  ): void {
    this.inFlight.delete(requestHash);
    if (!success && rollbackQuotaOnError) {
      const current = this.userDailyCalls.get(userKey) ?? 0;
      if (current > 0) this.userDailyCalls.set(userKey, current - 1);
      if (this.globalDailyCalls > 0) this.globalDailyCalls -= 1;
    }
    this.stats.estimatedInputTokens += Math.max(0, estimatedInputTokens);
    this.stats.estimatedOutputTokens += Math.max(0, estimatedOutputTokens);
    this.appendLog({
      id: crypto.randomUUID(),
      timestamp: new Date(nowMs).toISOString(),
      endpoint,
      model,
      userKey: this.maskUserKey(userKey),
      cacheHit: false,
      status: success ? 'success' : 'error',
      estimatedInputTokens: Math.max(0, estimatedInputTokens),
      estimatedOutputTokens: Math.max(0, estimatedOutputTokens),
    });
  }

  public getUserQuotaStatus(userKey: string, nowMs = Date.now()) {
    this.rolloverIfNeeded(nowMs);
    const usedToday = this.userDailyCalls.get(userKey) ?? 0;
    const remainingToday = Math.max(0, this.config.perUserDailyLimit - usedToday);
    return {
      day: this.currentDay,
      usedToday,
      dailyLimit: this.config.perUserDailyLimit,
      remainingToday,
      rateLimitPerMinute: this.config.rateLimitPerMinute,
      freeModel: 'gemini-4-hydrogen',
      deepResearchEnabled: this.config.deepResearchEnabled,
      globalUtilizationPct: Math.min(100, Math.round((this.globalDailyCalls / this.config.dailyGlobalLimit) * 100)),
    };
  }

  public getBudgetAlertStatus(): BudgetAlertStatus {
    const pct = (this.globalDailyCalls / this.config.dailyGlobalLimit) * 100;
    if (pct >= 100) return 'critical';
    if (pct >= this.config.budgetAlertThresholdPct) return 'warning';
    return 'normal';
  }

  public getAdminSnapshot(nowMs = Date.now()) {
    this.rolloverIfNeeded(nowMs);
    const cacheHitRatePct =
      this.stats.totalRequests > 0
        ? Math.round((this.stats.cacheHits / this.stats.totalRequests) * 100)
        : 0;
    const globalUtilizationPct = Math.min(
      100,
      Math.round((this.globalDailyCalls / this.config.dailyGlobalLimit) * 100)
    );

    return {
      day: this.currentDay,
      config: this.getConfig(),
      metrics: {
        ...this.stats,
        dailyGlobalUsed: this.globalDailyCalls,
        dailyGlobalLimit: this.config.dailyGlobalLimit,
        activeCachedEntries: this.cache.size,
        activeUniqueUsersToday: this.userDailyCalls.size,
        cacheHitRatePct,
        globalUtilizationPct,
        budgetAlertStatus: this.getBudgetAlertStatus(),
      },
      recentLogs: [...this.logs].slice(0, 30),
    };
  }

  private maskUserKey(userKey: string): string {
    if (userKey.length <= 6) return 'peserta';
    return `${userKey.slice(0, 4)}…${userKey.slice(-3)}`;
  }

  private appendLog(entry: UsageLogEntry): void {
    this.logs.unshift(entry);
    if (this.logs.length > 100) {
      this.logs.length = 100;
    }
  }
}
