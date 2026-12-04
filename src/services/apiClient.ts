import { CpnsQuestion, OptionKey, SubtestCategory } from '../utils/cpnsScoring';

export interface QuotaStatus {
  day: string;
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
  rateLimitPerMinute: number;
  freeModel: string;
  deepResearchEnabled: boolean;
  globalUtilizationPct: number;
}

export interface AdminUsageSnapshot {
  day: string;
  config: {
    perUserDailyLimit: number;
    dailyGlobalLimit: number;
    rateLimitPerMinute: number;
    cacheTtlMs: number;
    maxCacheEntries: number;
    budgetAlertThresholdPct: number;
    deepResearchEnabled: boolean;
  };
  metrics: {
    totalRequests: number;
    geminiApiCalls: number;
    cacheHits: number;
    duplicateBlocked: number;
    rateLimitedBlocked: number;
    quotaBlocked: number;
    estimatedInputTokens: number;
    estimatedOutputTokens: number;
    dailyGlobalUsed: number;
    dailyGlobalLimit: number;
    activeCachedEntries: number;
    activeUniqueUsersToday: number;
    cacheHitRatePct: number;
    globalUtilizationPct: number;
    budgetAlertStatus: 'normal' | 'warning' | 'critical';
  };
  recentLogs: Array<{
    id: string;
    timestamp: string;
    endpoint: string;
    model: string;
    userKey: string;
    cacheHit: boolean;
    status: string;
    estimatedInputTokens: number;
    estimatedOutputTokens: number;
  }>;
}

function getCandidateClientId(): string {
  const storageKey = 'cpns_master_candidate_id';
  try {
    let existing = window.localStorage.getItem(storageKey);
    if (!existing) {
      existing = `cand-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(storageKey, existing);
    }
    return existing;
  } catch {
    return 'cand-guest';
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!res.ok) {
    const err = new Error(data.error || `Permintaan gagal (${res.status}).`) as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function fetchQuotaStatus(candidateUid?: string): Promise<QuotaStatus> {
  const res = await fetch('/api/quota/status', {
    headers: {
      'x-candidate-id': candidateUid || getCandidateClientId(),
    },
  });
  return parseJsonOrThrow<QuotaStatus>(res);
}

export async function generateAiPracticeQuestions(params: {
  category: SubtestCategory;
  topic: string;
  difficulty: 'Dasar' | 'Standar BKN' | 'HOTS';
  count: number;
  candidateUid?: string;
}): Promise<{ questions: CpnsQuestion[]; cached: boolean; model: string; quota: QuotaStatus }> {
  const res = await fetch('/api/ai/generate-questions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: JSON.stringify({
      category: params.category,
      topic: params.topic,
      difficulty: params.difficulty,
      count: params.count,
    }),
  });
  const data = await parseJsonOrThrow<{
    questions: Array<{
      id: string;
      category: SubtestCategory;
      topic: string;
      difficulty: 'Dasar' | 'Standar BKN' | 'HOTS';
      question: string;
      options: Record<OptionKey, string>;
      correctOption: OptionKey;
      tkpScores?: Record<OptionKey, number>;
      explanation: string;
    }>;
    cached: boolean;
    model: string;
    quota: QuotaStatus;
  }>(res);
  return {
    ...data,
    questions: data.questions.map((q) => ({
      ...q,
      source: `Latihan AI (${data.model})`,
    })),
  };
}

export async function requestStepByStepExplanation(params: {
  questionId: string;
  category: string;
  question: string;
  options: Record<string, string>;
  correctOption: string;
  userOption?: string;
  candidateUid?: string;
}): Promise<{ explanation: string; cached: boolean; model: string; quota: QuotaStatus }> {
  const res = await fetch('/api/ai/explain', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow(res);
}

export async function sendTutorMessage(params: {
  message: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  focusCategory: 'TWK' | 'TIU' | 'TKP' | 'UMUM';
  candidateUid?: string;
}): Promise<{ reply: string; cached: boolean; model: string; quota: QuotaStatus }> {
  const res = await fetch('/api/ai/tutor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow(res);
}

export async function analyzeUploadedDocument(params: {
  file: File;
  taskType: 'summary' | 'extract' | 'qa';
  question?: string;
  candidateUid?: string;
}): Promise<{
  analysis: string;
  structuredPoints: Array<{ topic: string; category: string; keyFact: string }>;
  fileName: string;
  mimeType: string;
  cached: boolean;
  model: string;
  quota: QuotaStatus;
}> {
  const form = new FormData();
  form.append('file', params.file);
  form.append('taskType', params.taskType);
  if (params.question) form.append('question', params.question);

  const res = await fetch('/api/ai/analyze-document', {
    method: 'POST',
    headers: {
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: form,
  });
  return parseJsonOrThrow(res);
}

export async function startDeepResearchJob(params: {
  topic: string;
  candidateUid?: string;
}): Promise<{ interactionId: string; status: string; agent: string; quota: QuotaStatus }> {
  const res = await fetch('/api/ai/deep-research', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: JSON.stringify({ topic: params.topic }),
  });
  return parseJsonOrThrow(res);
}

export async function pollDeepResearchJob(interactionId: string): Promise<{
  interactionId: string;
  status: string;
  thoughts: string[];
  searchQueries: string[];
  reportText: string;
  error?: string;
}> {
  const res = await fetch(`/api/ai/deep-research/${encodeURIComponent(interactionId)}`);
  return parseJsonOrThrow(res);
}

export async function fetchAdminAuthStatus(token: string | null): Promise<{
  configured: boolean;
  envPasscodeSet: boolean;
  authenticated: boolean;
  subject: string | null;
}> {
  const res = await fetch('/api/admin/auth/status', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return parseJsonOrThrow(res);
}

export async function setupFirstRunAdmin(passcode: string): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/admin/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonOrThrow(res);
}

export async function loginAdmin(payload: {
  passcode?: string;
  firebaseIdToken?: string;
}): Promise<{ token: string; expiresAt: number; subject: string }> {
  const res = await fetch('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function fetchAdminUsage(token: string): Promise<AdminUsageSnapshot> {
  const res = await fetch('/api/admin/usage', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminConfig(
  token: string,
  patch: {
    perUserDailyLimit?: number;
    dailyGlobalLimit?: number;
    rateLimitPerMinute?: number;
    budgetAlertThresholdPct?: number;
    deepResearchEnabled?: boolean;
    confirmedBillingWarning?: boolean;
  }
): Promise<{ ok: boolean; snapshot: AdminUsageSnapshot }> {
  const res = await fetch('/api/admin/config', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow(res);
}

export async function clearAdminCache(token: string): Promise<{ cleared: number; snapshot: AdminUsageSnapshot }> {
  const res = await fetch('/api/admin/cache/clear', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export type UpdateChannel = 'regulation_updates' | 'historical_published' | 'ai_generated';

export type SourceClassification =
  | 'bkn_official'
  | 'jdih_panrb'
  | 'jdih_bkn'
  | 'sscasn'
  | 'cat_bkn'
  | 'ministry_official'
  | 'public_educational'
  | 'historical_public'
  | 'educational_research'
  | 'uploaded_document'
  | 'ai_synthesized';

export type VerificationStatus = 'pending_review' | 'approved' | 'rejected' | 'published';

export type CopyrightStatus =
  | 'public_government'
  | 'open_educational'
  | 'summary_only'
  | 'restricted_confidential';

export interface MonitoredSource {
  id: string;
  title: string;
  url: string;
  classification: SourceClassification;
  priorityRank: number;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  lastCheckedAt: string | null;
  lastAccessStatus: 'accessible' | 'inaccessible' | 'unchecked';
  lastAccessNote: string;
}

export interface ResearchItem {
  id: string;
  channel: UpdateChannel;
  category: 'TWK' | 'TIU' | 'TKP' | 'REGULASI';
  topic: string;
  title: string;
  summary: string;
  question?: string;
  options?: Record<OptionKey, string>;
  correctOption?: OptionKey;
  tkpScores?: Record<OptionKey, number>;
  explanation?: string;
  sourceTitle: string;
  sourceUrl: string;
  publicationDate: string | null;
  retrievalDate: string;
  examinationYear: number | null;
  originalPublicationEvidence: string;
  sourceClassification: SourceClassification;
  verificationStatus: VerificationStatus;
  copyrightStatus: CopyrightStatus;
  summaryOnly: boolean;
  authenticityLabel: string;
  contentHash: string;
}

export interface ResearchRunLog {
  id: string;
  timestamp: string;
  trigger: 'manual_search' | 'weekly_schedule' | 'source_refresh' | 'url_add' | 'document_upload' | 'bank_import';
  queryOrUrl: string;
  addedCount: number;
  duplicateSkippedCount: number;
  blockedConfidentialCount: number;
  inaccessibleSources: Array<{ url: string; reason: string }>;
  honestyStatement: string;
}

export interface ResearchScheduleStatus {
  intervalDays: number;
  lastScheduledRunAt: string | null;
  nextScheduledRunAt: string;
  dueNow: boolean;
  honestyStatement: string;
}

export interface ResearchOverviewResponse {
  sources: MonitoredSource[];
  items: ResearchItem[];
  schedule: ResearchScheduleStatus;
  runLogs: ResearchRunLog[];
  honestyStatement: string;
}

export async function fetchPublishedResearchUpdates(): Promise<{
  items: ResearchItem[];
  honestyStatement: string;
}> {
  const res = await fetch('/api/research/published');
  return parseJsonOrThrow(res);
}

export async function fetchAdminResearchOverview(token: string): Promise<ResearchOverviewResponse> {
  const res = await fetch('/api/admin/research/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function runAdminPublicSearch(
  token: string,
  payload: {
    query: string;
    channel: UpdateChannel;
    focusDomains?: string[];
    forceRefresh?: boolean;
  }
): Promise<
  ResearchOverviewResponse & {
    cached: boolean;
    message?: string;
    groundingCitations?: Array<{ title: string; uri: string }>;
    runLog?: ResearchRunLog;
  }
> {
  const res = await fetch('/api/admin/research/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function addAdminMonitoredSource(
  token: string,
  payload: { title: string; url: string }
): Promise<{ ok: boolean; source: MonitoredSource; sources: MonitoredSource[] }> {
  const res = await fetch('/api/admin/research/sources', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminSourceApproval(
  token: string,
  sourceId: string,
  approvalStatus: 'approved' | 'rejected'
): Promise<{ ok: boolean; source: MonitoredSource; sources: MonitoredSource[] }> {
  const res = await fetch(`/api/admin/research/sources/${encodeURIComponent(sourceId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ approvalStatus }),
  });
  return parseJsonOrThrow(res);
}

export async function refreshAdminMonitoredSource(
  token: string,
  sourceId: string
): Promise<{
  ok: boolean;
  source: MonitoredSource;
  runLog: ResearchRunLog;
  sources: MonitoredSource[];
  items: ResearchItem[];
  runLogs: ResearchRunLog[];
  honestyStatement: string;
}> {
  const res = await fetch(`/api/admin/research/sources/${encodeURIComponent(sourceId)}/refresh`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export async function triggerAdminWeeklyCheck(
  token: string,
  force = false
): Promise<{
  ok: boolean;
  skipped: boolean;
  reason?: string;
  runLog?: ResearchRunLog;
  schedule: ResearchScheduleStatus;
  sources: MonitoredSource[];
  items: ResearchItem[];
  runLogs: ResearchRunLog[];
  honestyStatement: string;
}> {
  const res = await fetch('/api/admin/research/weekly-check', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ force }),
  });
  return parseJsonOrThrow(res);
}

export async function uploadAdminResearchDocument(
  token: string,
  payload: { file: File; channel: UpdateChannel; sourceUrl?: string }
): Promise<{
  ok: boolean;
  runLog: ResearchRunLog;
  items: ResearchItem[];
  runLogs: ResearchRunLog[];
}> {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('channel', payload.channel);
  if (payload.sourceUrl) form.append('sourceUrl', payload.sourceUrl);

  const res = await fetch('/api/admin/research/upload-document', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return parseJsonOrThrow(res);
}

export async function importAdminQuestionBank(
  token: string,
  payload: { channel: UpdateChannel; items: unknown[] }
): Promise<{
  ok: boolean;
  rejectedInvalidUrlCount: number;
  runLog: ResearchRunLog;
  items: ResearchItem[];
  runLogs: ResearchRunLog[];
}> {
  const res = await fetch('/api/admin/research/import-bank', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function reviewAdminResearchItem(
  token: string,
  itemId: string,
  decision: 'approved' | 'rejected'
): Promise<{ ok: boolean; item: ResearchItem; items: ResearchItem[] }> {
  const res = await fetch(`/api/admin/research/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ decision }),
  });
  return parseJsonOrThrow(res);
}

export async function publishAdminApprovedUpdates(token: string): Promise<{
  ok: boolean;
  publishedCount: number;
  publishedIds: string[];
  items: ResearchItem[];
  publishedItems: ResearchItem[];
}> {
  const res = await fetch('/api/admin/research/publish', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(res);
}

export type VideoSubtestCategory = 'TWK' | 'TIU' | 'TKP';

export type VideoQuestionAuthenticity =
  | 'official_publication'
  | 'historical_publisher'
  | 'creator_discussed'
  | 'ai_original';

export interface RegisteredYouTubeChannel {
  id: string;
  name: string;
  handle: string;
  url: string;
  channelId: string;
  feedUrl: string;
  authorityStatus: 'supplementary_reference';
  authorityNote: string;
  focusAreas: VideoSubtestCategory[];
}

export interface DiscoveredYouTubeVideo {
  videoId: string;
  title: string;
  channelId: string;
  channelName: string;
  channelUrl: string;
  videoUrl: string;
  publishedAt: string;
  thumbnailUrl: string;
  descriptionSnippet: string;
  category: VideoSubtestCategory;
  matchedTopics: string[];
  priorityScore: number;
  accessStatus: 'public_feed';
}

export interface MathVerificationResult {
  expression: string;
  claimedResult: number;
  computedResult: number | null;
  verified: boolean;
  note: string;
}

export interface FiguralShapeStep {
  label: string;
  caption: string;
  shape: 'triangle' | 'square' | 'pentagon' | 'arrow';
  rotationDeg: number;
  filled: boolean;
  dotCorner: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';
}

export interface VideoFormulaPrinciple {
  name: string;
  expression: string;
  whyUsed: string;
}

export interface VideoWorkedExample {
  title: string;
  problemSummary: string;
  steps: string[];
  intermediateResults: string[];
  alternativeMethod: string;
  shortcutTechnique: string;
  finalAnswer: string;
  mathChecks?: MathVerificationResult[];
  figuralSteps?: FiguralShapeStep[];
}

export interface VideoPracticeQuestion {
  id: string;
  category: VideoSubtestCategory;
  topic: string;
  question: string;
  options: Record<OptionKey, string>;
  answerKey: OptionKey;
  tkpScores?: Record<OptionKey, number>;
  detailedExplanation: string;
  authenticityType: VideoQuestionAuthenticity;
  authenticityLabel: string;
  mathChecks?: MathVerificationResult[];
  figuralPromptSteps?: FiguralShapeStep[];
}

export interface VideoAdditionalExercise {
  prompt: string;
  targetSkill: string;
  hint: string;
  answerGuidance: string;
}

export interface TkpOptionAnalysis {
  option: OptionKey;
  score: number;
  summary: string;
  behavioralMeaning: string;
  consequence: string;
}

export interface VideoAnalysisAndLesson {
  id: string;
  category: VideoSubtestCategory;
  isSeededReference: boolean;
  analysis: {
    videoTitle: string;
    channelName: string;
    channelId: string;
    channelUrl: string;
    videoUrl: string;
    videoId: string;
    publicationDate: string;
    analysisDate: string;
    mainSubject: string;
    specificTopic: string;
    importantConcepts: string[];
    formulasOrPrinciples: string[];
    explanationMethods: string[];
    relevantTimestamps: Array<{ timestamp: string; topic: string; summary: string }>;
    exampleProblemTypes: string[];
    commonMistakes: string[];
    recommendedExercises: string[];
  };
  lesson: {
    learningObjectives: string[];
    introduction: string;
    detailedConceptExplanation: string;
    stepByStepSolving: string[];
    formulasAndPrinciples: VideoFormulaPrinciple[];
    shortcutsAndTechniques: string[];
    commonMistakes: string[];
    workedExamples: VideoWorkedExample[];
    originalPracticeQuestions: VideoPracticeQuestion[];
    additionalExercises: VideoAdditionalExercise[];
  };
  specializedTwk?: {
    constitutionalConcept: string;
    officialRegulationConnection: string;
    practicalExamples: string[];
    authoritativeReferences: Array<{ title: string; url: string }>;
  };
  specializedTiu?: {
    subType: 'numerical' | 'verbal' | 'figural';
    numericalVerificationSummary?: string;
    verbalLogicalStructure?: {
      majorPremise: string;
      minorPremise: string;
      validConclusion: string;
      eliminationRules: string[];
    };
    figuralTransformationGuide?: string[];
  };
  specializedTkp?: {
    workplaceScenario: string;
    behavioralCompetencies: string[];
    optionAnalyses: TkpOptionAnalysis[];
    professionalDecisionRationale: string;
    verifiedRubricNote: string;
  };
  sourceAttribution: {
    channelName: string;
    channelId: string;
    videoTitle: string;
    videoUrl: string;
    relevantTimestamps: string[];
    publicationDate: string;
    analysisDate: string;
    authorityDisclaimer: string;
    copyrightNotice: string;
    modelUsed: string;
    agenticVideoProcessingUsed: boolean;
    agenticExecutionNote?: string;
  };
}

export async function fetchYouTubeChannels(): Promise<{
  channels: RegisteredYouTubeChannel[];
  authorityDisclaimer: string;
  copyrightNotice: string;
  lessons: VideoAnalysisAndLesson[];
}> {
  const res = await fetch('/api/youtube/channels');
  return parseJsonOrThrow(res);
}

export async function discoverYouTubeVideos(params?: {
  refresh?: boolean;
  channelId?: string;
  category?: VideoSubtestCategory;
}): Promise<{
  channels: RegisteredYouTubeChannel[];
  videos: DiscoveredYouTubeVideo[];
  totalDiscovered: number;
  cached: boolean;
  fetchedAt: string;
  feedWarnings: string[];
  authorityDisclaimer: string;
}> {
  const qs = new URLSearchParams();
  if (params?.refresh) qs.set('refresh', '1');
  if (params?.channelId) qs.set('channelId', params.channelId);
  if (params?.category) qs.set('category', params.category);
  const query = qs.toString();
  const res = await fetch(`/api/youtube/discover${query ? `?${query}` : ''}`);
  return parseJsonOrThrow(res);
}

export async function fetchYouTubeLessons(category?: VideoSubtestCategory): Promise<{
  lessons: VideoAnalysisAndLesson[];
  authorityDisclaimer: string;
  copyrightNotice: string;
}> {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const res = await fetch(`/api/youtube/lessons${query}`);
  return parseJsonOrThrow(res);
}

export async function analyzeYouTubeVideo(params: {
  videoUrl: string;
  videoTitle?: string;
  channelName?: string;
  channelId?: string;
  channelUrl?: string;
  publicationDate?: string;
  preferredCategory?: VideoSubtestCategory;
  focusTopic?: string;
  forceRefresh?: boolean;
  candidateUid?: string;
}): Promise<{
  lesson: VideoAnalysisAndLesson;
  lessons: VideoAnalysisAndLesson[];
  cached: boolean;
  model: string;
  quota: QuotaStatus;
}> {
  const res = await fetch('/api/youtube/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-candidate-id': params.candidateUid || getCandidateClientId(),
    },
    body: JSON.stringify({
      videoUrl: params.videoUrl,
      videoTitle: params.videoTitle,
      channelName: params.channelName,
      channelId: params.channelId,
      channelUrl: params.channelUrl,
      publicationDate: params.publicationDate,
      preferredCategory: params.preferredCategory,
      focusTopic: params.focusTopic,
      forceRefresh: params.forceRefresh,
    }),
  });
  return parseJsonOrThrow(res);
}


