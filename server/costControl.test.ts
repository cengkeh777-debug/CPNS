import test from 'node:test';
import assert from 'node:assert/strict';
import { CostControlManager } from './costControl';

test('cache hit avoids consuming daily quota and returns stored value', () => {
  const manager = new CostControlManager({ perUserDailyLimit: 2, dailyGlobalLimit: 10 });
  const key = CostControlManager.buildCacheKey('explain', { qId: 'twk-1' });

  manager.setCached(key, { explanation: 'Pasal 1 ayat (3) UUD 1945' }, 1000);
  const cached = manager.getCached<{ explanation: string }>(key, 2000);
  assert.deepEqual(cached, { explanation: 'Pasal 1 ayat (3) UUD 1945' });

  manager.recordCacheHit('/api/ai/explain', 'gemini-4-hydrogen', 'user-1', 2000);
  const status = manager.getUserQuotaStatus('user-1', 2000);
  assert.equal(status.usedToday, 0);
  assert.equal(status.remainingToday, 2);
});

test('duplicate in-flight requests are blocked while active', () => {
  const manager = new CostControlManager({ perUserDailyLimit: 5, rateLimitPerMinute: 10 });
  const reqHash = CostControlManager.buildCacheKey('gen', { topic: 'Pancasila' });

  const first = manager.checkAndReserveExecution('user-a', reqHash, '/api/ai/generate', 'gemini-4-hydrogen', 10_000);
  assert.equal(first.allowed, true);

  const duplicate = manager.checkAndReserveExecution('user-a', reqHash, '/api/ai/generate', 'gemini-4-hydrogen', 10_500);
  assert.equal(duplicate.allowed, false);
  assert.equal(duplicate.reason, 'duplicate_in_flight');

  manager.releaseExecution(reqHash, '/api/ai/generate', 'gemini-4-hydrogen', 'user-a', true, 120, 300, false, 11_000);
  const afterRelease = manager.checkAndReserveExecution('user-a', reqHash, '/api/ai/generate', 'gemini-4-hydrogen', 12_000);
  assert.equal(afterRelease.allowed, true);
});

test('sliding-window rate limiter blocks excess requests within 60 seconds', () => {
  const manager = new CostControlManager({ rateLimitPerMinute: 2, perUserDailyLimit: 10 });
  const r1 = manager.checkAndReserveExecution('user-b', 'h1', '/api/ai/tutor', 'gemini-4-hydrogen', 1_000);
  manager.releaseExecution('h1', '/api/ai/tutor', 'gemini-4-hydrogen', 'user-b', true, 50, 100, false, 1_100);

  const r2 = manager.checkAndReserveExecution('user-b', 'h2', '/api/ai/tutor', 'gemini-4-hydrogen', 2_000);
  manager.releaseExecution('h2', '/api/ai/tutor', 'gemini-4-hydrogen', 'user-b', true, 50, 100, false, 2_100);

  const r3 = manager.checkAndReserveExecution('user-b', 'h3', '/api/ai/tutor', 'gemini-4-hydrogen', 3_000);
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.equal(r3.reason, 'rate_limited');
  assert.ok((r3.retryAfterSeconds ?? 0) >= 50);

  // After 61 seconds, window clears
  const r4 = manager.checkAndReserveExecution('user-b', 'h4', '/api/ai/tutor', 'gemini-4-hydrogen', 63_000);
  assert.equal(r4.allowed, true);
});

test('daily quota and budget alert status transition from normal to warning to critical', () => {
  const manager = new CostControlManager({
    perUserDailyLimit: 10,
    dailyGlobalLimit: 10,
    rateLimitPerMinute: 20,
    budgetAlertThresholdPct: 80,
  });

  assert.equal(manager.getBudgetAlertStatus(), 'normal');

  for (let i = 0; i < 8; i++) {
    const res = manager.checkAndReserveExecution('user-c', `h-${i}`, '/api/ai/tutor', 'gemini-4-hydrogen', 1000 + i * 10);
    assert.equal(res.allowed, true);
    manager.releaseExecution(`h-${i}`, '/api/ai/tutor', 'gemini-4-hydrogen', 'user-c', true, 100, 100, false, 1005 + i * 10);
  }
  assert.equal(manager.getBudgetAlertStatus(), 'warning');

  for (let i = 8; i < 10; i++) {
    const res = manager.checkAndReserveExecution('user-c', `h-${i}`, '/api/ai/tutor', 'gemini-4-hydrogen', 2000 + i * 10);
    assert.equal(res.allowed, true);
    manager.releaseExecution(`h-${i}`, '/api/ai/tutor', 'gemini-4-hydrogen', 'user-c', true, 100, 100, false, 2005 + i * 10);
  }
  assert.equal(manager.getBudgetAlertStatus(), 'critical');

  const blocked = manager.checkAndReserveExecution('user-c', 'h-10', '/api/ai/tutor', 'gemini-4-hydrogen', 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'user_quota_exceeded');
});

test('deepResearchEnabled defaults to false so paid services are never auto-activated', () => {
  const manager = new CostControlManager();
  assert.equal(manager.getConfig().deepResearchEnabled, false);
});
