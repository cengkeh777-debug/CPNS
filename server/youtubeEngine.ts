import crypto from 'node:crypto';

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

export const REGISTERED_YOUTUBE_CHANNELS: RegisteredYouTubeChannel[] = [
  {
    id: 'ch-privat-al-faiz',
    name: 'Privat Al Faiz',
    handle: '@PrivatAlFaiz',
    url: 'https://www.youtube.com/@PrivatAlFaiz',
    channelId: 'UCAe69wlClVVHexL0l0gdHKQ',
    feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCAe69wlClVVHexL0l0gdHKQ',
    authorityStatus: 'supplementary_reference',
    authorityNote:
      'Referensi belajar tambahan dari kreator edukasi. Bukan otoritas resmi BKN; regulasi resmi pemerintah tetap menjadi rujukan utama.',
    focusAreas: ['TIU', 'TWK', 'TKP'],
  },
  {
    id: 'ch-sang-tutor',
    name: 'Sang Tutor',
    handle: '@SangTutor',
    url: 'https://www.youtube.com/@SangTutor',
    channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
    feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCvTmhU44LWsrw_xOLscYUhg',
    authorityStatus: 'supplementary_reference',
    authorityNote:
      'Referensi belajar tambahan dari kreator edukasi. Bukan otoritas resmi BKN; regulasi resmi pemerintah tetap menjadi rujukan utama.',
    focusAreas: ['TWK', 'TIU', 'TKP'],
  },
];

export const YOUTUBE_AUTHORITY_DISCLAIMER =
  'Video dari channel Privat Al Faiz dan Sang Tutor digunakan sebagai referensi belajar tambahan berbasis konten publik. Kreator YouTube bukan otoritas resmi BKN; peraturan perundang-undangan dan publikasi resmi BKN/KemenPAN-RB tetap menjadi rujukan utama ketentuan ujian CPNS.';

export const YOUTUBE_COPYRIGHT_POLICY_NOTE =
  'Seluruh materi disusun ulang dalam bahasa Indonesia orisinal sebagai ringkasan edukatif dan latihan baru tanpa menyalin transkrip penuh atau koleksi soal komersial berhak cipta.';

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
  options: { A: string; B: string; C: string; D: string; E: string };
  answerKey: 'A' | 'B' | 'C' | 'D' | 'E';
  tkpScores?: Record<'A' | 'B' | 'C' | 'D' | 'E', number>;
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
  option: 'A' | 'B' | 'C' | 'D' | 'E';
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

const RESTRICTED_VIDEO_MARKERS = [
  'members-only',
  'member only',
  'khusus anggota',
  'private video',
  'video pribadi',
  'paid-only',
  'subscription only',
];

export function resolveQuestionAuthenticityLabel(type: VideoQuestionAuthenticity): string {
  switch (type) {
    case 'official_publication':
      return 'Terverifikasi Publikasi Resmi Pemerintah (BKN / KemenPAN-RB)';
    case 'historical_publisher':
      return 'Soal Historis Teratribusi Penerbit Publik (Bukan Soal Asli BKN)';
    case 'creator_discussed':
      return 'Soal Dibahas Kreator Edukasi (Bukan Soal Asli BKN)';
    case 'ai_original':
    default:
      return 'Soal Latihan Orisinal Gemini AI (Bukan Soal Asli BKN)';
  }
}

export function validatePublicYouTubeVideoUrl(rawUrl: string): {
  valid: boolean;
  videoId?: string;
  canonicalUrl?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL video YouTube wajib diisi.' };
  }
  const lower = trimmed.toLowerCase();
  if (RESTRICTED_VIDEO_MARKERS.some((m) => lower.includes(m))) {
    return {
      valid: false,
      error: 'Video khusus anggota, privat, atau berbayar tidak diizinkan diakses tanpa otorisasi resmi.',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, error: 'URL YouTube harus menggunakan protokol http:// atau https://.' };
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let videoId = '';

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      }
    } else if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\//, '').split('/')[0] ?? '';
    } else {
      return { valid: false, error: 'URL harus berasal dari domain youtube.com atau youtu.be.' };
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        valid: false,
        error: 'URL video YouTube tidak memuat ID video publik 11 karakter yang valid (contoh: https://www.youtube.com/watch?v=...).',
      };
    }

    return {
      valid: true,
      videoId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return { valid: false, error: 'Format URL video YouTube tidak valid.' };
  }
}

const TOPIC_RULES: Array<{
  category: VideoSubtestCategory;
  topicLabel: string;
  keywords: string[];
  weight: number;
}> = [
  // TWK
  { category: 'TWK', topicLabel: 'Pancasila & Pengamalannya', keywords: ['pancasila', 'butir sila', 'ideologi'], weight: 10 },
  { category: 'TWK', topicLabel: 'UUD 1945 & Konstitusi', keywords: ['uud 1945', 'konstitusi', 'pasal', 'amandemen', 'mk', 'dpr', 'mpr'], weight: 10 },
  { category: 'TWK', topicLabel: 'Empat Konsensus Kebangsaan', keywords: ['konsensus', 'bhinneka', 'nkri'], weight: 10 },
  { category: 'TWK', topicLabel: 'Nasionalisme & Bela Negara', keywords: ['nasionalisme', 'bela negara', 'cinta tanah air', 'patriotisme'], weight: 9 },
  { category: 'TWK', topicLabel: 'Integritas & Anti-Korupsi', keywords: ['integritas', 'anti korupsi', 'antikorupsi', 'kpk', 'twk'], weight: 8 },
  // TIU
  { category: 'TIU', topicLabel: 'Deret Angka & Pola Bilangan', keywords: ['deret', 'pola bilangan', 'barisan'], weight: 10 },
  { category: 'TIU', topicLabel: 'Aritmatika, Pecahan & Persentase', keywords: ['aritmatika', 'pecahan', 'persen', 'berhitung cepat', 'hitung cepat'], weight: 10 },
  { category: 'TIU', topicLabel: 'Rasio, Proporsi & Perbandingan Kuantitatif', keywords: ['rasio', 'proporsi', 'perbandingan', 'kuantitatif', 'senilai', 'berbalik nilai'], weight: 10 },
  { category: 'TIU', topicLabel: 'Penalaran Verbal, Analogi & Silogisme', keywords: ['verbal', 'analogi', 'silogisme', 'penarikan kesimpulan'], weight: 10 },
  { category: 'TIU', topicLabel: 'Penalaran Analitis', keywords: ['analitis', 'urutan posisi', 'jadwal'], weight: 9 },
  { category: 'TIU', topicLabel: 'Penalaran Figural & Pola Gambar', keywords: ['figural', 'rotasi', 'pencerminan', 'matriks', 'gambar'], weight: 10 },
  { category: 'TIU', topicLabel: 'Trik Cepat Matematika TIU', keywords: ['trik cepat', 'cara cepat', 'tiu'], weight: 7 },
  // TKP
  { category: 'TKP', topicLabel: 'Pelayanan Publik', keywords: ['pelayanan publik', 'kepuasan masyarakat', 'layanan warga'], weight: 10 },
  { category: 'TKP', topicLabel: 'Jejaring Kerja & Kerja Sama Tim', keywords: ['jejaring kerja', 'kerja sama', 'tim', 'kolaborasi'], weight: 10 },
  { category: 'TKP', topicLabel: 'Sosial Budaya & Keberagaman', keywords: ['sosial budaya', 'keberagaman', 'toleransi'], weight: 9 },
  { category: 'TKP', topicLabel: 'Profesionalisme & Integritas ASN', keywords: ['profesionalisme', 'kode etik', 'disiplin', 'tkp'], weight: 9 },
  { category: 'TKP', topicLabel: 'Adaptasi Teknologi Informasi (TIK)', keywords: ['teknologi informasi', 'tik', 'digital', 'spbe'], weight: 9 },
  { category: 'TKP', topicLabel: 'Anti-Radikalisme', keywords: ['anti radikalisme', 'antiradikalisme', 'radikalisme', 'hoaks'], weight: 10 },
];

export function classifyCpnsVideoTopic(title: string, description = ''): {
  category: VideoSubtestCategory;
  matchedTopics: string[];
  priorityScore: number;
} {
  const combined = `${title} ${description}`.toLowerCase();
  const scores: Record<VideoSubtestCategory, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const matchedTopics: string[] = [];

  for (const rule of TOPIC_RULES) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      scores[rule.category] += rule.weight;
      if (!matchedTopics.includes(rule.topicLabel)) {
        matchedTopics.push(rule.topicLabel);
      }
    }
  }

  let category: VideoSubtestCategory = 'TIU';
  let bestScore = scores.TIU;
  if (scores.TWK > bestScore) {
    category = 'TWK';
    bestScore = scores.TWK;
  }
  if (scores.TKP > bestScore) {
    category = 'TKP';
    bestScore = scores.TKP;
  }

  // Slight boost for explicit SKD / CPNS / Kedinasan focus
  const cpnsBonus = combined.includes('cpns') || combined.includes('skd') ? 5 : 0;
  return {
    category,
    matchedTopics: matchedTopics.length > 0 ? matchedTopics : [`Materi Umum ${category}`],
    priorityScore: bestScore + cpnsBonus,
  };
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractTagValue(block: string, tagName: string): string {
  const escaped = tagName.replace(':', '\\:');
  const re = new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

export function parseYouTubeAtomFeed(
  xml: string,
  channel: RegisteredYouTubeChannel
): DiscoveredYouTubeVideo[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  const results: DiscoveredYouTubeVideo[] = [];

  for (const entry of entries) {
    const videoId = extractTagValue(entry, 'yt:videoId');
    const title = extractTagValue(entry, 'title');
    const publishedAt = extractTagValue(entry, 'published');
    const description = extractTagValue(entry, 'media:description');
    if (!videoId || !title) continue;

    // Skip restricted/members-only titles if ever advertised in public feeds
    const lowerCombined = `${title} ${description}`.toLowerCase();
    if (RESTRICTED_VIDEO_MARKERS.some((marker) => lowerCombined.includes(marker))) {
      continue;
    }

    const thumbMatch = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/i);
    const thumbnailUrl = thumbMatch
      ? decodeXmlEntities(thumbMatch[1])
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const classified = classifyCpnsVideoTopic(title, description);

    results.push({
      videoId,
      title,
      channelId: channel.channelId,
      channelName: channel.name,
      channelUrl: channel.url,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      publishedAt: publishedAt ? publishedAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      thumbnailUrl,
      descriptionSnippet: description.replace(/\s+/g, ' ').slice(0, 220),
      category: classified.category,
      matchedTopics: classified.matchedTopics,
      priorityScore: classified.priorityScore,
      accessStatus: 'public_feed',
    });
  }

  return results.sort((a, b) => b.priorityScore - a.priorityScore || b.publishedAt.localeCompare(a.publishedAt));
}

/**
 * Safe recursive-descent arithmetic expression evaluator (no eval / Function).
 * Supports +, -, *, /, ^, %, parentheses, and decimal numbers.
 */
export function evaluateArithmeticExpression(rawExpression: string): {
  ok: boolean;
  value?: number;
  error?: string;
} {
  const cleaned = rawExpression
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .replace(/\s+/g, '');

  if (!cleaned || !/^[0-9+\-*/^().]+$/.test(cleaned)) {
    return { ok: false, error: 'Ekspresi matematika mengandung karakter yang tidak didukung.' };
  }

  let index = 0;

  function parseExpression(): number {
    let left = parseTerm();
    while (index < cleaned.length && (cleaned[index] === '+' || cleaned[index] === '-')) {
      const op = cleaned[index++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (index < cleaned.length && (cleaned[index] === '*' || cleaned[index] === '/')) {
      const op = cleaned[index++];
      const right = parsePower();
      if (op === '/') {
        if (Math.abs(right) < 1e-12) throw new Error('Pembagian dengan nol tidak terdefinisi.');
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseFactor();
    if (index < cleaned.length && cleaned[index] === '^') {
      index++;
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseFactor(): number {
    if (cleaned[index] === '+') {
      index++;
      return parseFactor();
    }
    if (cleaned[index] === '-') {
      index++;
      return -parseFactor();
    }
    if (cleaned[index] === '(') {
      index++;
      const val = parseExpression();
      if (cleaned[index] !== ')') throw new Error('Tanda kurung tidak seimbang.');
      index++;
      return val;
    }
    const start = index;
    let dotSeen = false;
    while (index < cleaned.length && (/[0-9]/.test(cleaned[index]) || cleaned[index] === '.')) {
      if (cleaned[index] === '.') {
        if (dotSeen) throw new Error('Format angka desimal tidak valid.');
        dotSeen = true;
      }
      index++;
    }
    if (start === index) throw new Error('Token angka tidak ditemukan.');
    const num = Number(cleaned.slice(start, index));
    if (!Number.isFinite(num)) throw new Error('Hasil bukan bilangan terhingga.');
    return num;
  }

  try {
    const value = parseExpression();
    if (index !== cleaned.length || !Number.isFinite(value)) {
      return { ok: false, error: 'Sintaks ekspresi matematika tidak lengkap.' };
    }
    const rounded = Math.round(value * 1_000_000) / 1_000_000;
    return { ok: true, value: rounded };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghitung ekspresi.' };
  }
}

export function verifyNumericCalculation(expression: string, claimedResult: number): MathVerificationResult {
  const evaluated = evaluateArithmeticExpression(expression);
  if (!evaluated.ok || evaluated.value === undefined) {
    return {
      expression,
      claimedResult,
      computedResult: null,
      verified: false,
      note: evaluated.error || 'Tidak dapat memverifikasi ekspresi secara programatik.',
    };
  }
  const diff = Math.abs(evaluated.value - claimedResult);
  const verified = diff <= 1e-4;
  return {
    expression,
    claimedResult,
    computedResult: evaluated.value,
    verified,
    note: verified
      ? `Terverifikasi programatik: ${expression} = ${evaluated.value}`
      : `Ketidaksesuaian ditemukan: hasil komputasi ${evaluated.value}, tertulis ${claimedResult}`,
  };
}

export function verifyLessonCalculations(lesson: VideoAnalysisAndLesson): VideoAnalysisAndLesson {
  for (const ex of lesson.lesson.workedExamples) {
    if (Array.isArray(ex.mathChecks) && ex.mathChecks.length > 0) {
      ex.mathChecks = ex.mathChecks.map((check) =>
        verifyNumericCalculation(check.expression, check.claimedResult)
      );
    }
  }
  for (const q of lesson.lesson.originalPracticeQuestions) {
    if (Array.isArray(q.mathChecks) && q.mathChecks.length > 0) {
      q.mathChecks = q.mathChecks.map((check) =>
        verifyNumericCalculation(check.expression, check.claimedResult)
      );
    }
  }
  return lesson;
}

export function validateVideoLessonStructure(lesson: VideoAnalysisAndLesson): {
  complete: boolean;
  missingFields: string[];
} {
  const missing: string[] = [];
  const a = lesson.analysis;
  const l = lesson.lesson;
  const s = lesson.sourceAttribution;

  if (!a.videoTitle || !a.channelName || !a.videoUrl || !a.publicationDate) missing.push('metadata_video');
  if (!a.mainSubject || !a.specificTopic) missing.push('subjek_topik');
  if (!a.importantConcepts?.length) missing.push('konsep_penting');
  if (!a.relevantTimestamps?.length) missing.push('timestamp_relevan');
  if (!l.learningObjectives?.length) missing.push('A_tujuan');
  if (!l.introduction) missing.push('B_pengantar');
  if (!l.detailedConceptExplanation) missing.push('C_konsep');
  if (!l.stepByStepSolving?.length) missing.push('D_langkah');
  if (!l.formulasAndPrinciples?.length) missing.push('E_rumus_prinsip');
  if (!l.shortcutsAndTechniques?.length) missing.push('F_trik_cepat');
  if (!l.commonMistakes?.length) missing.push('G_kesalahan_umum');
  if (!l.workedExamples?.length) missing.push('H_contoh_soal');
  if (!l.originalPracticeQuestions?.length) missing.push('I_J_K_soal_kunci_pembahasan');
  if (!l.additionalExercises?.length) missing.push('L_latihan_tambahan');
  if (!s.channelName || !s.videoTitle || !s.videoUrl || !s.publicationDate || !s.analysisDate) {
    missing.push('atribusi_sumber');
  }

  return { complete: missing.length === 0, missingFields: missing };
}

export const INITIAL_VIDEO_LESSONS: VideoAnalysisAndLesson[] = [
  {
    id: 'vlesson-tiu-perbandingan-sangtutor',
    category: 'TIU',
    isSeededReference: true,
    analysis: {
      videoTitle: 'PART 67 | SOAL TIU TERBARU | PERBANDINGAN 3 DATA KUANTITATIF | SKD CPNS & KEDINASAN 2026/2027',
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      channelUrl: 'https://www.youtube.com/@SangTutor',
      videoUrl: 'https://www.youtube.com/watch?v=L_Zw5hyjU8I',
      videoId: 'L_Zw5hyjU8I',
      publicationDate: '2026-11-30',
      analysisDate: '2026-12-03',
      mainSubject: 'Tes Intelegensia Umum (TIU) — Kemampuan Numerik',
      specificTopic: 'Rasio Gabungan Tiga Variabel, Persentase & Perbandingan Kuantitatif',
      importantConcepts: [
        'Menyamakan suku pengikat (variabel jembatan) saat menghubungkan dua rasio berbeda A:B dan B:C.',
        'Membedakan perbandingan senilai (A/B tetap) dan perbandingan berbalik nilai (A × B tetap).',
        'Konversi cepat bentuk persentase ke pecahan sederhana untuk perhitungan di bawah 45 detik.',
      ],
      formulasOrPrinciples: [
        'Jika A : B = p : q dan B : C = r : s, maka A : B : C = (p×r) : (q×r) : (q×s).',
        'Nilai bagian = (Rasio Ditanya / Jumlah atau Selisih Rasio Diketahui) × Nilai Diketahui.',
        'Perbandingan berbalik nilai: Pekerja₁ × Waktu₁ = Pekerja₂ × Waktu₂.',
      ],
      explanationMethods: [
        'Penjajaran rasio berbentuk huruf Z untuk menyamakan nilai tengah dalam satu baris.',
        'Uji silang hasil akhir menggunakan total riil agar terhindar dari salah baca selisih vs jumlah.',
      ],
      relevantTimestamps: [
        { timestamp: '00:45', topic: 'Konsep Variabel Jembatan pada 3 Data', summary: 'Strategi menyamakan suku rasio yang muncul dua kali.' },
        { timestamp: '04:10', topic: 'Studi Kasus Selisih & Jumlah Gabungan', summary: 'Penerapan rasio gabungan dengan batas selisih dua kuantitas.' },
        { timestamp: '08:25', topic: 'Perbandingan Kuantitatif P dan Q', summary: 'Menentukan hubungan P > Q, P < Q, atau informasi tidak cukup.' },
      ],
      exampleProblemTypes: [
        'Menentukan nilai salah satu dari tiga komponen apabila diketahui rasio A:B, B:C, dan jumlah total.',
        'Perbandingan kuantitatif P dan Q yang melibatkan persentase diskon atau kenaikan bertahap.',
      ],
      commonMistakes: [
        'Langsung menjumlahkan angka rasio A:B dan B:C tanpa menyamakan nilai B terlebih dahulu.',
        'Tertukar antara pembagi jumlah rasio (A+B+C) dengan pembagi selisih rasio (C-A).',
      ],
      recommendedExercises: [
        'Latihan menyamakan rasio 3 variabel dengan bilangan prima berbeda.',
        'Latihan perbandingan berbalik nilai pada kasus penyelesaian proyek tepat waktu.',
      ],
    },
    lesson: {
      learningObjectives: [
        'Menyatukan dua rasio terpisah menjadi satu perbandingan tiga variabel A : B : C secara tepat.',
        'Memecahkan soal cerita rasio, pecahan, dan perbandingan kuantitatif dengan verifikasi hitungan.',
        'Menghemat waktu pengerjaan CAT TIU dengan teknik penyederhanaan KPK dan pecahan istimewa.',
      ],
      introduction:
        'Materi ini menyusun ulang konsep perbandingan tiga kuantitas dan perbandingan kuantitatif yang sering keluar pada subtes Numerik TIU CPNS. Fokus utama adalah ketelitian membaca penyebut pembanding (jumlah, selisih, atau nilai individu) agar tidak terjebak angka pengecoh.',
      detailedConceptExplanation:
        'Apabila dua perbandingan memiliki satu unsur penghubung yang sama (misalnya B pada A:B dan B:C), maka unsur penghubung tersebut harus disamakan menggunakan Kelipatan Persekutuan Terkecil (KPK) sebelum operasi penjumlahan atau selisih dilakukan. Setelah rasio tunggal A : B : C terbentuk, setiap bagian memiliki satuan proporsional yang seragam.',
      stepByStepSolving: [
        'Identifikasi variabel penghubung yang muncul pada kedua rasio.',
        'Samakan nilai variabel penghubung memakai KPK atau perkalian silang berbentuk pola Z.',
        'Tentukan penyebut rasio berdasarkan informasi riil yang diketahui (jumlah total, selisih dua unsur, atau salah satu nilai).',
        'Hitung nilai target dan lakukan pengecekan balik terhadap total atau selisih soal.',
      ],
      formulasAndPrinciples: [
        {
          name: 'Penggabungan Rasio Tiga Variabel',
          expression: 'A : B = p : q dan B : C = r : s -> A : B : C = (p*r) : (q*r) : (q*s)',
          whyUsed: 'Menyamakan skala satuan B menjadi q*r sehingga nilai A, B, dan C dapat dibandingkan langsung.',
        },
        {
          name: 'Perbandingan Berbalik Nilai Beban Kerja',
          expression: 'Tenaga1 * Hari1 = Tenaga2 * Hari2',
          whyUsed: 'Total beban pekerjaan (orang-hari) konstan selama produktivitas tiap pekerja diasumsikan sama.',
        },
      ],
      shortcutsAndTechniques: [
        'Gunakan aturan pola Z: kalikan atas-bawah sebelah kiri, miring tengah, lalu atas-bawah sebelah kanan.',
        'Sederhanakan seluruh suku rasio jika memiliki faktor persekutuan yang sama sebelum mengalikan nilai besar.',
      ],
      commonMistakes: [
        'Mengalikan bagian A saja tanpa ikut mengalikan B ketika menyamakan B dengan rasio kedua.',
        'Menganggap kenaikan 20% diikuti penurunan 20% kembali ke nilai awal 100% (padahal menjadi 96%).',
      ],
      workedExamples: [
        {
          title: 'Contoh Terbimbing 1: Rasio Tiga Bagian Anggaran Unit',
          problemSummary:
            'Perbandingan anggaran unit P dan Q adalah 2 : 3, sedangkan Q dan R adalah 4 : 5. Jika total anggaran P + Q + R sebesar Rp70.000.000, berapakah selisih anggaran R dan P?',
          steps: [
            'Tuliskan dua rasio dengan variabel jembatan Q: P:Q = 2:3 dan Q:R = 4:5.',
            'Samakan nilai Q (KPK dari 3 dan 4 adalah 12): P = 2×4 = 8, Q = 3×4 = 12, R = 3×5 = 15.',
            'Hitung jumlah total suku rasio: 8 + 12 + 15 = 35 bagian.',
            'Hitung nilai satu bagian: 70.000.000 / 35 = 2.000.000.',
            'Hitung selisih R dan P: (15 - 8) × 2.000.000 = 7 × 2.000.000 = 14.000.000.',
          ],
          intermediateResults: [
            'Rasio terpadu P : Q : R = 8 : 12 : 15',
            'Total suku rasio = 35',
            'Nilai 1 bagian = Rp2.000.000',
          ],
          alternativeMethod:
            'Cari nilai masing-masing unit terlebih dahulu: P = (8/35)×70 jt = 16 jt, R = (15/35)×70 jt = 30 jt, lalu kurangkan 30 jt - 16 jt = 14 jt.',
          shortcutTechnique:
            'Langsung kalikan selisih rasio (15 - 8 = 7) terhadap total dibagi total rasio (70 / 35 = 2 jt) -> 14 jt.',
          finalAnswer: 'Rp14.000.000',
          mathChecks: [
            verifyNumericCalculation('(70 / (2*4 + 3*4 + 3*5)) * ((3*5) - (2*4))', 14),
            verifyNumericCalculation('(8/35)*70 + (12/35)*70 + (15/35)*70', 70),
          ],
        },
      ],
      originalPracticeQuestions: [
        {
          id: 'vprac-tiu-rasio-1',
          category: 'TIU',
          topic: 'Rasio Gabungan & Selisih',
          question:
            'Dalam sebuah pelatihan ASN, perbandingan peserta dari instansi X dan Y adalah 3 : 5, sedangkan perbandingan peserta dari instansi Y dan Z adalah 2 : 3. Jika selisih peserta Z dan X adalah 27 orang, berapakah jumlah seluruh peserta dari ketiga instansi?',
          options: {
            A: '84 orang',
            B: '93 orang',
            C: '96 orang',
            D: '105 orang',
            E: '112 orang',
          },
          answerKey: 'B',
          detailedExplanation:
            'Samakan Y pada X:Y = 3:5 dan Y:Z = 2:3 menjadi X:Y:Z = (3×2):(5×2):(5×3) = 6:10:15. Selisih rasio Z - X = 15 - 6 = 9 bagian = 27 orang, sehingga 1 bagian = 3 orang. Total rasio = 6 + 10 + 15 = 31 bagian. Jumlah seluruh peserta = 31 × 3 = 93 orang.',
          authenticityType: 'ai_original',
          authenticityLabel: resolveQuestionAuthenticityLabel('ai_original'),
          mathChecks: [
            verifyNumericCalculation('(27 / (15 - 6)) * (6 + 10 + 15)', 93),
          ],
        },
      ],
      additionalExercises: [
        {
          prompt: 'Sebuah arsip berisikan rasio berkas A:B = 5:6 dan B:C = 4:7. Jika jumlah berkas A dan C adalah 620 map, tentukan banyak berkas B.',
          targetSkill: 'Penyatuan rasio tiga variabel tanpa mengetahui jumlah total langsung',
          hint: 'Samakan B ke KPK(6,4)=12, lalu jumlahkan rasio A dan C saja sebagai penyebut.',
          answerGuidance: 'A:B:C = 10:12:21. Jumlah A+C = 31 bagian = 620 -> 1 bagian = 20 -> B = 12 × 20 = 240 map.',
        },
      ],
    },
    specializedTiu: {
      subType: 'numerical',
      numericalVerificationSummary:
        'Semua langkah aritmatika pada contoh dan latihan soal telah diverifikasi secara programatik dengan parser ekspresi numerik server.',
    },
    sourceAttribution: {
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      videoTitle: 'PART 67 | SOAL TIU TERBARU | PERBANDINGAN 3 DATA KUANTITATIF | SKD CPNS & KEDINASAN 2026/2027',
      videoUrl: 'https://www.youtube.com/watch?v=L_Zw5hyjU8I',
      relevantTimestamps: ['00:45 — Konsep Variabel Jembatan', '04:10 — Kasus Selisih & Jumlah', '08:25 — Perbandingan P dan Q'],
      publicationDate: '2026-11-30',
      analysisDate: '2026-12-03',
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: 'gemini-4-hydrogen',
      agenticVideoProcessingUsed: true,
      agenticExecutionNote: 'Verifikasi matematis dilakukan programatik pada langkah perhitungan rasio.',
    },
  },
  {
    id: 'vlesson-tiu-figural-privatalfaiz',
    category: 'TIU',
    isSeededReference: true,
    analysis: {
      videoTitle: 'SOAL TIU CPNS 2027 FIGURAL',
      channelName: 'Privat Al Faiz',
      channelId: 'UCAe69wlClVVHexL0l0gdHKQ',
      channelUrl: 'https://www.youtube.com/@PrivatAlFaiz',
      videoUrl: 'https://www.youtube.com/watch?v=md8ZxCujBFk',
      videoId: 'md8ZxCujBFk',
      publicationDate: '2026-12-04',
      analysisDate: '2026-12-04',
      mainSubject: 'Tes Intelegensia Umum (TIU) — Kemampuan Figural',
      specificTopic: 'Analogi Gambar, Serial Rotasi & Matriks 3×3',
      importantConcepts: [
        'Memisahkan setiap elemen gambar (bentuk utama, arah panah, dan posisi titik kecil) lalu melacaknya satu per satu.',
        'Rotasi 90° searah jarum jam vs berlawanan jarum jam pada objek asimetris.',
        'Aturan perubahan warna arsiran (terang-gelap bergantian) dan pertambahan jumlah sisi poligon.',
      ],
      formulasOrPrinciples: [
        'Prinsip Decomposisi Elemen: analisis 1 atribut terlebih dahulu untuk mencoret 2–3 opsi salah.',
        'Aturan Matriks 3×3: setiap baris memiliki himpunan bentuk dan posisi yang seimbang atau rotasi tetap.',
      ],
      explanationMethods: [
        'Eliminasi bertahap mulai dari atribut paling mencolok (posisi titik sudut, lalu arah rotasi, lalu isi arsiran).',
      ],
      relevantTimestamps: [
        { timestamp: '01:15', topic: 'Analogi Perubahan Bentuk & Rotasi', summary: 'Memetakan aturan dari gambar 1 ke gambar 2.' },
        { timestamp: '06:30', topic: 'Serial Pergerakan Titik Sudut', summary: 'Melacak pergeseran titik menyusuri sudut persegi secara konsisten.' },
        { timestamp: '12:40', topic: 'Matriks 9 Kotak Pola Baris & Kolom', summary: 'Mengidentifikasi elemen penyusun kotak ke-9 dari pola baris.' },
      ],
      exampleProblemTypes: [
        'Serial 4 gambar berurutan yang meminta gambar ke-4 berdasarkan dua pola simultan.',
        'Ketidaksamaan gambar akibat pencerminan terbalik atau orientasi objek berbeda.',
      ],
      commonMistakes: [
        'Mencoba menilai seluruh detail gambar sekaligus sehingga bingung antara 90° searah vs berlawanan.',
        'Mengabaikan posisi objek kecil (titik/garis tepi) yang menjadi pembeda dua opsi terakhir.',
      ],
      recommendedExercises: [
        'Latihan melacak rotasi jarum jam bertahap (45°, 90°, 135°).',
        'Latihan membedakan rotasi murni dengan pencerminan (refleksi).',
      ],
    },
    lesson: {
      learningObjectives: [
        'Menguraikan transformasi figural (rotasi, pergeseran sudut, perubahan arsiran) secara terpisah dan sistematis.',
        'Mengeliminasi opsi pengecoh pada soal serial gambar maupun analogi figural dengan cepat.',
      ],
      introduction:
        'Soal figural menguji ketelitian spasial tanpa perhitungan angka. Kunci utamanya bukanlah menebak gambar secara utuh, melainkan memisahkan komponen pembentuk gambar menjadi atribut tunggal.',
      detailedConceptExplanation:
        'Setiap gambar figural tersusun atas 2 hingga 4 komponen bebas—misalnya bentuk dasar, arah rotasi panah atau segitiga, warna arsiran (kosong/berisi), serta titik penanda di salah satu sudut. Jika segitiga berputar 90° searah jarum jam tiap langkah dan titik penanda berpindah sudut searah jarum jam pula, keduanya dapat dilacak secara terpisah.',
      stepByStepSolving: [
        'Pilih satu atribut paling mudah diamati (misalnya posisi titik di sudut kotak).',
        'Catat pola perpindahannya dari Kotak 1 -> Kotak 2 -> Kotak 3.',
        'Coret opsi jawaban yang posisi titiknya tidak sesuai prediksi Kotak 4.',
        'Periksa atribut kedua (rotasi bentuk utama dan status arsiran) untuk menentukan satu jawaban pasti.',
      ],
      formulasAndPrinciples: [
        {
          name: 'Hukum Rotasi vs Refleksi',
          expression: 'Rotasi menjaga orientasi sisi kiri-kanan relatif terhadap arah hadap; refleksi membaliknya.',
          whyUsed: 'Sering menjadi pembeda utama pada soal ketidaksamaan figural ketika empat gambar lain hanya diputar.',
        },
      ],
      shortcutsAndTechniques: [
        'Selalu gunakan teknik "1 atribut 1 sapuan": periksa arah objek dulu untuk menyisihkan 3 opsi dalam 5 detik.',
      ],
      commonMistakes: [
        'Terkecoh gambar yang terlihat sama bentuknya tetapi hasil pencerminan, bukan hasil putaran.',
      ],
      workedExamples: [
        {
          title: 'Contoh Terbimbing: Serial Rotasi Segitiga + Pergeseran Titik Sudut',
          problemSummary:
            'Amati urutan transformasi 3 kotak pertama di bawah ini, lalu tentukan konfigurasi kotak ke-4.',
          steps: [
            'Amati segitiga utama: Langkah 1 menghadap atas (0°), Langkah 2 berputar 90° searah jarum jam (menghadap kanan), Langkah 3 menghadap bawah (180°). Maka Langkah 4 pasti menghadap kiri (270°).',
            'Amati arsiran segitiga: Langkah 1 kosong, Langkah 2 penuh, Langkah 3 kosong. Maka Langkah 4 penuh.',
            'Amati titik penanda di sudut: bergerak searah jarum jam dari kiri-atas -> kanan-atas -> kanan-bawah -> sehingga Langkah 4 berada di kiri-bawah.',
          ],
          intermediateResults: [
            'Arah segitiga ke-4: 270° (menghadap kiri)',
            'Status isi: terisi penuh (solid)',
            'Posisi titik: sudut kiri-bawah',
          ],
          alternativeMethod: 'Gunakan pola selang-seling ganjil-genap: kotak 1 & 3 kosong dengan rotasi selisih 180°, kotak 2 & 4 penuh dengan rotasi selisih 180°.',
          shortcutTechnique: 'Cukup cek kotak 2 (90° penuh, kanan-atas) lalu balik 180° untuk memprediksi kotak 4 (270° penuh, kiri-bawah).',
          finalAnswer: 'Segitiga menghadap kiri (270°), terisi penuh, dan titik berada di sudut kiri-bawah.',
          figuralSteps: [
            { label: 'Langkah 1', caption: '0° · Kosong · Titik Kiri-Atas', shape: 'triangle', rotationDeg: 0, filled: false, dotCorner: 'top-left' },
            { label: 'Langkah 2', caption: '90° · Penuh · Titik Kanan-Atas', shape: 'triangle', rotationDeg: 90, filled: true, dotCorner: 'top-right' },
            { label: 'Langkah 3', caption: '180° · Kosong · Titik Kanan-Bawah', shape: 'triangle', rotationDeg: 180, filled: false, dotCorner: 'bottom-right' },
            { label: 'Target 4', caption: '270° · Penuh · Titik Kiri-Bawah', shape: 'triangle', rotationDeg: 270, filled: true, dotCorner: 'bottom-left' },
          ],
        },
      ],
      originalPracticeQuestions: [
        {
          id: 'vprac-tiu-figural-1',
          category: 'TIU',
          topic: 'Serial Transformasi Panah & Titik',
          question:
            'Sebuah panah di dalam kotak berputar 90° berlawanan arah jarum jam pada setiap langkah (Langkah 1 mengarah ke atas/0°, Langkah 2 ke kiri/270°, Langkah 3 ke bawah/180°). Bersamaan dengan itu, kotak arsiran berpindah status Terisi -> Kosong -> Terisi. Bagaimanakah posisi panah dan status isinya pada Langkah 4?',
          options: {
            A: 'Mengarah ke kanan (90°) dan kosong',
            B: 'Mengarah ke kanan (90°) dan terisi penuh',
            C: 'Mengarah ke atas (0°) dan kosong',
            D: 'Mengarah ke kiri (270°) dan kosong',
            E: 'Mengarah ke bawah (180°) dan terisi penuh',
          },
          answerKey: 'A',
          detailedExplanation:
            'Dari arah bawah (180°), berputar 90° berlawanan arah jarum jam menghasilkan arah kanan (90°). Pola isi bergantian Terisi (1) -> Kosong (2) -> Terisi (3) menghasilkan Kosong pada Langkah 4. Jadi jawabannya mengarah ke kanan (90°) dan kosong (Opsi A).',
          authenticityType: 'ai_original',
          authenticityLabel: resolveQuestionAuthenticityLabel('ai_original'),
          figuralPromptSteps: [
            { label: 'Langkah 1', caption: 'Atas (0°) · Penuh', shape: 'arrow', rotationDeg: 0, filled: true, dotCorner: 'top-left' },
            { label: 'Langkah 2', caption: 'Kiri (270°) · Kosong', shape: 'arrow', rotationDeg: 270, filled: false, dotCorner: 'bottom-left' },
            { label: 'Langkah 3', caption: 'Bawah (180°) · Penuh', shape: 'arrow', rotationDeg: 180, filled: true, dotCorner: 'bottom-right' },
          ],
        },
      ],
      additionalExercises: [
        {
          prompt: 'Lacak sebuah segilima yang diputar 45° searah jarum jam sebanyak 5 kali dari posisi tegak 0°.',
          targetSkill: 'Akumulasi sudut rotasi kelipatan 45° modulo 360°',
          hint: 'Kalikan jumlah langkah (5) × 45° lalu cari posisi sudutnya.',
          answerGuidance: '5 × 45° = 225° searah jarum jam (mengarah miring ke kiri-bawah).',
        },
      ],
    },
    specializedTiu: {
      subType: 'figural',
      figuralTransformationGuide: [
        'Langkah 1: Identifikasi arah hadap bentuk utama terhadap sumbu 0°, 90°, 180°, 270°.',
        'Langkah 2: Pisahkan pergerakan elemen pendamping (titik/garis sudut) dari objek inti.',
        'Langkah 3: Verifikasi pergantian arsiran atau jumlah sisi poligon.',
      ],
    },
    sourceAttribution: {
      channelName: 'Privat Al Faiz',
      channelId: 'UCAe69wlClVVHexL0l0gdHKQ',
      videoTitle: 'SOAL TIU CPNS 2027 FIGURAL',
      videoUrl: 'https://www.youtube.com/watch?v=md8ZxCujBFk',
      relevantTimestamps: ['01:15 — Analogi Rotasi', '06:30 — Serial Pergerakan Titik', '12:40 — Matriks 9 Kotak'],
      publicationDate: '2026-12-04',
      analysisDate: '2026-12-04',
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: 'gemini-4-hydrogen',
      agenticVideoProcessingUsed: true,
    },
  },
  {
    id: 'vlesson-twk-konsensus-sangtutor',
    category: 'TWK',
    isSeededReference: true,
    analysis: {
      videoTitle: 'PART 68 | TERBARU !!! EMPAT KONSENSUS KEBANGSAAN | TWK | SKD CPNS & KEDINASAN 2026/2027',
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      channelUrl: 'https://www.youtube.com/@SangTutor',
      videoUrl: 'https://www.youtube.com/watch?v=Lwu8PiV4cp0',
      videoId: 'Lwu8PiV4cp0',
      publicationDate: '2026-12-02',
      analysisDate: '2026-12-03',
      mainSubject: 'Tes Wawasan Kebangsaan (TWK)',
      specificTopic: 'Empat Konsensus Kebangsaan, Pancasila & Konstitusi UUD 1945',
      importantConcepts: [
        'Empat Konsensus Dasar Berbangsa dan Bernegara: Pancasila, UUD NRI Tahun 1945, NKRI, dan Bhinneka Tunggal Ika.',
        'Perbedaan ranah penerapan antara Sila ke-2, Sila ke-3, dan Sila ke-5 dalam studi kasus pelayanan ASN.',
        'Ketentuan Pasal 37 ayat (5) UUD NRI 1945 mengenai bentuk Negara Kesatuan Republik Indonesia yang tidak dapat diubah.',
      ],
      formulasOrPrinciples: [
        'Pancasila = dasar negara & sumber segala sumber hukum (UU No. 12 Tahun 2011).',
        'UUD NRI 1945 = hukum dasar tertulis tertinggi dalam hierarki peraturan perundang-undangan.',
      ],
      explanationMethods: [
        'Analisis studi kasus pelayanan birokrasi dan penentuan dasar hukum konstitusional.',
      ],
      relevantTimestamps: [
        { timestamp: '00:50', topic: 'Kedudukan Empat Konsensus Kebangsaan', summary: 'Pemetaan peran masing-masing konsensus dalam penyelenggaraan negara.' },
        { timestamp: '05:20', topic: 'Pasal Kunci UUD 1945 & NKRI', summary: 'Hubungan Pasal 1 ayat (1), Pasal 18, dan Pasal 37 ayat (5).' },
      ],
      exampleProblemTypes: [
        'Studi kasus kebijakan publik ASN yang dikaitkan dengan implementasi sila Pancasila atau pasal UUD 1945.',
      ],
      commonMistakes: [
        'Tertukar antara bentuk negara (Kesatuan — Pasal 1 ayat 1) dengan bentuk pemerintahan (Republik).',
        'Tertukar antara Sila ke-2 (martabat manusia) dengan Sila ke-5 (pemerataan kesejahteraan publik).',
      ],
      recommendedExercises: [
        'Latihan menautkan kasus netralitas ASN dan layanan inklusif ke pasal UUD 1945 serta UU ASN.',
      ],
    },
    lesson: {
      learningObjectives: [
        'Memahami fungsi konstitusional Empat Konsensus Kebangsaan serta dasar hukumnya.',
        'Menganalisis soal kasus TWK dengan merujuk langsung kepada UUD NRI 1945 dan peraturan resmi.',
      ],
      introduction:
        'TWK modern tidak sekadar menanyakan hafalan pasal, melainkan penerapan konsep Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika dalam keputusan ASN.',
      detailedConceptExplanation:
        'Empat Konsensus Dasar Kebangsaan menjaga persatuan nasional dan ketertiban hukum Indonesia. Pancasila menjadi sumber dari segala sumber hukum negara sebagaimana ditegaskan dalam Pasal 2 UU Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan. Sementara itu, UUD NRI Tahun 1945 menetapkan bentuk Negara Kesatuan Republik Indonesia pada Pasal 1 ayat (1) serta menegaskan pada Pasal 37 ayat (5) bahwa khusus mengenai bentuk NKRI tidak dapat dilakukan perubahan.',
      stepByStepSolving: [
        'Baca inti persoalan dalam narasi kasus (pelanggaran etika, ketimpangan layanan, atau konflik persatuan).',
        'Cocokkan kata kunci kasus dengan salah satu konsensus atau pasal UUD NRI 1945 yang relevan.',
        'Eliminasi pilihan yang bertentangan dengan asas netralitas ASN dan supremasi konstitusi.',
      ],
      formulasAndPrinciples: [
        {
          name: 'Pasal 37 ayat (5) UUD NRI 1945',
          expression: 'Khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan.',
          whyUsed: 'Menegaskan sifat final NKRI dalam konstitusi meskipun pasal lain dapat diamandemen sesuai prosedur Pasal 37.',
        },
        {
          name: 'Hierarki Pancasila (UU No. 12 Tahun 2011)',
          expression: 'Pancasila adalah sumber segala sumber hukum negara di atas UUD NRI 1945.',
          whyUsed: 'Menjadi batu uji kesesuaian setiap kebijakan dan aturan pelaksana di pemerintahan.',
        },
      ],
      shortcutsAndTechniques: [
        'Kata kunci "empati kemanusiaan/anti-diskriminasi individu" -> Sila ke-2; "pemerataan fasilitas/hemat sumber daya publik" -> Sila ke-5; "persatuan di tengah perbedaan" -> Sila ke-3 / Bhinneka Tunggal Ika.',
      ],
      commonMistakes: [
        'Menyamakan pembukaan UUD 1945 dengan batang tubuh dalam hal kemungkinan amandemen (Pembukaan dan bentuk NKRI tetap dipertahankan).',
      ],
      workedExamples: [
        {
          title: 'Contoh Kasus Konstitusi: Otonomi Daerah dalam Bingkai NKRI',
          problemSummary:
            'Sebuah pemerintah daerah menerbitkan peraturan daerah yang menghambat lalu lintas barang antarprovinsi dan bertentangan dengan kebijakan nasional. Prinsip konsensus apa yang dilanggar?',
          steps: [
            'Identifikasi dampak kebijakan: memecah kesatuan ekonomi nasional dalam negara kesatuan.',
            'Rujuk Pasal 18 ayat (1) & Pasal 1 ayat (1) UUD NRI 1945: otonomi luas tetap berada dalam kerangka Negara Kesatuan Republik Indonesia.',
            'Kesimpulan: Kebijakan tersebut melanggar prinsip kedaulatan dan kesatuan wilayah NKRI.',
          ],
          intermediateResults: [
            'Otonomi daerah bukan negara bagian (federal).',
            'Peraturan daerah wajib selaras dengan peraturan lebih tinggi (UU No. 12/2011).',
          ],
          alternativeMethod: 'Uji dengan hierarki norma hukum: Perda tidak boleh bertentangan dengan UU dan UUD 1945.',
          shortcutTechnique: 'Fokus pada konflik pusat-daerah yang mengancam kesatuan nasional -> langsung arahkan ke konsensus NKRI.',
          finalAnswer: 'Melanggar prinsip Negara Kesatuan Republik Indonesia (Pasal 1 ayat 1 & Pasal 18 UUD 1945).',
        },
      ],
      originalPracticeQuestions: [
        {
          id: 'vprac-twk-konsensus-1',
          category: 'TWK',
          topic: 'Konstitusi & Bentuk NKRI',
          question:
            'Dalam sebuah forum kajian tata negara muncul usulan agar pasal-pasal UUD NRI Tahun 1945 ditinjau ulang untuk mengubah struktur wilayah menjadi negara bagian federasi. Berdasarkan ketentuan UUD NRI Tahun 1945 hasil amandemen, bagaimana kedudukan hukum usulan tersebut?',
          options: {
            A: 'Dapat disahkan asalkan disetujui oleh 2/3 anggota MPR yang hadir',
            B: 'Tidak dapat dilakukan karena Pasal 37 ayat (5) melarang perubahan bentuk NKRI',
            C: 'Dapat dijalankan sementara melalui Peraturan Pemerintah Pengganti Undang-Undang',
            D: 'Menjadi kewenangan Mahkamah Konstitusi untuk menyetujui perubahan bentuk negara',
            E: 'Dapat disahkan melalui referendum tingkat provinsi tanpa sidang MPR',
          },
          answerKey: 'B',
          detailedExplanation:
            'Pasal 37 ayat (5) UUD NRI Tahun 1945 secara tegas menyatakan bahwa khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan. Dengan demikian, usulan mengubah NKRI menjadi negara federasi tidak dimungkinkan secara konstitusional.',
          authenticityType: 'ai_original',
          authenticityLabel: resolveQuestionAuthenticityLabel('ai_original'),
        },
      ],
      additionalExercises: [
        {
          prompt: 'Jelaskan bagaimana ketentuan Pasal 27 ayat (3) dan Pasal 30 ayat (1) UUD NRI 1945 membedakan peran warga sipil dan TNI/Polri dalam Bela Negara.',
          targetSkill: 'Membedakan hak dan kewajiban pembelaan negara warga negara dengan pertahanan keamanan profesional',
          hint: 'Pasal 27 ayat (3) berlaku bagi setiap warga negara; Pasal 30 mengatur sistem pertahanan dan keamanan rakyat semesta.',
          answerGuidance: 'ASN melaksanakan bela negara melalui pengabdian profesional, pelayanan publik bebas korupsi, dan menjaga keutuhan bangsa sesuai profesi.',
        },
      ],
    },
    specializedTwk: {
      constitutionalConcept:
        'Empat Konsensus Dasar Berbangsa (Pancasila, UUD NRI 1945, NKRI, Bhinneka Tunggal Ika) sebagai kerangka hukum tertinggi dan pemersatu penyelenggaraan pemerintahan.',
      officialRegulationConnection:
        'Terhubung langsung dengan UUD NRI Tahun 1945 (Pasal 1, Pasal 18, Pasal 37 ayat 5), UU No. 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan, serta UU No. 20 Tahun 2023 tentang Aparatur Sipil Negara.',
      practicalExamples: [
        'Menolak pungutan liar dan bersikap adil kepada seluruh pemohon layanan tanpa memandang latar belakang suku atau agama.',
        'Menjaga netralitas ASN saat pemilu demi mempertahankan keutuhan NKRI.',
      ],
      authoritativeReferences: [
        { title: 'JDIH BKN — Regulasi Kepegawaian & ASN', url: 'https://jdih.bkn.go.id/' },
        { title: 'JDIH Kementerian PAN-RB', url: 'https://jdih.menpan.go.id/' },
      ],
    },
    sourceAttribution: {
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      videoTitle: 'PART 68 | TERBARU !!! EMPAT KONSENSUS KEBANGSAAN | TWK | SKD CPNS & KEDINASAN 2026/2027',
      videoUrl: 'https://www.youtube.com/watch?v=Lwu8PiV4cp0',
      relevantTimestamps: ['00:50 — Empat Konsensus Kebangsaan', '05:20 — Pasal Kunci UUD 1945 & NKRI'],
      publicationDate: '2026-12-02',
      analysisDate: '2026-12-03',
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: 'gemini-4-hydrogen',
      agenticVideoProcessingUsed: true,
    },
  },
  {
    id: 'vlesson-tkp-profesionalisme-sangtutor',
    category: 'TKP',
    isSeededReference: true,
    analysis: {
      videoTitle: 'PART 61 | SOAL TERBARU TKP | PROFESIONALISME | SKD CPNS & KEDINASAN 2026/2027',
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      channelUrl: 'https://www.youtube.com/@SangTutor',
      videoUrl: 'https://www.youtube.com/watch?v=f2QhcIJqlnA',
      videoId: 'f2QhcIJqlnA',
      publicationDate: '2026-10-30',
      analysisDate: '2026-12-03',
      mainSubject: 'Tes Karakteristik Pribadi (TKP)',
      specificTopic: 'Pelayanan Publik, Integritas & Pengambilan Keputusan ASN',
      importantConcepts: [
        'Skala penilaian TKP 1 sampai 5 tanpa skor 0 apabila dijawab.',
        'Orientasi solusi proaktif dalam batas SOP resmi tanpa melanggar aturan.',
        'Sikap tenang, empatik, dan akuntabel menghadapi keluhan warga.',
      ],
      formulasOrPrinciples: [
        'Skor 5 = Proaktif + Sesuai SOP + Memberi solusi tuntas dan ramah.',
        'Skor 1 = Pasif, menyalahkan pihak lain, atau melanggar aturan demi cepat selesai.',
      ],
      explanationMethods: [
        'Pemeringkatan kelima opsi berdasarkan dampak langsung ke masyarakat dan kepatuhan regulasi.',
      ],
      relevantTimestamps: [
        { timestamp: '01:00', topic: 'Indikator Opsi Skor 5 Pelayanan Publik', summary: 'Ciri kalimat solutif sekaligus patuh prosedur.' },
        { timestamp: '06:15', topic: 'Menangani Keluhan Saat Sistem Terganggu', summary: 'Alternatif layanan resmi agar warga tetap terlayani.' },
      ],
      exampleProblemTypes: [
        'Dilema antrean menumpuk menjelang jam istirahat atau gangguan sistem daring.',
      ],
      commonMistakes: [
        'Memilih opsi yang terkesan "baik hati" tetapi menabrak SOP atau kewenangan.',
        'Memilih opsi yang menyuruh warga datang kembali esok hari tanpa solusi alternatif.',
      ],
      recommendedExercises: [
        'Membandingkan konsekuensi opsi skor 4 vs skor 5 pada skenario keluhan publik.',
      ],
    },
    lesson: {
      learningObjectives: [
        'Mengidentifikasi kompetensi perilaku ASN (Core Values BerAKHLAK) pada setiap soal TKP.',
        'Membedakan opsi bernilai 5 dengan opsi pengecoh bernilai 4 atau 3 melalui analisis konsekuensi.',
      ],
      introduction:
        'Subtes TKP tidak memiliki jawaban mutlak salah, melainkan gradasi skor 1 sampai 5. Opsi terbaik (skor 5) selalu memadukan empati terhadap penerima layanan, kecepatan solusi, dan kepatuhan penuh terhadap aturan resmi.',
      detailedConceptExplanation:
        'Dalam menilai skenario TKP Pelayanan Publik dan Profesionalisme, peserta harus menempatkan diri sebagai ASN yang berorientasi pelayanan (UU No. 25 Tahun 2009 tentang Pelayanan Publik dan nilai BerAKHLAK). Tindakan yang memutus kendala saat itu juga secara legal bernilai lebih tinggi daripada sekadar meneruskan keluhan secara pasif.',
      stepByStepSolving: [
        'Tentukan aspek TKP utama yang diuji (Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, atau Anti-Radikalisme).',
        'Singkirkan opsi yang pasif, defensif, atau melanggar prosedur.',
        'Bandingkan dua opsi teratas: pilih yang paling konkret, bertanggung jawab langsung, dan menjaga kepuasan masyarakat.',
      ],
      formulasAndPrinciples: [
        {
          name: 'Rumus Skor 5 Pelayanan Publik',
          expression: 'Tenang & Empatik + Solusi Konkret Segera + Tetap Patuh SOP',
          whyUsed: 'Memenuhi standar mutu layanan publik tanpa membuka celah pelanggaran integritas.',
        },
      ],
      shortcutsAndTechniques: [
        'Jika dua opsi sama-sama sopan, pilih opsi yang berisi tindakan nyata hari ini dibandingkan sekadar berjanji menindaklanjuti nanti.',
      ],
      commonMistakes: [
        'Terpancing menolong warga dengan memotong antrean atau melewati verifikasi wajib (melanggar keadilan & SOP).',
      ],
      workedExamples: [
        {
          title: 'Contoh Kasus: Gangguan Server Pendaftaran di Loket Layanan',
          problemSummary:
            'Saat Anda bertugas di loket perizinan, server verifikasi daring melambat sehingga antrean menumpuk dan seorang warga mulai mengeluh keras. Bagaimana urutan penilaian sikap paling tepat?',
          steps: [
            'Prioritaskan menenangkan warga dengan komunikasi sopan dan informasi transparan mengenai kendala.',
            'Segera berkoordinasi dengan tim IT sekaligus menyediakan pendataan/verifikasi awal manual sesuai SOP darurat agar antrean tetap bergerak.',
            'Hindari menunda seluruh layanan sampai besok atau membentak warga.',
          ],
          intermediateResults: [
            'Opsi berinisiatif memandu alternatif sesuai SOP + koordinasi IT = Skor 5.',
            'Opsi meminta maaf dan menyuruh menunggu tanpa langkah aktif = Skor 3.',
          ],
          alternativeMethod: 'Urutkan dari dampak terburuk (skor 1) ke paling solutif (skor 5).',
          shortcutTechnique: 'Cari kata kerja aktif ("berkoordinasi segera", "menjelaskan dengan ramah", "menyediakan jalur alternatif resmi").',
          finalAnswer: 'Menjelaskan kendala secara santun, menenangkan antrean, dan berkoordinasi segera menyediakan langkah verifikasi cadangan sesuai SOP (Skor 5).',
        },
      ],
      originalPracticeQuestions: [
        {
          id: 'vprac-tkp-layanan-1',
          category: 'TKP',
          topic: 'Pelayanan Publik & Adaptasi TIK',
          question:
            'Unit kerja Anda baru meluncurkan sistem antrean berbasis aplikasi digital, namun seorang pemohon lansia datang tanpa membawa ponsel pintar dan tampak kebingungan. Rekan lain sedang sibuk melayani loket masing-masing. Tindakan apa yang paling tepat Anda ambil?',
          options: {
            A: 'Membantu mendaftarkan data pemohon melalui perangkat layanan unit dengan ramah sambil tetap menjaga ketertiban urutan antrean.',
            B: 'Meminta pemohon tersebut untuk pulang terlebih dahulu dan mengajak anggota keluarganya yang paham aplikasi.',
            C: 'Menjelaskan aturan baru bahwa semua layanan wajib memakai ponsel pribadi tanpa pengecualian.',
            D: 'Meminta petugas keamanan untuk mencarikan orang lain yang bersedia membantu pemohon tersebut.',
            E: 'Memprioritaskan pemohon tersebut langsung masuk ke ruang layanan melewati seluruh pengantre lain.',
          },
          answerKey: 'A',
          tkpScores: { A: 5, B: 2, C: 1, D: 4, E: 3 },
          detailedExplanation:
            'Opsi A (skor 5) menunjukkan pelayanan inklusif yang solutif sekaligus adil menjaga urutan antrean. Opsi D (skor 4) membantu lewat pihak lain tetapi kurang inisiatif langsung. Opsi E (skor 3) berniat membantu namun merugikan ketertiban antrean warga lain. Opsi B (skor 2) dan C (skor 1) kaku dan tidak berorientasi kepuasan masyarakat.',
          authenticityType: 'ai_original',
          authenticityLabel: resolveQuestionAuthenticityLabel('ai_original'),
        },
      ],
      additionalExercises: [
        {
          prompt: 'Rancang respons skor 5 jika seorang rekan menyebarkan informasi kebijakan internal yang belum diverifikasi kebenarannya di grup kerja.',
          targetSkill: 'Anti-Radikalisme, Integritas & Literasi Digital ASN',
          hint: 'Gabungkan verifikasi sumber resmi, klarifikasi santun, dan pencegahan penyebaran hoaks.',
          answerGuidance: 'Mengingatkan secara bijak di grup agar merujuk surat edaran resmi instansi serta menyertakan tautan pengumuman resmi JDIH/BKN.',
        },
      ],
    },
    specializedTkp: {
      workplaceScenario:
        'Pemohon layanan lansia kesulitan menggunakan sistem antrean aplikasi digital baru saat seluruh loket sedang padat.',
      behavioralCompetencies: ['Pelayanan Publik', 'Inklusivitas Layanan', 'Adaptasi Teknologi Informasi', 'Integritas Prosedural'],
      optionAnalyses: [
        {
          option: 'A',
          score: 5,
          summary: 'Membantu input melalui perangkat resmi unit sambil menjaga ketertiban urutan antrean.',
          behavioralMeaning: 'Menunjukkan empati tinggi, adaptasi sistem digital untuk kelompok rentan, dan kepatuhan keadilan antrean.',
          consequence: 'Pemohon terlayani tuntas, antrean tetap tertib, dan kepercayaan publik meningkat.',
        },
        {
          option: 'D',
          score: 4,
          summary: 'Meminta bantuan petugas keamanan mencarikan pendamping bagi pemohon.',
          behavioralMeaning: 'Tetap peduli pada solusi pemohon, namun kurang mengambil inisiatif pelayanan langsung.',
          consequence: 'Masalah berpotensi selesai tetapi memakan waktu tunggu tambahan.',
        },
        {
          option: 'E',
          score: 3,
          summary: 'Langsung memasukkan pemohon melewati urutan antrean warga lain.',
          behavioralMeaning: 'Memiliki niat membantu tetapi mengabaikan asas keadilan prosedural bagi pengantre lain.',
          consequence: 'Memicu keluhan dari masyarakat lain yang sudah mengantre lebih awal.',
        },
        {
          option: 'B',
          score: 2,
          summary: 'Menyuruh pemohon pulang dan membawa anggota keluarga.',
          behavioralMeaning: 'Kurang responsif terhadap kebutuhan kelompok rentan.',
          consequence: 'Pemohon harus menempuh perjalanan ulang tanpa kepastian.',
        },
        {
          option: 'C',
          score: 1,
          summary: 'Menolak melayani secara kaku dengan alasan aturan wajib ponsel pribadi.',
          behavioralMeaning: 'Birokratis kaku dan tidak berorientasi kepuasan masyarakat.',
          consequence: 'Menurunkan citra pelayanan publik instansi secara signifikan.',
        },
      ],
      professionalDecisionRationale:
        'ASN profesional memadukan empati pelayanan dengan ketertiban SOP: hambatan akses digital kelompok rentan diselesaikan melalui fasilitas loket resmi tanpa melanggar keadilan antrean.',
      verifiedRubricNote:
        'Mengacu pada prinsip pembobotan resmi CAT BKN skala 1–5 (tidak ada skor 0 jika dijawab) dan standar pelayanan inklusif UU No. 25 Tahun 2009.',
    },
    sourceAttribution: {
      channelName: 'Sang Tutor',
      channelId: 'UCvTmhU44LWsrw_xOLscYUhg',
      videoTitle: 'PART 61 | SOAL TERBARU TKP | PROFESIONALISME | SKD CPNS & KEDINASAN 2026/2027',
      videoUrl: 'https://www.youtube.com/watch?v=f2QhcIJqlnA',
      relevantTimestamps: ['01:00 — Indikator Skor 5', '06:15 — Solusi Gangguan Layanan'],
      publicationDate: '2026-10-30',
      analysisDate: '2026-12-03',
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: 'gemini-4-hydrogen',
      agenticVideoProcessingUsed: false,
    },
  },
  {
    id: 'vlesson-tiu-verbal-privatalfaiz',
    category: 'TIU',
    isSeededReference: true,
    analysis: {
      videoTitle: 'SOAL TIU CPNS 2027 TERBARU - KESIMPULAN',
      channelName: 'Privat Al Faiz',
      channelId: 'UCAe69wlClVVHexL0l0gdHKQ',
      channelUrl: 'https://www.youtube.com/@PrivatAlFaiz',
      videoUrl: 'https://www.youtube.com/watch?v=9KE2g7IQ8VI',
      videoId: '9KE2g7IQ8VI',
      publicationDate: '2026-12-01',
      analysisDate: '2026-12-03',
      mainSubject: 'Tes Intelegensia Umum (TIU) — Kemampuan Verbal (Penalaran Logis)',
      specificTopic: 'Silogisme Hipotesis, Ekuivalensi Negasi, & Penarikan Kesimpulan Kuantor',
      importantConcepts: [
        'Modus Ponens (jika p -> q dan p benar, maka q benar) serta Modus Tollens (jika p -> q dan ~q benar, maka ~p benar).',
        'Hukum Ekuivalensi Implikasi (p -> q setara dengan ~p ∨ q dan kontraposisinya ~q -> ~p).',
        'Negasi kuantor universal ("Semua A adalah B" diingkari menjadi "Ada A yang bukan B").',
      ],
      formulasOrPrinciples: [
        'Modus Ponens: (p → q) ∧ p ⇒ q; Modus Tollens: (p → q) ∧ ¬q ⇒ ¬p.',
        'Silogisme Transisi: (p → q) ∧ (q → r) ⇒ (p → r).',
        'De Morgan untuk gabungan syarat: ¬(p ∧ q) ≡ ¬p ∨ ¬q.',
      ],
      explanationMethods: [
        'Mengubah kalimat majemuk ke notasi logika p → q sebelum membaca pilihan jawaban.',
        'Menerapkan aturan eliminasi terhadap kesimpulan terbalik (p → q ≠ q → p) dan kuantor berlebihan.',
      ],
      relevantTimestamps: [
        { timestamp: '00:50', topic: 'Pola Implikasi & Kontraposisi', summary: 'Mengidentifikasi syarat cukup dan syarat perlu tanpa terjebak makna sehari-hari.' },
        { timestamp: '04:30', topic: 'Kombinasi Kuantor Semua & Sebagian', summary: 'Menentukan irisan himpunan saat ada kata sebagian atau sementara.' },
        { timestamp: '09:15', topic: 'Eliminasi Opsi Penjebak', summary: 'Membuang opsi yang menambahkan asumsi baru di luar premis.' },
      ],
      exampleProblemTypes: [
        'Menarik kesimpulan sah dari dua atau tiga kalimat majemuk berpola jika-maka.',
        'Menentukan pernyataan ekuivalen atau ingkaran dari syarat kelulusan administratif.',
      ],
      commonMistakes: [
        'Menyimpulkan p → q lalu menganggap q → p pasti benar (sesat pikir konversi).',
        'Menggunakan pengetahuan umum pribadi yang tidak tertulis di dalam premis soal.',
      ],
      recommendedExercises: [
        'Latihan kontraposisi kalimat berangkai dengan negasi konjungsi ("dan").',
        'Latihan soal penarikan kesimpulan gabungan kuantor "semua" dan "sebagian".',
      ],
    },
    lesson: {
      learningObjectives: [
        'Mengonversi kalimat syarat pada soal TIU Verbal menjadi simbol implikasi p → q.',
        'Menerapkan Modus Ponens, Modus Tollens, dan Silogisme secara akurat tanpa mengandalkan asumsi luar.',
        'Mengeliminasi opsi pengecoh yang membalik arah implikasi atau memperluas kuantor.',
      ],
      introduction:
        'Soal penarikan kesimpulan pada TIU Verbal CPNS menguji kedisiplinan berpikir deduktif. Kunci utamanya bukan menebak kebenaran faktual di dunia nyata, melainkan mematuhi hubungan logis murni antarpremis yang diberikan.',
      detailedConceptExplanation:
        'Setiap pernyataan berbentuk "Jika A, maka B" ditulis sebagai A → B. Jika fakta menyatakan "Tidak B terjadi", maka kesimpulan sah adalah "Tidak A" (kontraposisi / Modus Tollens). Apabila terdapat kata "Sebagian" atau "Ada" pada salah satu premis, kesimpulan tidak boleh memakai kata "Semua", karena himpunan sebagian tidak dapat digeneralisasi menjadi keseluruhan.',
      stepByStepSolving: [
        'Langkah 1: Tandai kata penghubung kunci ("jika... maka...", "atau", "semua", "sebagian", "tidak").',
        'Langkah 2: Tuliskan Premis Mayor dan Premis Minor dalam simbol ringkas p, q, r.',
        'Langkah 3: Periksa apakah rantai p → q dan q → r tersambung, atau apakah fakta memuat ¬q (kontraposisi).',
        'Langkah 4: Coret opsi yang menambah informasi baru, membalik panah implikasi, atau mengubah "sebagian" menjadi "semua".',
      ],
      formulasAndPrinciples: [
        {
          name: 'Kontraposisi (Modus Tollens)',
          expression: '(p → q) ∧ ¬q ⇒ ¬p',
          whyUsed: 'Sering muncul dalam bentuk kalimat "peserta tidak melengkapi syarat X" yang menuntut peserta mundur ke akibat awal.',
        },
        {
          name: 'Silogisme Rantai & Sebagian',
          expression: 'Semua A → B; Sebagian A → C ⇒ Sebagian B adalah C',
          whyUsed: 'Menjaga konsistensi kuantor agar tidak terjebak menarik kesimpulan universal dari premis partikular.',
        },
      ],
      shortcutsAndTechniques: [
        'Teknik Coret Suku Sama: pada rantai p → q dan q → r, coret q yang berhadapan sehingga langsung tersisa p → r.',
        'Jika premis hanya memakai "sebagian", otomatis eliminasi opsi yang dimulai dengan kata "semua".',
      ],
      commonMistakes: [
        'Menganggap ¬p pada premis (p → q) langsung menghasilkan ¬q (kesalahan inversi).',
        'Terburu-buru memilih opsi yang terdengar masuk akal secara umum padahal tidak didukung premis.',
      ],
      workedExamples: [
        {
          title: 'Contoh Terverifikasi: Silogisme Berangkai & Negasi Konjungsi',
          problemSummary:
            'Premis 1: Jika berkas peserta lengkap dan terverifikasi sistem, maka peserta berhak mencetak kartu ujian. Premis 2: Andi tidak berhak mencetak kartu ujian.',
          steps: [
            'Misalkan p = berkas lengkap, q = terverifikasi sistem, r = berhak mencetak kartu ujian.',
            'Premis 1 berbentuk (p ∧ q) → r.',
            'Premis 2 menyatakan ¬r (Andi tidak berhak mencetak kartu ujian).',
            'Menurut Modus Tollens, diperoleh ¬(p ∧ q). Berdasarkan Hukum De Morgan, ¬(p ∧ q) ≡ ¬p ∨ ¬q.',
          ],
          intermediateResults: [
            'Bentuk logika: (p ∧ q) → r dengan fakta ¬r.',
            'Kesimpulan setara: berkas Andi tidak lengkap ATAU belum terverifikasi sistem.',
          ],
          alternativeMethod: 'Uji balik setiap opsi dengan membayangkan apakah kondisi tersebut tetap mungkin melanggar Premis 1.',
          shortcutTechnique: 'Ingkari kata "dan" menjadi "atau" saat menerapkan Modus Tollens pada dua syarat sekaligus.',
          finalAnswer: 'Berkas Andi tidak lengkap atau belum terverifikasi sistem.',
        },
      ],
      originalPracticeQuestions: [
        {
          id: 'vprac-tiu-verbal-1',
          category: 'TIU',
          topic: 'Silogisme & Hukum De Morgan',
          question:
            'Semua peserta seleksi yang mengikuti simulasi resmi wajib membawa kartu identitas dan datang tepat waktu. Sebagian peserta yang datang dari luar kota tidak datang tepat waktu. Kesimpulan yang paling sah berdasarkan kedua premis tersebut adalah...',
          options: {
            A: 'Semua peserta dari luar kota tidak mengikuti simulasi resmi.',
            B: 'Sebagian peserta yang datang dari luar kota tidak mengikuti simulasi resmi.',
            C: 'Semua peserta yang mengikuti simulasi resmi berasal dari dalam kota.',
            D: 'Sebagian peserta dari luar kota tidak membawa kartu identitas.',
            E: 'Tidak ada peserta dari luar kota yang datang tepat waktu.',
          },
          answerKey: 'B',
          detailedExplanation:
            'Syarat mengikuti simulasi resmi adalah membawa kartu identitas DAN datang tepat waktu: S → (K ∧ T). Fakta menyatakan sebagian peserta luar kota memenuhi ¬T, sehingga pasti memenuhi ¬(K ∧ T), yang dengan Modus Tollens menghasilkan ¬S bagi sebagian peserta luar kota tersebut. Jadi, sebagian peserta dari luar kota tidak mengikuti simulasi resmi (Opsi B).',
          authenticityType: 'ai_original',
          authenticityLabel: resolveQuestionAuthenticityLabel('ai_original'),
        },
      ],
      additionalExercises: [
        {
          prompt: 'Buatlah negasi yang sah secara logika dari pernyataan: "Jika jaringan stabil, maka seluruh peserta mengunggah jawaban."',
          targetSkill: 'Negasi Implikasi (p ∧ ¬q)',
          hint: 'Ingat bahwa negasi dari p → q bukanlah kalimat "jika...", melainkan konjungsi p ∧ ¬q.',
          answerGuidance: 'Jaringan stabil dan ada peserta yang tidak mengunggah jawaban.',
        },
      ],
    },
    specializedTiu: {
      subType: 'verbal',
      verbalLogicalStructure: {
        majorPremise: 'Semua peserta yang mengikuti simulasi resmi membawa kartu identitas dan datang tepat waktu: S → (K ∧ T).',
        minorPremise: 'Sebagian peserta dari luar kota tidak datang tepat waktu (∃x ∈ L, ¬T(x)).',
        validConclusion: 'Sebagian peserta dari luar kota tidak mengikuti simulasi resmi (∃x ∈ L, ¬S(x)).',
        eliminationRules: [
          'Eliminasi opsi dengan kuantor "Semua" jika premis penghubungnya hanya "Sebagian".',
          'Eliminasi opsi yang membalik arah implikasi tanpa kontraposisi.',
          'Eliminasi opsi yang menarik kesimpulan tentang variabel lain (misalnya lokasi asal atau kartu identitas) tanpa landasan premis.',
        ],
      },
    },
    sourceAttribution: {
      channelName: 'Privat Al Faiz',
      channelId: 'UCAe69wlClVVHexL0l0gdHKQ',
      videoTitle: 'SOAL TIU CPNS 2027 TERBARU - KESIMPULAN',
      videoUrl: 'https://www.youtube.com/watch?v=9KE2g7IQ8VI',
      relevantTimestamps: ['00:50 — Pola Implikasi & Kontraposisi', '04:30 — Kombinasi Kuantor', '09:15 — Eliminasi Penjebak'],
      publicationDate: '2026-12-01',
      analysisDate: '2026-12-03',
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: 'gemini-4-hydrogen',
      agenticVideoProcessingUsed: false,
    },
  },
];

export class YouTubeLearningStore {
  private discoveredCache: { fetchedAt: number; videos: DiscoveredYouTubeVideo[]; feedWarnings: string[] } | null = null;
  private lessons: VideoAnalysisAndLesson[] = INITIAL_VIDEO_LESSONS.map((l) => ({ ...l }));

  public getChannels(): RegisteredYouTubeChannel[] {
    return REGISTERED_YOUTUBE_CHANNELS.map((c) => ({ ...c }));
  }

  public getLessons(category?: VideoSubtestCategory): VideoAnalysisAndLesson[] {
    return this.lessons.filter((l) => !category || l.category === category);
  }

  public getLessonByVideoId(videoId: string): VideoAnalysisAndLesson | undefined {
    return this.lessons.find((l) => l.analysis.videoId === videoId);
  }

  public upsertLesson(lesson: VideoAnalysisAndLesson): VideoAnalysisAndLesson {
    const verified = verifyLessonCalculations(lesson);
    const existingIdx = this.lessons.findIndex((l) => l.analysis.videoId === verified.analysis.videoId);
    if (existingIdx >= 0) {
      this.lessons[existingIdx] = verified;
    } else {
      this.lessons.unshift(verified);
    }
    return verified;
  }

  public async discoverVideosFromRegisteredChannels(forceRefresh = false): Promise<{
    videos: DiscoveredYouTubeVideo[];
    cached: boolean;
    fetchedAt: string;
    feedWarnings: string[];
  }> {
    const now = Date.now();
    const oneHourMs = 60 * 60 * 1000;
    if (!forceRefresh && this.discoveredCache && now - this.discoveredCache.fetchedAt < oneHourMs) {
      return {
        videos: this.discoveredCache.videos,
        cached: true,
        fetchedAt: new Date(this.discoveredCache.fetchedAt).toISOString(),
        feedWarnings: this.discoveredCache.feedWarnings,
      };
    }

    const allVideos: DiscoveredYouTubeVideo[] = [];
    const feedWarnings: string[] = [];

    await Promise.all(
      REGISTERED_YOUTUBE_CHANNELS.map(async (channel) => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          const res = await fetch(channel.feedUrl, {
            signal: controller.signal,
            headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
          });
          clearTimeout(timer);
          if (!res.ok) {
            feedWarnings.push(`Feed publik ${channel.name} mengembalikan status ${res.status}.`);
            return;
          }
          const xml = await res.text();
          const parsed = parseYouTubeAtomFeed(xml, channel);
          allVideos.push(...parsed);
        } catch (err) {
          feedWarnings.push(
            `Tidak dapat mengakses feed publik ${channel.name}: ${err instanceof Error ? err.message : 'kendala jaringan'}.`
          );
        }
      })
    );

    const sorted = allVideos.sort(
      (a, b) => b.priorityScore - a.priorityScore || b.publishedAt.localeCompare(a.publishedAt)
    );

    this.discoveredCache = {
      fetchedAt: now,
      videos: sorted,
      feedWarnings,
    };

    return {
      videos: sorted,
      cached: false,
      fetchedAt: new Date(now).toISOString(),
      feedWarnings,
    };
  }
}

export function buildLessonIdForVideo(videoId: string): string {
  return `vlesson-${crypto.createHash('sha1').update(videoId).digest('hex').slice(0, 10)}`;
}
