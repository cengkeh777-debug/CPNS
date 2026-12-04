import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { CostControlManager } from './server/costControl';
import {
  claimFirstRunAdminPasscode,
  isAdminConfigured,
  isEnvPasscodeConfigured,
  mintAdminToken,
  verifyAdminPasscode,
  verifyAdminToken,
  verifyFirebaseAdminIdToken,
} from './server/adminAuth';
import {
  analyzeDocumentFile,
  analyzeYouTubeVideoAndCreateLesson,
  DEEP_RESEARCH_AGENT,
  explainQuestionStepByStep,
  extractUpdatesFromUploadedDocument,
  FREE_TIER_MODEL,
  GeminiServiceError,
  generatePracticeQuestions,
  getDeepResearchStatus,
  refreshMonitoredSourceWithUrlContext,
  searchPublicCpnsSources,
  startDeepResearch,
  tutorChatTurn,
} from './server/geminiService';
import {
  HONEST_SCOPE_STATEMENT,
  ResearchEngineStore,
  UpdateChannel,
  validatePublicSourceUrl,
} from './server/researchEngine';
import {
  validatePublicYouTubeVideoUrl,
  VideoSubtestCategory,
  YOUTUBE_AUTHORITY_DISCLAIMER,
  YOUTUBE_COPYRIGHT_POLICY_NOTE,
  YouTubeLearningStore,
} from './server/youtubeEngine';

const PORT = Number(process.env.PORT) || 3000;
const costControl = new CostControlManager();
const researchStore = new ResearchEngineStore();
const youtubeStore = new YouTubeLearningStore();

const ALLOWED_DOCUMENT_MIME_TYPES = new Map<string, string>([
  ['.pdf', 'application/pdf'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024, // 12 MB
  },
});

function getUserKey(req: Request): string {
  const clientHeader = req.header('x-candidate-id');
  if (clientHeader && /^[a-zA-Z0-9_-]{3,64}$/.test(clientHeader)) {
    return clientHeader;
  }
  const ip = req.ip || req.socket.remoteAddress || 'anon';
  return `ip-${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 12)}`;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const result = verifyAdminToken(req.header('authorization'));
  if (!result.valid) {
    res.status(401).json({ error: 'Sesi administrator tidak valid atau telah berakhir.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, freeModel: FREE_TIER_MODEL, service: 'CPNS Master AI' });
  });

  app.get('/api/quota/status', (req, res) => {
    const userKey = getUserKey(req);
    res.json(costControl.getUserQuotaStatus(userKey));
  });

  // 1. AI Practice Question Generator (Free-Tier gemini-4-hydrogen + Cache + Rate Limit)
  app.post('/api/ai/generate-questions', async (req, res) => {
    const userKey = getUserKey(req);
    const { category, topic, difficulty, count } = req.body ?? {};

    if (!['TWK', 'TIU', 'TKP'].includes(category)) {
      res.status(400).json({ error: 'Kategori harus berupa TWK, TIU, atau TKP.' });
      return;
    }
    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.trim().length > 100) {
      res.status(400).json({ error: 'Topik latihan harus diisi (2-100 karakter).' });
      return;
    }
    const safeDifficulty = ['Dasar', 'Standar BKN', 'HOTS'].includes(difficulty)
      ? (difficulty as 'Dasar' | 'Standar BKN' | 'HOTS')
      : 'Standar BKN';
    const safeCount = typeof count === 'number' ? Math.min(5, Math.max(1, Math.floor(count))) : 3;

    const normalizedTopic = topic.trim().toLowerCase();
    const cacheKey = CostControlManager.buildCacheKey('generate-questions', {
      category,
      normalizedTopic,
      safeDifficulty,
      safeCount,
    });

    const cached = costControl.getCached<{ questions: unknown[] }>(cacheKey);
    if (cached) {
      costControl.recordCacheHit('/api/ai/generate-questions', FREE_TIER_MODEL, userKey);
      res.json({
        ...cached,
        cached: true,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('inflight-gen', { userKey, cacheKey });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/ai/generate-questions',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({
        error: access.message,
        reason: access.reason,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    try {
      const result = await generatePracticeQuestions({
        category,
        topic: topic.trim(),
        difficulty: safeDifficulty,
        count: safeCount,
      });
      const payload = { questions: result.questions };
      costControl.setCached(cacheKey, payload);
      costControl.releaseExecution(
        reqHash,
        '/api/ai/generate-questions',
        FREE_TIER_MODEL,
        userKey,
        true,
        result.inputTokens,
        result.outputTokens
      );
      res.json({
        ...payload,
        cached: false,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal membuat soal AI.');
      costControl.releaseExecution(
        reqHash,
        '/api/ai/generate-questions',
        FREE_TIER_MODEL,
        userKey,
        false,
        0,
        0,
        true
      );
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // 2. Step-by-Step Question Explanation (Free-Tier gemini-4-hydrogen + Cache)
  app.post('/api/ai/explain', async (req, res) => {
    const userKey = getUserKey(req);
    const { questionId, category, question, options, correctOption, userOption } = req.body ?? {};

    if (typeof question !== 'string' || !options || typeof options !== 'object' || typeof correctOption !== 'string') {
      res.status(400).json({ error: 'Data soal untuk penjelasan tidak lengkap.' });
      return;
    }

    const cacheKey = CostControlManager.buildCacheKey('explain', {
      questionId: questionId || question.slice(0, 120),
      correctOption,
      userOption: userOption || '',
    });

    const cached = costControl.getCached<{ explanation: string }>(cacheKey);
    if (cached) {
      costControl.recordCacheHit('/api/ai/explain', FREE_TIER_MODEL, userKey);
      res.json({
        ...cached,
        cached: true,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('inflight-explain', { userKey, cacheKey });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/ai/explain',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({
        error: access.message,
        reason: access.reason,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    try {
      const result = await explainQuestionStepByStep({
        category: String(category || 'SKD'),
        question: question.slice(0, 1500),
        options,
        correctOption,
        userOption,
      });
      const payload = { explanation: result.explanation };
      costControl.setCached(cacheKey, payload);
      costControl.releaseExecution(
        reqHash,
        '/api/ai/explain',
        FREE_TIER_MODEL,
        userKey,
        true,
        result.inputTokens,
        result.outputTokens
      );
      res.json({
        ...payload,
        cached: false,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal membuat pembahasan AI.');
      costControl.releaseExecution(reqHash, '/api/ai/explain', FREE_TIER_MODEL, userKey, false, 0, 0, true);
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // 3. Gemini AI Tutor (Free-Tier gemini-4-hydrogen + Cache for identical prompts)
  app.post('/api/ai/tutor', async (req, res) => {
    const userKey = getUserKey(req);
    const { message, history, focusCategory } = req.body ?? {};

    if (typeof message !== 'string' || message.trim().length < 2 || message.trim().length > 1000) {
      res.status(400).json({ error: 'Pertanyaan untuk AI Tutor harus antara 2 hingga 1000 karakter.' });
      return;
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (item): item is { role: 'user' | 'model'; text: string } =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string'
          )
          .slice(-6)
      : [];

    const normalizedMsg = message.trim().toLowerCase();
    const cacheKey = CostControlManager.buildCacheKey('tutor', {
      normalizedMsg,
      focusCategory: focusCategory || 'UMUM',
      historyLen: safeHistory.length,
    });

    if (safeHistory.length === 0) {
      const cached = costControl.getCached<{ reply: string }>(cacheKey);
      if (cached) {
        costControl.recordCacheHit('/api/ai/tutor', FREE_TIER_MODEL, userKey);
        res.json({
          ...cached,
          cached: true,
          model: FREE_TIER_MODEL,
          quota: costControl.getUserQuotaStatus(userKey),
        });
        return;
      }
    }

    const reqHash = CostControlManager.buildCacheKey('inflight-tutor', { userKey, normalizedMsg });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/ai/tutor',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({
        error: access.message,
        reason: access.reason,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    try {
      const result = await tutorChatTurn({
        message: message.trim(),
        history: safeHistory,
        focusCategory,
      });
      const payload = { reply: result.reply };
      if (safeHistory.length === 0) {
        costControl.setCached(cacheKey, payload);
      }
      costControl.releaseExecution(
        reqHash,
        '/api/ai/tutor',
        FREE_TIER_MODEL,
        userKey,
        true,
        result.inputTokens,
        result.outputTokens
      );
      res.json({
        ...payload,
        cached: false,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal menghubungi AI Tutor.');
      costControl.releaseExecution(reqHash, '/api/ai/tutor', FREE_TIER_MODEL, userKey, false, 0, 0, true);
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // 4. Document & File Analysis (.pdf, .docx, .xlsx, .pptx via inlineData on gemini-4-hydrogen)
  app.post('/api/ai/analyze-document', upload.single('file'), async (req, res) => {
    const userKey = getUserKey(req);
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Silakan unggah berkas PDF, Word (.docx), Excel (.xlsx), atau PowerPoint (.pptx).' });
      return;
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const standardMime = ALLOWED_DOCUMENT_MIME_TYPES.get(ext);
    if (!standardMime) {
      res.status(400).json({
        error: 'Format berkas tidak didukung. Gunakan format .pdf, .docx, .xlsx, atau .pptx.',
      });
      return;
    }

    const taskType = ['summary', 'extract', 'qa'].includes(req.body?.taskType)
      ? (req.body.taskType as 'summary' | 'extract' | 'qa')
      : 'summary';
    const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 500) : '';

    const fileDigest = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const cacheKey = CostControlManager.buildCacheKey('analyze-doc', {
      fileDigest,
      taskType,
      question: question.toLowerCase(),
    });

    const cached = costControl.getCached<{ analysis: string; structuredPoints: unknown[] }>(cacheKey);
    if (cached) {
      costControl.recordCacheHit('/api/ai/analyze-document', FREE_TIER_MODEL, userKey);
      res.json({
        ...cached,
        fileName: file.originalname,
        mimeType: standardMime,
        cached: true,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('inflight-doc', { userKey, cacheKey });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/ai/analyze-document',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({
        error: access.message,
        reason: access.reason,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    try {
      const result = await analyzeDocumentFile({
        fileBuffer: file.buffer,
        mimeType: standardMime,
        fileName: file.originalname,
        taskType,
        question,
      });
      const payload = {
        analysis: result.analysis,
        structuredPoints: result.structuredPoints,
      };
      costControl.setCached(cacheKey, payload);
      costControl.releaseExecution(
        reqHash,
        '/api/ai/analyze-document',
        FREE_TIER_MODEL,
        userKey,
        true,
        result.inputTokens,
        result.outputTokens
      );
      res.json({
        ...payload,
        fileName: file.originalname,
        mimeType: standardMime,
        cached: false,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal menganalisis dokumen.');
      costControl.releaseExecution(reqHash, '/api/ai/analyze-document', FREE_TIER_MODEL, userKey, false, 0, 0, true);
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // 5. Deep Research Agent (Paid-Key Feature — Disabled by Default Until Admin Confirms Warning)
  app.post('/api/ai/deep-research', async (req, res) => {
    const userKey = getUserKey(req);
    const config = costControl.getConfig();
    if (!config.deepResearchEnabled) {
      res.status(403).json({
        code: 'PAID_FEATURE_DISABLED',
        error:
          'Riset Mendalam (deep-research-preview-04-2026) dinonaktifkan secara default karena memerlukan paket API berbayar. Administrator harus menyetujui peringatan penagihan di Panel Admin terlebih dahulu.',
      });
      return;
    }

    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    if (topic.length < 5 || topic.length > 600) {
      res.status(400).json({ error: 'Topik riset mendalam harus antara 5 hingga 600 karakter.' });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('deep-research', { userKey, topic: topic.toLowerCase() });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/ai/deep-research',
      DEEP_RESEARCH_AGENT
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({ error: access.message });
      return;
    }

    try {
      const started = await startDeepResearch(topic);
      costControl.releaseExecution(
        reqHash,
        '/api/ai/deep-research',
        DEEP_RESEARCH_AGENT,
        userKey,
        true,
        CostControlManager.estimateTokensFromText(topic),
        0
      );
      res.json({
        ...started,
        agent: DEEP_RESEARCH_AGENT,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal memulai riset mendalam.');
      costControl.releaseExecution(reqHash, '/api/ai/deep-research', DEEP_RESEARCH_AGENT, userKey, false, 0, 0, true);
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  app.get('/api/ai/deep-research/:id', async (req, res) => {
    const interactionId = req.params.id;
    if (!interactionId || interactionId.length > 200) {
      res.status(400).json({ error: 'ID interaksi tidak valid.' });
      return;
    }
    try {
      const status = await getDeepResearchStatus(interactionId);
      res.json(status);
    } catch (err) {
      const apiErr = err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal memeriksa status riset.');
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // 6. Administrator Auth & Usage Monitoring Panel (No Candidate Subscription Controls)
  app.get('/api/admin/auth/status', (req, res) => {
    const verified = verifyAdminToken(req.header('authorization'));
    res.json({
      configured: isAdminConfigured(),
      envPasscodeSet: isEnvPasscodeConfigured(),
      authenticated: verified.valid,
      subject: verified.subject ?? null,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const { passcode } = req.body ?? {};
    const result = claimFirstRunAdminPasscode(String(passcode || ''));
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const session = mintAdminToken('admin-passcode');
    res.json({ ok: true, ...session });
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    const { passcode, firebaseIdToken } = req.body ?? {};

    if (typeof firebaseIdToken === 'string' && firebaseIdToken.trim().length > 20) {
      const fb = await verifyFirebaseAdminIdToken(firebaseIdToken.trim());
      if (!fb.valid || !fb.email) {
        res.status(403).json({ error: fb.error || 'Akses admin Google ditolak.' });
        return;
      }
      const session = mintAdminToken(fb.email);
      res.json({ ok: true, ...session, subject: fb.email });
      return;
    }

    if (verifyAdminPasscode(String(passcode || ''))) {
      const session = mintAdminToken('admin-passcode');
      res.json({ ok: true, ...session, subject: 'Administrator' });
      return;
    }

    res.status(401).json({ error: 'Passcode administrator tidak sesuai.' });
  });

  app.get('/api/admin/usage', requireAdmin, (_req, res) => {
    res.json(costControl.getAdminSnapshot());
  });

  app.patch('/api/admin/config', requireAdmin, (req, res) => {
    const {
      perUserDailyLimit,
      dailyGlobalLimit,
      rateLimitPerMinute,
      budgetAlertThresholdPct,
      deepResearchEnabled,
      confirmedBillingWarning,
    } = req.body ?? {};

    if (deepResearchEnabled === true && confirmedBillingWarning !== true) {
      res.status(400).json({
        error:
          'Konfirmasi Peringatan Penagihan Administrator diperlukan sebelum mengaktifkan fitur agen berbayar.',
      });
      return;
    }

    const updated = costControl.updateConfig({
      perUserDailyLimit,
      dailyGlobalLimit,
      rateLimitPerMinute,
      budgetAlertThresholdPct,
      deepResearchEnabled,
    });
    res.json({ ok: true, config: updated, snapshot: costControl.getAdminSnapshot() });
  });

  app.post('/api/admin/cache/clear', requireAdmin, (_req, res) => {
    const cleared = costControl.clearCache();
    res.json({ ok: true, cleared, snapshot: costControl.getAdminSnapshot() });
  });

  // 7. Public Internet Question Research Engine & Question Update Center
  app.get('/api/research/published', (_req, res) => {
    res.json({
      items: researchStore.getPublishedItems(),
      honestyStatement: HONEST_SCOPE_STATEMENT,
    });
  });

  app.get('/api/admin/research/overview', requireAdmin, (_req, res) => {
    res.json({
      sources: researchStore.getSources(),
      items: researchStore.getItems(),
      schedule: researchStore.getScheduleStatus(),
      runLogs: researchStore.getRunLogs(),
      honestyStatement: HONEST_SCOPE_STATEMENT,
    });
  });

  app.post('/api/admin/research/search', requireAdmin, async (req, res) => {
    const { query, channel, focusDomains, forceRefresh } = req.body ?? {};
    const validChannels: UpdateChannel[] = ['regulation_updates', 'historical_published', 'ai_generated'];
    if (!validChannels.includes(channel)) {
      res.status(400).json({ error: 'Saluran pembaruan tidak valid.' });
      return;
    }
    if (typeof query !== 'string' || query.trim().length < 3 || query.trim().length > 160) {
      res.status(400).json({ error: 'Kueri penelusuran harus antara 3 hingga 160 karakter.' });
      return;
    }

    const normalizedQuery = query.trim();
    const cacheKey = `${channel}:${normalizedQuery.toLowerCase()}`;
    if (!forceRefresh && researchStore.hasQueryCache(cacheKey)) {
      costControl.recordCacheHit('/api/admin/research/search', FREE_TIER_MODEL, 'admin-research');
      res.json({
        ok: true,
        cached: true,
        message: 'Kueri identik baru saja ditelusuri (menggunakan cache sumber untuk menghemat kuota).',
        sources: researchStore.getSources(),
        items: researchStore.getItems(),
        schedule: researchStore.getScheduleStatus(),
        runLogs: researchStore.getRunLogs(),
        honestyStatement: HONEST_SCOPE_STATEMENT,
      });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('admin-research-search', { cacheKey });
    const access = costControl.checkAndReserveExecution(
      'admin-research',
      reqHash,
      '/api/admin/research/search',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({ error: access.message });
      return;
    }

    try {
      const safeDomains = Array.isArray(focusDomains)
        ? focusDomains.filter((d): d is string => typeof d === 'string' && d.trim().length > 0).slice(0, 8)
        : undefined;

      const grounded = await searchPublicCpnsSources({
        query: normalizedQuery,
        channel,
        focusDomains: safeDomains,
      });

      const ingested = researchStore.ingestCandidateItems(grounded.items);
      researchStore.recordQueryCache(
        cacheKey,
        ingested.added.map((i) => i.id)
      );

      const runLog = researchStore.appendRunLog({
        timestamp: new Date().toISOString(),
        trigger: 'manual_search',
        queryOrUrl: `[${channel}] ${normalizedQuery}`,
        addedCount: ingested.added.length,
        duplicateSkippedCount: ingested.duplicateSkippedCount,
        blockedConfidentialCount: ingested.blockedConfidentialCount,
        inaccessibleSources: grounded.inaccessibleSources,
      });

      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/search',
        FREE_TIER_MODEL,
        'admin-research',
        true,
        grounded.inputTokens,
        grounded.outputTokens
      );

      res.json({
        ok: true,
        cached: false,
        groundingCitations: grounded.groundingCitations,
        searchQueries: grounded.searchQueries,
        runLog,
        sources: researchStore.getSources(),
        items: researchStore.getItems(),
        schedule: researchStore.getScheduleStatus(),
        runLogs: researchStore.getRunLogs(),
        honestyStatement: HONEST_SCOPE_STATEMENT,
      });
    } catch (err) {
      const apiErr =
        err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal melakukan penelusuran publik.');
      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/search',
        FREE_TIER_MODEL,
        'admin-research',
        false,
        0,
        0,
        true
      );
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  app.post('/api/admin/research/sources', requireAdmin, (req, res) => {
    const { title, url } = req.body ?? {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400).json({ error: 'URL sumber publik wajib diisi.' });
      return;
    }
    const result = researchStore.addSource({
      title: typeof title === 'string' && title.trim() ? title.trim() : url.trim(),
      url: url.trim(),
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({
      ok: true,
      source: result.source,
      sources: researchStore.getSources(),
    });
  });

  app.patch('/api/admin/research/sources/:id', requireAdmin, (req, res) => {
    const { approvalStatus } = req.body ?? {};
    if (approvalStatus !== 'approved' && approvalStatus !== 'rejected') {
      res.status(400).json({ error: 'Status persetujuan sumber harus berupa approved atau rejected.' });
      return;
    }
    const updated = researchStore.updateSourceApproval(req.params.id, approvalStatus);
    if (!updated) {
      res.status(404).json({ error: 'Sumber tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, source: updated, sources: researchStore.getSources() });
  });

  app.post('/api/admin/research/sources/:id/refresh', requireAdmin, async (req, res) => {
    const source = researchStore.getSources().find((s) => s.id === req.params.id);
    if (!source) {
      res.status(404).json({ error: 'Sumber tidak ditemukan.' });
      return;
    }
    if (source.approvalStatus === 'rejected') {
      res.status(400).json({ error: 'Sumber yang ditolak tidak dapat disegarkan.' });
      return;
    }

    const reqHash = CostControlManager.buildCacheKey('refresh-source', { id: source.id, url: source.url });
    const access = costControl.checkAndReserveExecution(
      'admin-research',
      reqHash,
      '/api/admin/research/sources/refresh',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({ error: access.message });
      return;
    }

    try {
      const checked = await refreshMonitoredSourceWithUrlContext(source);
      const updatedSource = researchStore.updateSourceAccessState(
        source.id,
        checked.accessible ? 'accessible' : 'inaccessible',
        checked.accessNote
      );
      const ingested = researchStore.ingestCandidateItems(checked.items);
      const runLog = researchStore.appendRunLog({
        timestamp: new Date().toISOString(),
        trigger: 'source_refresh',
        queryOrUrl: source.url,
        addedCount: ingested.added.length,
        duplicateSkippedCount: ingested.duplicateSkippedCount,
        blockedConfidentialCount: ingested.blockedConfidentialCount,
        inaccessibleSources: checked.accessible ? [] : [{ url: source.url, reason: checked.accessNote }],
      });

      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/sources/refresh',
        FREE_TIER_MODEL,
        'admin-research',
        true,
        checked.inputTokens,
        checked.outputTokens
      );

      res.json({
        ok: true,
        source: updatedSource,
        runLog,
        sources: researchStore.getSources(),
        items: researchStore.getItems(),
        runLogs: researchStore.getRunLogs(),
        honestyStatement: HONEST_SCOPE_STATEMENT,
      });
    } catch (err) {
      const apiErr =
        err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal menyegarkan sumber.');
      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/sources/refresh',
        FREE_TIER_MODEL,
        'admin-research',
        false,
        0,
        0,
        true
      );
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  async function executeWeeklyMonitorWithinQuota(force: boolean): Promise<{
    skipped: boolean;
    reason?: string;
    runLog?: ReturnType<ResearchEngineStore['appendRunLog']>;
  }> {
    if (!force && !researchStore.isWeeklyCheckDue()) {
      return { skipped: true, reason: 'Pemantauan mingguan belum jatuh tempo (jadwal 7 hari).' };
    }
    if (costControl.getBudgetAlertStatus() === 'critical') {
      return {
        skipped: true,
        reason: 'Pemantauan mingguan ditunda karena pemakaian kuota harian global sudah mencapai batas kritis.',
      };
    }

    const targets = researchStore
      .getSources()
      .filter((s) => s.approvalStatus === 'approved' && s.priorityRank <= 5)
      .slice(0, 3);

    let totalAdded = 0;
    let totalDupes = 0;
    let totalBlocked = 0;
    const inaccessibleSources: Array<{ url: string; reason: string }> = [];

    for (const src of targets) {
      const reqHash = CostControlManager.buildCacheKey('weekly-src', { id: src.id, day: new Date().toISOString().slice(0, 10) });
      const access = costControl.checkAndReserveExecution(
        'admin-weekly-scheduler',
        reqHash,
        '/api/admin/research/weekly-check',
        FREE_TIER_MODEL
      );
      if (!access.allowed) {
        inaccessibleSources.push({ url: src.url, reason: `Dilewati demi menjaga kuota API (${access.message}).` });
        break;
      }

      try {
        const checked = await refreshMonitoredSourceWithUrlContext(src);
        researchStore.updateSourceAccessState(
          src.id,
          checked.accessible ? 'accessible' : 'inaccessible',
          checked.accessNote
        );
        if (!checked.accessible) {
          inaccessibleSources.push({ url: src.url, reason: checked.accessNote });
        }
        const ingested = researchStore.ingestCandidateItems(checked.items);
        totalAdded += ingested.added.length;
        totalDupes += ingested.duplicateSkippedCount;
        totalBlocked += ingested.blockedConfidentialCount;

        costControl.releaseExecution(
          reqHash,
          '/api/admin/research/weekly-check',
          FREE_TIER_MODEL,
          'admin-weekly-scheduler',
          true,
          checked.inputTokens,
          checked.outputTokens
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengakses sumber';
        researchStore.updateSourceAccessState(src.id, 'inaccessible', msg);
        inaccessibleSources.push({ url: src.url, reason: msg });
        costControl.releaseExecution(
          reqHash,
          '/api/admin/research/weekly-check',
          FREE_TIER_MODEL,
          'admin-weekly-scheduler',
          false,
          0,
          0,
          true
        );
      }
    }

    researchStore.markWeeklyRunCompleted();
    const runLog = researchStore.appendRunLog({
      timestamp: new Date().toISOString(),
      trigger: 'weekly_schedule',
      queryOrUrl: `Pemantauan mingguan (${targets.length} sumber resmi teratas)`,
      addedCount: totalAdded,
      duplicateSkippedCount: totalDupes,
      blockedConfidentialCount: totalBlocked,
      inaccessibleSources,
    });

    return { skipped: false, runLog };
  }

  app.post('/api/admin/research/weekly-check', requireAdmin, async (req, res) => {
    const force = Boolean(req.body?.force);
    const result = await executeWeeklyMonitorWithinQuota(force);
    res.json({
      ok: true,
      ...result,
      schedule: researchStore.getScheduleStatus(),
      sources: researchStore.getSources(),
      items: researchStore.getItems(),
      runLogs: researchStore.getRunLogs(),
      honestyStatement: HONEST_SCOPE_STATEMENT,
    });
  });

  app.post('/api/admin/research/upload-document', requireAdmin, upload.single('file'), async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Unggah berkas PDF, Word (.docx), Excel (.xlsx), atau PowerPoint (.pptx).' });
      return;
    }
    const ext = path.extname(file.originalname).toLowerCase();
    const standardMime = ALLOWED_DOCUMENT_MIME_TYPES.get(ext);
    if (!standardMime) {
      res.status(400).json({ error: 'Format berkas tidak didukung. Gunakan .pdf, .docx, .xlsx, atau .pptx.' });
      return;
    }

    const channel: UpdateChannel = ['regulation_updates', 'historical_published', 'ai_generated'].includes(
      req.body?.channel
    )
      ? (req.body.channel as UpdateChannel)
      : 'historical_published';

    const sourceUrlRaw = typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl.trim() : '';
    if (sourceUrlRaw) {
      const check = validatePublicSourceUrl(sourceUrlRaw);
      if (!check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }
    }

    const reqHash = CostControlManager.buildCacheKey('admin-upload-doc', {
      name: file.originalname,
      size: file.size,
      channel,
    });
    const access = costControl.checkAndReserveExecution(
      'admin-research',
      reqHash,
      '/api/admin/research/upload-document',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({ error: access.message });
      return;
    }

    try {
      const extracted = await extractUpdatesFromUploadedDocument({
        fileBuffer: file.buffer,
        mimeType: standardMime,
        fileName: file.originalname,
        channel,
        sourceUrl: sourceUrlRaw || undefined,
      });

      const ingested = researchStore.ingestCandidateItems(extracted.items);
      const runLog = researchStore.appendRunLog({
        timestamp: new Date().toISOString(),
        trigger: 'document_upload',
        queryOrUrl: `Dokumen: ${file.originalname}`,
        addedCount: ingested.added.length,
        duplicateSkippedCount: ingested.duplicateSkippedCount,
        blockedConfidentialCount: ingested.blockedConfidentialCount,
        inaccessibleSources: [],
      });

      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/upload-document',
        FREE_TIER_MODEL,
        'admin-research',
        true,
        extracted.inputTokens,
        extracted.outputTokens
      );

      res.json({
        ok: true,
        runLog,
        items: researchStore.getItems(),
        runLogs: researchStore.getRunLogs(),
      });
    } catch (err) {
      const apiErr =
        err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal mengekstrak pembaruan dari dokumen.');
      costControl.releaseExecution(
        reqHash,
        '/api/admin/research/upload-document',
        FREE_TIER_MODEL,
        'admin-research',
        false,
        0,
        0,
        true
      );
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  app.post('/api/admin/research/import-bank', requireAdmin, (req, res) => {
    const { channel, items } = req.body ?? {};
    const validChannels: UpdateChannel[] = ['regulation_updates', 'historical_published', 'ai_generated'];
    const targetChannel: UpdateChannel = validChannels.includes(channel) ? channel : 'historical_published';

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      res.status(400).json({ error: 'Data impor bank soal harus berupa array JSON berisi 1 hingga 50 item.' });
      return;
    }

    const validCandidates: Parameters<ResearchEngineStore['ingestCandidateItems']>[0] = [];
    let rejectedInvalidUrlCount = 0;

    for (const raw of items) {
      if (!raw || typeof raw !== 'object') continue;
      const obj = raw as Record<string, unknown>;
      const sourceUrl = typeof obj.sourceUrl === 'string' ? obj.sourceUrl.trim() : '';
      const urlCheck = validatePublicSourceUrl(sourceUrl);
      if (!urlCheck.valid || !urlCheck.normalizedUrl) {
        rejectedInvalidUrlCount += 1;
        continue;
      }

      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const summary = typeof obj.summary === 'string' ? obj.summary.trim() : '';
      if (!title || !summary) continue;

      const rawCat = typeof obj.category === 'string' ? obj.category.toUpperCase() : 'TWK';
      const category = (['TWK', 'TIU', 'TKP', 'REGULASI'].includes(rawCat) ? rawCat : 'TWK') as
        | 'TWK'
        | 'TIU'
        | 'TKP'
        | 'REGULASI';

      const optsObj = obj.options && typeof obj.options === 'object' ? (obj.options as Record<string, unknown>) : null;
      const hasOptions =
        optsObj &&
        typeof optsObj.A === 'string' &&
        typeof optsObj.B === 'string' &&
        typeof optsObj.C === 'string' &&
        typeof optsObj.D === 'string' &&
        typeof optsObj.E === 'string';

      const rawCorrect = typeof obj.correctOption === 'string' ? obj.correctOption.trim().toUpperCase().slice(0, 1) : '';
      const correctOption = ['A', 'B', 'C', 'D', 'E'].includes(rawCorrect)
        ? (rawCorrect as 'A' | 'B' | 'C' | 'D' | 'E')
        : undefined;

      validCandidates.push({
        channel: validChannels.includes(obj.channel as UpdateChannel)
          ? (obj.channel as UpdateChannel)
          : targetChannel,
        category,
        topic: typeof obj.topic === 'string' && obj.topic.trim() ? obj.topic.trim() : 'Bank Soal Terimpor',
        title,
        summary,
        question: typeof obj.question === 'string' && obj.question.trim() ? obj.question.trim() : undefined,
        options: hasOptions
          ? {
              A: String(optsObj!.A),
              B: String(optsObj!.B),
              C: String(optsObj!.C),
              D: String(optsObj!.D),
              E: String(optsObj!.E),
            }
          : undefined,
        correctOption,
        explanation: typeof obj.explanation === 'string' ? obj.explanation : undefined,
        sourceTitle:
          typeof obj.sourceTitle === 'string' && obj.sourceTitle.trim()
            ? obj.sourceTitle.trim()
            : urlCheck.normalizedUrl,
        sourceUrl: urlCheck.normalizedUrl,
        publicationDate:
          typeof obj.publicationDate === 'string' && obj.publicationDate.trim() ? obj.publicationDate.trim() : null,
        examinationYear: typeof obj.examinationYear === 'number' ? obj.examinationYear : null,
        originalPublicationEvidence:
          typeof obj.originalPublicationEvidence === 'string' && obj.originalPublicationEvidence.trim()
            ? obj.originalPublicationEvidence.trim()
            : 'Diimpor oleh administrator dengan metadata verifikasi sumber.',
        requestedCopyrightStatus:
          typeof obj.copyrightStatus === 'string'
            ? (obj.copyrightStatus as
                | 'public_government'
                | 'open_educational'
                | 'summary_only'
                | 'restricted_confidential')
            : undefined,
      });
    }

    if (validCandidates.length === 0 && rejectedInvalidUrlCount > 0) {
      res.status(400).json({
        error: 'Semua item ditolak karena URL sumber tidak valid atau mengarah ke alamat lokal/privat.',
      });
      return;
    }

    const ingested = researchStore.ingestCandidateItems(validCandidates);
    const runLog = researchStore.appendRunLog({
      timestamp: new Date().toISOString(),
      trigger: 'bank_import',
      queryOrUrl: `Impor JSON (${validCandidates.length} valid, ${rejectedInvalidUrlCount} URL ditolak)`,
      addedCount: ingested.added.length,
      duplicateSkippedCount: ingested.duplicateSkippedCount,
      blockedConfidentialCount: ingested.blockedConfidentialCount,
      inaccessibleSources: [],
    });

    res.json({
      ok: true,
      rejectedInvalidUrlCount,
      runLog,
      items: researchStore.getItems(),
      runLogs: researchStore.getRunLogs(),
    });
  });

  app.patch('/api/admin/research/items/:id', requireAdmin, (req, res) => {
    const { decision } = req.body ?? {};
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Keputusan peninjauan harus berupa approved atau rejected.' });
      return;
    }
    const updated = researchStore.reviewItem(req.params.id, decision);
    if (!updated) {
      res.status(404).json({ error: 'Item tidak ditemukan atau ditolak oleh kebijakan kepatuhan.' });
      return;
    }
    res.json({ ok: true, item: updated, items: researchStore.getItems() });
  });

  app.post('/api/admin/research/publish', requireAdmin, (_req, res) => {
    const published = researchStore.publishApprovedItems();
    res.json({
      ok: true,
      ...published,
      items: researchStore.getItems(),
      publishedItems: researchStore.getPublishedItems(),
    });
  });

  // 8. YouTube-Based AI Learning & Step-by-Step Explanation Engine (100% Free for Candidates)
  app.get('/api/youtube/channels', (_req, res) => {
    res.json({
      channels: youtubeStore.getChannels(),
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      lessons: youtubeStore.getLessons(),
    });
  });

  app.get('/api/youtube/discover', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const channelFilter = typeof req.query.channelId === 'string' ? req.query.channelId.trim() : '';
    const categoryFilter =
      typeof req.query.category === 'string' && ['TWK', 'TIU', 'TKP'].includes(req.query.category.toUpperCase())
        ? (req.query.category.toUpperCase() as VideoSubtestCategory)
        : undefined;

    const result = await youtubeStore.discoverVideosFromRegisteredChannels(forceRefresh);
    const filteredVideos = result.videos.filter((v) => {
      if (channelFilter && v.channelId !== channelFilter) return false;
      if (categoryFilter && v.category !== categoryFilter) return false;
      return true;
    });

    res.json({
      channels: youtubeStore.getChannels(),
      videos: filteredVideos,
      totalDiscovered: result.videos.length,
      cached: result.cached,
      fetchedAt: result.fetchedAt,
      feedWarnings: result.feedWarnings,
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
    });
  });

  app.get('/api/youtube/lessons', (req, res) => {
    const categoryFilter =
      typeof req.query.category === 'string' && ['TWK', 'TIU', 'TKP'].includes(req.query.category.toUpperCase())
        ? (req.query.category.toUpperCase() as VideoSubtestCategory)
        : undefined;
    res.json({
      lessons: youtubeStore.getLessons(categoryFilter),
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
    });
  });

  app.post('/api/youtube/analyze', async (req, res) => {
    const userKey = getUserKey(req);
    const {
      videoUrl,
      videoTitle,
      channelName,
      channelId,
      channelUrl,
      publicationDate,
      preferredCategory,
      focusTopic,
      forceRefresh,
    } = req.body ?? {};

    const urlCheck = validatePublicYouTubeVideoUrl(String(videoUrl || ''));
    if (!urlCheck.valid || !urlCheck.videoId || !urlCheck.canonicalUrl) {
      res.status(400).json({ error: urlCheck.error || 'URL video YouTube tidak valid.' });
      return;
    }

    const safePreferredCat = ['TWK', 'TIU', 'TKP'].includes(String(preferredCategory || '').toUpperCase())
      ? (String(preferredCategory).toUpperCase() as VideoSubtestCategory)
      : undefined;
    const cleanFocusTopic = typeof focusTopic === 'string' ? focusTopic.trim().slice(0, 120) : '';

    // Serve existing lesson if already analyzed or cached without consuming Gemini quota
    if (!forceRefresh) {
      const existingLesson = youtubeStore.getLessonByVideoId(urlCheck.videoId);
      if (existingLesson && !cleanFocusTopic) {
        costControl.recordCacheHit('/api/youtube/analyze', FREE_TIER_MODEL, userKey);
        res.json({
          lesson: existingLesson,
          lessons: youtubeStore.getLessons(),
          cached: true,
          model: FREE_TIER_MODEL,
          quota: costControl.getUserQuotaStatus(userKey),
        });
        return;
      }
    }

    const cacheKey = CostControlManager.buildCacheKey('youtube-analyze', {
      videoId: urlCheck.videoId,
      preferredCategory: safePreferredCat || '',
      focusTopic: cleanFocusTopic.toLowerCase(),
    });

    if (!forceRefresh) {
      const cached = costControl.getCached<{ lesson: ReturnType<YouTubeLearningStore['upsertLesson']> }>(cacheKey);
      if (cached) {
        costControl.recordCacheHit('/api/youtube/analyze', FREE_TIER_MODEL, userKey);
        const stored = youtubeStore.upsertLesson(cached.lesson);
        res.json({
          lesson: stored,
          lessons: youtubeStore.getLessons(),
          cached: true,
          model: FREE_TIER_MODEL,
          quota: costControl.getUserQuotaStatus(userKey),
        });
        return;
      }
    }

    const reqHash = CostControlManager.buildCacheKey('inflight-youtube', { userKey, cacheKey });
    const access = costControl.checkAndReserveExecution(
      userKey,
      reqHash,
      '/api/youtube/analyze',
      FREE_TIER_MODEL
    );
    if (!access.allowed) {
      if (access.retryAfterSeconds) res.setHeader('Retry-After', String(access.retryAfterSeconds));
      res.status(access.reason === 'duplicate_in_flight' ? 409 : 429).json({
        error: access.message,
        reason: access.reason,
        quota: costControl.getUserQuotaStatus(userKey),
      });
      return;
    }

    try {
      const result = await analyzeYouTubeVideoAndCreateLesson({
        videoId: urlCheck.videoId,
        videoUrl: urlCheck.canonicalUrl,
        videoTitle: typeof videoTitle === 'string' ? videoTitle.trim().slice(0, 180) : undefined,
        channelName: typeof channelName === 'string' ? channelName.trim().slice(0, 100) : undefined,
        channelId: typeof channelId === 'string' ? channelId.trim().slice(0, 64) : undefined,
        channelUrl: typeof channelUrl === 'string' ? channelUrl.trim().slice(0, 200) : undefined,
        publicationDate: typeof publicationDate === 'string' ? publicationDate.trim().slice(0, 32) : undefined,
        preferredCategory: safePreferredCat,
        focusTopic: cleanFocusTopic || undefined,
      });

      const savedLesson = youtubeStore.upsertLesson(result.lesson);
      costControl.setCached(cacheKey, { lesson: savedLesson });
      costControl.releaseExecution(
        reqHash,
        '/api/youtube/analyze',
        FREE_TIER_MODEL,
        userKey,
        true,
        result.inputTokens,
        result.outputTokens
      );

      res.json({
        lesson: savedLesson,
        lessons: youtubeStore.getLessons(),
        cached: false,
        model: FREE_TIER_MODEL,
        quota: costControl.getUserQuotaStatus(userKey),
      });
    } catch (err) {
      const apiErr =
        err instanceof GeminiServiceError ? err : new GeminiServiceError('Gagal menganalisis video YouTube.');
      costControl.releaseExecution(
        reqHash,
        '/api/youtube/analyze',
        FREE_TIER_MODEL,
        userKey,
        false,
        0,
        0,
        true
      );
      res.status(apiErr.statusCode).json({ error: apiErr.message, code: apiErr.code });
    }
  });

  // Periodic weekly official-source check within quota limits (runs hourly timer)
  const weeklyTimer = setInterval(() => {
    if (
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
      researchStore.isWeeklyCheckDue() &&
      costControl.getBudgetAlertStatus() !== 'critical'
    ) {
      executeWeeklyMonitorWithinQuota(false).catch((err) => {
        console.error('Weekly research monitor error:', err);
      });
    }
  }, 60 * 60 * 1000);
  weeklyTimer.unref();

  // Multer file-size error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({
        error: err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran berkas melebihi batas maksimum 12 MB.' : err.message,
      });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CPNS Master AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
