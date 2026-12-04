import crypto from 'node:crypto';
import net from 'node:net';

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
  options?: { A: string; B: string; C: string; D: string; E: string };
  correctOption?: 'A' | 'B' | 'C' | 'D' | 'E';
  tkpScores?: Record<'A' | 'B' | 'C' | 'D' | 'E', number>;
  explanation?: string;
  // Mandatory Source Verification Metadata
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

export const HONEST_SCOPE_STATEMENT =
  'Hasil riset hanya mencerminkan sumber publik terindeks yang dapat diakses dan diproses pada saat penelusuran, bukan seluruh internet.';

const PRIVATE_OR_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0', '169.254.169.254']);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;
  if (parts[0] === 10) return true;
  if (parts[0] === 127) return true;
  if (parts[0] === 0) return true;
  if (parts[0] === 169 && parts[1] === 254) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  return false;
}

export function validatePublicSourceUrl(rawUrl: string): { valid: boolean; normalizedUrl?: string; error?: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, error: 'URL sumber harus menggunakan protokol http:// atau https://.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, error: 'URL sumber tidak boleh mengandung kredensial.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      PRIVATE_OR_LOCAL_HOSTS.has(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return { valid: false, error: 'URL lokal atau jaringan internal tidak diizinkan.' };
    }
    if (net.isIPv4(host) && isPrivateIpv4(host)) {
      return { valid: false, error: 'Alamat IP privat tidak diizinkan.' };
    }
    if (net.isIPv6(host) && (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd'))) {
      return { valid: false, error: 'Alamat IPv6 lokal/privat tidak diizinkan.' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, error: 'Format URL sumber tidak valid.' };
  }
}

export function classifySourceUrl(url: string): { classification: SourceClassification; priorityRank: number } {
  const lower = url.toLowerCase();
  let host = '';
  try {
    host = new URL(lower).hostname;
  } catch {
    return { classification: 'educational_research', priorityRank: 9 };
  }

  if (host === 'jdih.menpan.go.id' || host.endsWith('.menpan.go.id') || host === 'menpan.go.id') {
    return { classification: 'jdih_panrb', priorityRank: 2 };
  }
  if (host === 'jdih.bkn.go.id') {
    return { classification: 'jdih_bkn', priorityRank: 3 };
  }
  if (host === 'sscasn.bkn.go.id') {
    return { classification: 'sscasn', priorityRank: 4 };
  }
  if (host === 'cat.bkn.go.id') {
    return { classification: 'cat_bkn', priorityRank: 5 };
  }
  if (host === 'bkn.go.id' || host.endsWith('.bkn.go.id')) {
    return { classification: 'bkn_official', priorityRank: 1 };
  }
  if (host.endsWith('.go.id')) {
    return { classification: 'ministry_official', priorityRank: 6 };
  }
  if (host.endsWith('.ac.id') || host.endsWith('.edu') || host.includes('kemdikbud')) {
    return { classification: 'public_educational', priorityRank: 7 };
  }
  if (lower.includes('arsip') || lower.includes('tryout') || lower.includes('bank-soal') || lower.includes('soal')) {
    return { classification: 'historical_public', priorityRank: 8 };
  }
  return { classification: 'educational_research', priorityRank: 9 };
}

export function isOfficialBknOrPanrbClassification(classification: SourceClassification): boolean {
  return (
    classification === 'bkn_official' ||
    classification === 'jdih_panrb' ||
    classification === 'jdih_bkn' ||
    classification === 'sscasn' ||
    classification === 'cat_bkn'
  );
}

const CONFIDENTIAL_KEYWORDS = [
  'bocoran soal',
  'soal bocor',
  'leaked exam',
  'confidential exam',
  'rahasia negara',
  'dokumen rahasia cpns',
  'naskah rahasia',
];

const COMMERCIAL_COPYRIGHT_KEYWORDS = [
  'all rights reserved',
  'hak cipta komersial',
  'dilarang memperbanyak tanpa izin',
  'berbayar eksklusif',
  'copyright protected commercial',
];

export function evaluateSourceCompliance(input: {
  text: string;
  sourceClassification: SourceClassification;
  requestedCopyrightStatus?: CopyrightStatus;
  originalPublicationEvidence: string;
  channel: UpdateChannel;
}): {
  rejectedConfidential: boolean;
  copyrightStatus: CopyrightStatus;
  summaryOnly: boolean;
  authenticityLabel: string;
  rejectionReason?: string;
} {
  const combined = `${input.text} ${input.originalPublicationEvidence}`.toLowerCase();

  if (CONFIDENTIAL_KEYWORDS.some((kw) => combined.includes(kw))) {
    return {
      rejectedConfidential: true,
      copyrightStatus: 'restricted_confidential',
      summaryOnly: true,
      authenticityLabel: 'Ditolak — Indikasi Materi Rahasia / Bocoran',
      rejectionReason: 'Materi terdeteksi mengandung indikasi bocoran atau dokumen rahasia sehingga ditolak otomatis.',
    };
  }

  let copyrightStatus: CopyrightStatus =
    input.requestedCopyrightStatus ??
    (isOfficialBknOrPanrbClassification(input.sourceClassification) || input.sourceClassification === 'ministry_official'
      ? 'public_government'
      : input.sourceClassification === 'public_educational'
        ? 'open_educational'
        : 'summary_only');

  if (COMMERCIAL_COPYRIGHT_KEYWORDS.some((kw) => combined.includes(kw))) {
    copyrightStatus = 'summary_only';
  }

  const summaryOnly = copyrightStatus === 'summary_only' || copyrightStatus === 'restricted_confidential';

  // Never call an unofficially sourced question an original BKN examination question.
  let authenticityLabel = 'Publikasi Edukasi / Latihan (Bukan Soal Asli BKN)';
  if (input.channel === 'ai_generated') {
    authenticityLabel = 'Soal Latihan Sintesis AI (Bukan Soal Asli BKN)';
  } else if (
    isOfficialBknOrPanrbClassification(input.sourceClassification) &&
    input.originalPublicationEvidence.trim().length >= 8
  ) {
    authenticityLabel =
      input.channel === 'regulation_updates'
        ? 'Publikasi Resmi Pemerintah (Terverifikasi Domain .go.id)'
        : 'Publikasi Historis Resmi / Kisi-Kisi BKN';
  } else if (summaryOnly) {
    authenticityLabel = 'Ringkasan Metadata & Tautan Publik (Bukan Soal Asli BKN)';
  }

  return {
    rejectedConfidential: false,
    copyrightStatus,
    summaryOnly,
    authenticityLabel,
  };
}

export function buildContentHash(parts: {
  sourceUrl: string;
  topic: string;
  title: string;
  question?: string;
}): string {
  const normalized = [
    parts.sourceUrl.trim().toLowerCase(),
    parts.topic.trim().toLowerCase(),
    parts.title.trim().toLowerCase(),
    (parts.question ?? '').trim().toLowerCase().replace(/\s+/g, ' '),
  ].join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export const DEFAULT_MONITORED_SOURCES: MonitoredSource[] = [
  {
    id: 'src-bkn-main',
    title: 'Portal Resmi Badan Kepegawaian Negara (BKN)',
    url: 'https://www.bkn.go.id/',
    classification: 'bkn_official',
    priorityRank: 1,
    approvalStatus: 'approved',
    lastCheckedAt: null,
    lastAccessStatus: 'unchecked',
    lastAccessNote: 'Menunggu pengecekan terjadwal mingguan atau manual.',
  },
  {
    id: 'src-jdih-panrb',
    title: 'JDIH Kementerian PAN-RB',
    url: 'https://jdih.menpan.go.id/',
    classification: 'jdih_panrb',
    priorityRank: 2,
    approvalStatus: 'approved',
    lastCheckedAt: null,
    lastAccessStatus: 'unchecked',
    lastAccessNote: 'Menunggu pengecekan terjadwal mingguan atau manual.',
  },
  {
    id: 'src-jdih-bkn',
    title: 'JDIH Badan Kepegawaian Negara (BKN)',
    url: 'https://jdih.bkn.go.id/',
    classification: 'jdih_bkn',
    priorityRank: 3,
    approvalStatus: 'approved',
    lastCheckedAt: null,
    lastAccessStatus: 'unchecked',
    lastAccessNote: 'Menunggu pengecekan terjadwal mingguan atau manual.',
  },
  {
    id: 'src-sscasn',
    title: 'Portal Seleksi CASN Nasional (SSCASN)',
    url: 'https://sscasn.bkn.go.id/',
    classification: 'sscasn',
    priorityRank: 4,
    approvalStatus: 'approved',
    lastCheckedAt: null,
    lastAccessStatus: 'unchecked',
    lastAccessNote: 'Menunggu pengecekan terjadwal mingguan atau manual.',
  },
  {
    id: 'src-cat-bkn',
    title: 'Portal Resmi CAT BKN',
    url: 'https://cat.bkn.go.id/',
    classification: 'cat_bkn',
    priorityRank: 5,
    approvalStatus: 'approved',
    lastCheckedAt: null,
    lastAccessStatus: 'unchecked',
    lastAccessNote: 'Menunggu pengecekan terjadwal mingguan atau manual.',
  },
];

export const INITIAL_VERIFIED_UPDATES: ResearchItem[] = [
  {
    id: 'pub-reg-panrb-321-2024',
    channel: 'regulation_updates',
    category: 'REGULASI',
    topic: 'Nilai Ambang Batas SKD CPNS',
    title: 'KepmenPAN-RB tentang Nilai Ambang Batas SKD Pengadaan PNS',
    summary:
      'Menetapkan komposisi resmi 110 butir soal SKD dalam 100 menit: TWK 30 soal (ambang batas 65), TIU 35 soal (ambang batas 80), dan TKP 45 soal (ambang batas 166).',
    sourceTitle: 'JDIH Kementerian PAN-RB',
    sourceUrl: 'https://jdih.menpan.go.id/',
    publicationDate: '2024-08-19',
    retrievalDate: '2026-12-03',
    examinationYear: 2024,
    originalPublicationEvidence: 'Keputusan Menteri PAN-RB yang dipublikasikan secara terbuka melalui portal JDIH KemenPAN-RB.',
    sourceClassification: 'jdih_panrb',
    verificationStatus: 'published',
    copyrightStatus: 'public_government',
    summaryOnly: false,
    authenticityLabel: 'Publikasi Resmi Pemerintah (Terverifikasi Domain .go.id)',
    contentHash: buildContentHash({
      sourceUrl: 'https://jdih.menpan.go.id/',
      topic: 'Nilai Ambang Batas SKD CPNS',
      title: 'KepmenPAN-RB tentang Nilai Ambang Batas SKD Pengadaan PNS',
    }),
  },
  {
    id: 'pub-reg-bkn-cat-guide',
    channel: 'regulation_updates',
    category: 'REGULASI',
    topic: 'Tata Tertib & Sistem CAT BKN',
    title: 'Panduan Resmi Sistem Computer Assisted Test (CAT) BKN',
    summary:
      'Penjelasan resmi mekanisme ujian berbasis komputer BKN: pembobotan +5 untuk TWK/TIU benar (0 salah/kosong) dan skala 1–5 pada TKP tanpa pengurangan nilai.',
    sourceTitle: 'Portal Resmi CAT BKN',
    sourceUrl: 'https://cat.bkn.go.id/',
    publicationDate: '2024-09-01',
    retrievalDate: '2026-12-03',
    examinationYear: 2024,
    originalPublicationEvidence: 'Informasi publik resmi prosedur ujian CAT yang dirilis BKN untuk peserta seleksi CASN.',
    sourceClassification: 'cat_bkn',
    verificationStatus: 'published',
    copyrightStatus: 'public_government',
    summaryOnly: false,
    authenticityLabel: 'Publikasi Resmi Pemerintah (Terverifikasi Domain .go.id)',
    contentHash: buildContentHash({
      sourceUrl: 'https://cat.bkn.go.id/',
      topic: 'Tata Tertib & Sistem CAT BKN',
      title: 'Panduan Resmi Sistem Computer Assisted Test (CAT) BKN',
    }),
  },
];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export class ResearchEngineStore {
  private sources: MonitoredSource[] = DEFAULT_MONITORED_SOURCES.map((s) => ({ ...s }));
  private items: ResearchItem[] = INITIAL_VERIFIED_UPDATES.map((i) => ({ ...i }));
  private runLogs: ResearchRunLog[] = [];
  private searchCache = new Map<string, { timestamp: number; itemIds: string[] }>();
  private lastScheduledRunAt: number | null = null;
  private scheduleIntervalMs = SEVEN_DAYS_MS;

  public getScheduleStatus(nowMs = Date.now()) {
    const nextRun =
      this.lastScheduledRunAt === null ? nowMs : this.lastScheduledRunAt + this.scheduleIntervalMs;
    return {
      intervalDays: 7,
      lastScheduledRunAt: this.lastScheduledRunAt ? new Date(this.lastScheduledRunAt).toISOString() : null,
      nextScheduledRunAt: new Date(nextRun).toISOString(),
      dueNow: nowMs >= nextRun,
      honestyStatement: HONEST_SCOPE_STATEMENT,
    };
  }

  public isWeeklyCheckDue(nowMs = Date.now()): boolean {
    if (this.lastScheduledRunAt === null) return true;
    return nowMs - this.lastScheduledRunAt >= this.scheduleIntervalMs;
  }

  public markWeeklyRunCompleted(nowMs = Date.now()): void {
    this.lastScheduledRunAt = nowMs;
  }

  public getSources(): MonitoredSource[] {
    return [...this.sources].sort((a, b) => a.priorityRank - b.priorityRank);
  }

  public getItems(filters?: { channel?: UpdateChannel; status?: VerificationStatus }): ResearchItem[] {
    return this.items.filter((item) => {
      if (filters?.channel && item.channel !== filters.channel) return false;
      if (filters?.status && item.verificationStatus !== filters.status) return false;
      return true;
    });
  }

  public getPublishedItems(): ResearchItem[] {
    return this.items.filter((item) => item.verificationStatus === 'published');
  }

  public getRunLogs(): ResearchRunLog[] {
    return [...this.runLogs].slice(0, 25);
  }

  public hasQueryCache(queryKey: string, ttlMs = 12 * 60 * 60 * 1000, nowMs = Date.now()): boolean {
    const hit = this.searchCache.get(queryKey);
    if (!hit) return false;
    return nowMs - hit.timestamp < ttlMs;
  }

  public recordQueryCache(queryKey: string, itemIds: string[], nowMs = Date.now()): void {
    this.searchCache.set(queryKey, { timestamp: nowMs, itemIds });
  }

  public addSource(params: { title: string; url: string }): { ok: boolean; source?: MonitoredSource; error?: string } {
    const check = validatePublicSourceUrl(params.url);
    if (!check.valid || !check.normalizedUrl) {
      return { ok: false, error: check.error };
    }
    const duplicate = this.sources.find((s) => s.url.toLowerCase() === check.normalizedUrl!.toLowerCase());
    if (duplicate) {
      return { ok: false, error: 'URL sumber sudah terdaftar pada daftar pantauan.' };
    }
    const { classification, priorityRank } = classifySourceUrl(check.normalizedUrl);
    const created: MonitoredSource = {
      id: `src-${crypto.randomUUID().slice(0, 8)}`,
      title: params.title.trim().slice(0, 140) || check.normalizedUrl,
      url: check.normalizedUrl,
      classification,
      priorityRank,
      approvalStatus: 'pending',
      lastCheckedAt: null,
      lastAccessStatus: 'unchecked',
      lastAccessNote: 'Menunggu peninjauan atau penyegaran administrator.',
    };
    this.sources.push(created);
    return { ok: true, source: created };
  }

  public updateSourceApproval(sourceId: string, approvalStatus: 'approved' | 'rejected'): MonitoredSource | null {
    const target = this.sources.find((s) => s.id === sourceId);
    if (!target) return null;
    target.approvalStatus = approvalStatus;
    return { ...target };
  }

  public updateSourceAccessState(
    sourceId: string,
    accessStatus: 'accessible' | 'inaccessible',
    note: string,
    nowIso = new Date().toISOString()
  ): MonitoredSource | null {
    const target = this.sources.find((s) => s.id === sourceId);
    if (!target) return null;
    target.lastCheckedAt = nowIso;
    target.lastAccessStatus = accessStatus;
    target.lastAccessNote = note;
    return { ...target };
  }

  public ingestCandidateItems(
    rawItems: Array<{
      channel: UpdateChannel;
      category: 'TWK' | 'TIU' | 'TKP' | 'REGULASI';
      topic: string;
      title: string;
      summary: string;
      question?: string;
      options?: { A: string; B: string; C: string; D: string; E: string };
      correctOption?: 'A' | 'B' | 'C' | 'D' | 'E';
      tkpScores?: Record<'A' | 'B' | 'C' | 'D' | 'E', number>;
      explanation?: string;
      sourceTitle: string;
      sourceUrl: string;
      publicationDate: string | null;
      examinationYear: number | null;
      originalPublicationEvidence: string;
      sourceClassification?: SourceClassification;
      requestedCopyrightStatus?: CopyrightStatus;
    }>,
    nowIso = new Date().toISOString()
  ): {
    added: ResearchItem[];
    duplicateSkippedCount: number;
    blockedConfidentialCount: number;
  } {
    const added: ResearchItem[] = [];
    let duplicateSkippedCount = 0;
    let blockedConfidentialCount = 0;
    const retrievalDate = nowIso.slice(0, 10);

    for (const raw of rawItems) {
      const classification =
        raw.sourceClassification ??
        (raw.channel === 'ai_generated' ? 'ai_synthesized' : classifySourceUrl(raw.sourceUrl).classification);

      const compliance = evaluateSourceCompliance({
        text: `${raw.title} ${raw.summary} ${raw.question ?? ''}`,
        sourceClassification: classification,
        requestedCopyrightStatus: raw.requestedCopyrightStatus,
        originalPublicationEvidence: raw.originalPublicationEvidence,
        channel: raw.channel,
      });

      if (compliance.rejectedConfidential) {
        blockedConfidentialCount += 1;
        continue;
      }

      const contentHash = buildContentHash({
        sourceUrl: raw.sourceUrl,
        topic: raw.topic,
        title: raw.title,
        question: compliance.summaryOnly ? undefined : raw.question,
      });

      if (this.items.some((existing) => existing.contentHash === contentHash)) {
        duplicateSkippedCount += 1;
        continue;
      }

      const item: ResearchItem = {
        id: `res-${crypto.randomUUID().slice(0, 8)}`,
        channel: raw.channel,
        category: raw.category,
        topic: raw.topic,
        title: raw.title,
        summary: raw.summary,
        // Retain full question only when copying is permitted (non-summaryOnly)
        question: compliance.summaryOnly ? undefined : raw.question,
        options: compliance.summaryOnly ? undefined : raw.options,
        correctOption: compliance.summaryOnly ? undefined : raw.correctOption,
        tkpScores: compliance.summaryOnly ? undefined : raw.tkpScores,
        explanation: compliance.summaryOnly ? undefined : raw.explanation,
        sourceTitle: raw.sourceTitle,
        sourceUrl: raw.sourceUrl,
        publicationDate: raw.publicationDate,
        retrievalDate,
        examinationYear: raw.examinationYear,
        originalPublicationEvidence: raw.originalPublicationEvidence,
        sourceClassification: classification,
        verificationStatus: 'pending_review',
        copyrightStatus: compliance.copyrightStatus,
        summaryOnly: compliance.summaryOnly,
        authenticityLabel: compliance.authenticityLabel,
        contentHash,
      };

      this.items.unshift(item);
      added.push(item);
    }

    return { added, duplicateSkippedCount, blockedConfidentialCount };
  }

  public reviewItem(itemId: string, decision: 'approved' | 'rejected'): ResearchItem | null {
    const item = this.items.find((i) => i.id === itemId);
    if (!item) return null;
    if (decision === 'approved' && item.copyrightStatus === 'restricted_confidential') {
      return null;
    }
    item.verificationStatus = decision;
    return { ...item };
  }

  public publishApprovedItems(): { publishedCount: number; publishedIds: string[] } {
    const publishedIds: string[] = [];
    for (const item of this.items) {
      if (item.verificationStatus === 'approved') {
        item.verificationStatus = 'published';
        publishedIds.push(item.id);
      }
    }
    return { publishedCount: publishedIds.length, publishedIds };
  }

  public appendRunLog(log: Omit<ResearchRunLog, 'id' | 'honestyStatement'>): ResearchRunLog {
    const entry: ResearchRunLog = {
      ...log,
      id: `run-${crypto.randomUUID().slice(0, 8)}`,
      honestyStatement: HONEST_SCOPE_STATEMENT,
    };
    this.runLogs.unshift(entry);
    if (this.runLogs.length > 50) this.runLogs.length = 50;
    return entry;
  }
}
