import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CostControlManager } from './costControl';
import {
  CopyrightStatus,
  SourceClassification,
  UpdateChannel,
  validatePublicSourceUrl,
} from './researchEngine';
import {
  buildLessonIdForVideo,
  classifyCpnsVideoTopic,
  FiguralShapeStep,
  resolveQuestionAuthenticityLabel,
  TkpOptionAnalysis,
  verifyLessonCalculations,
  verifyNumericCalculation,
  VideoAnalysisAndLesson,
  VideoQuestionAuthenticity,
  VideoSubtestCategory,
  YOUTUBE_AUTHORITY_DISCLAIMER,
  YOUTUBE_COPYRIGHT_POLICY_NOTE,
} from './youtubeEngine';

export const FREE_TIER_MODEL = 'gemini-4-hydrogen';
export const DEEP_RESEARCH_AGENT = 'deep-research-preview-04-2026';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets pada server.',
      503,
      'API_KEY_MISSING'
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export class GeminiServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function classifyUpstreamError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return new GeminiServiceError(
      'Akses ditolak oleh Gemini API (403/API Key). Pastikan GEMINI_API_KEY di Settings > Secrets valid dan memiliki izin untuk fitur yang diminta.',
      403,
      'PERMISSION_DENIED'
    );
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return new GeminiServiceError(
      'Batas kuota Gemini API sementara tercapai (429). Silakan tunggu sebentar atau cek kuota pada Settings > Secrets.',
      429,
      'RESOURCE_EXHAUSTED'
    );
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return new GeminiServiceError(
      'Model atau sesi interaksi Gemini tidak ditemukan (404).',
      404,
      'NOT_FOUND'
    );
  }
  return new GeminiServiceError(
    `Terjadi kendala saat menghubungi layanan Gemini AI: ${msg}`,
    502,
    'UPSTREAM_ERROR'
  );
}

export interface GeneratedQuestionItem {
  id: string;
  category: 'TWK' | 'TIU' | 'TKP';
  topic: string;
  difficulty: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  correctOption: 'A' | 'B' | 'C' | 'D' | 'E';
  tkpScores?: Record<'A' | 'B' | 'C' | 'D' | 'E', number>;
  explanation: string;
}

export async function generatePracticeQuestions(params: {
  category: 'TWK' | 'TIU' | 'TKP';
  topic: string;
  difficulty: 'Dasar' | 'Standar BKN' | 'HOTS';
  count: number;
}): Promise<{
  questions: GeneratedQuestionItem[];
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();
  const safeCount = Math.min(5, Math.max(1, params.count));

  const tkpInstruction =
    params.category === 'TKP'
      ? 'Untuk kategori TKP, semua opsi A-E bernilai positif dari 1 sampai 5 (skor unik 1,2,3,4,5) dan cantumkan objek tkpScores beserta correctOption (opsi bernilai 5).'
      : 'Untuk kategori TWK/TIU, hanya ada 1 jawaban paling benar (correctOption A/B/C/D/E).';

  const prompt = `Buatlah ${safeCount} soal latihan CPNS SKD terbaru kategori ${params.category} tentang topik "${params.topic}" dengan tingkat kesulitan "${params.difficulty}" dalam Bahasa Indonesia baku sesuai standar BKN. ${tkpInstruction} Sertakan penjelasan langkah-demi-langkah yang ringkas namun jelas pada setiap soal.`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah penyusun soal CPNS SKD BKN profesional. Jawab ringkas, akurat, dan selalu dalam JSON valid sesuai skema.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              question: { type: Type.STRING },
              optionA: { type: Type.STRING },
              optionB: { type: Type.STRING },
              optionC: { type: Type.STRING },
              optionD: { type: Type.STRING },
              optionE: { type: Type.STRING },
              correctOption: { type: Type.STRING },
              scoreA: { type: Type.INTEGER },
              scoreB: { type: Type.INTEGER },
              scoreC: { type: Type.INTEGER },
              scoreD: { type: Type.INTEGER },
              scoreE: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: [
              'topic',
              'question',
              'optionA',
              'optionB',
              'optionC',
              'optionD',
              'optionE',
              'correctOption',
              'explanation',
            ],
          },
        },
      },
    });

    const rawText = (response.text ?? '[]').trim();
    const parsed = JSON.parse(rawText) as Array<{
      topic: string;
      question: string;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      optionE: string;
      correctOption: string;
      scoreA?: number;
      scoreB?: number;
      scoreC?: number;
      scoreD?: number;
      scoreE?: number;
      explanation: string;
    }>;

    const questions: GeneratedQuestionItem[] = parsed.slice(0, safeCount).map((item, idx) => {
      const upperOpt = (item.correctOption || 'A').trim().toUpperCase().slice(0, 1);
      const validOpt = (['A', 'B', 'C', 'D', 'E'].includes(upperOpt) ? upperOpt : 'A') as
        | 'A'
        | 'B'
        | 'C'
        | 'D'
        | 'E';
      return {
        id: `ai-${params.category.toLowerCase()}-${Date.now()}-${idx}`,
        category: params.category,
        topic: item.topic || params.topic,
        difficulty: params.difficulty,
        question: item.question,
        options: {
          A: item.optionA,
          B: item.optionB,
          C: item.optionC,
          D: item.optionD,
          E: item.optionE,
        },
        correctOption: validOpt,
        tkpScores:
          params.category === 'TKP'
            ? {
                A: item.scoreA ?? (validOpt === 'A' ? 5 : 2),
                B: item.scoreB ?? (validOpt === 'B' ? 5 : 3),
                C: item.scoreC ?? (validOpt === 'C' ? 5 : 4),
                D: item.scoreD ?? (validOpt === 'D' ? 5 : 1),
                E: item.scoreE ?? (validOpt === 'E' ? 5 : 2),
              }
            : undefined,
        explanation: item.explanation,
      };
    });

    const inputTokens =
      response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt);
    const outputTokens =
      response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(rawText);

    return { questions, inputTokens, outputTokens };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function explainQuestionStepByStep(params: {
  category: string;
  question: string;
  options: Record<string, string>;
  correctOption: string;
  userOption?: string;
}): Promise<{ explanation: string; inputTokens: number; outputTokens: number }> {
  const ai = getAiClient();
  const optionsText = Object.entries(params.options)
    .map(([k, v]) => `${k}. ${v}`)
    .join('\n');
  const prompt = `Berikan pembahasan langkah-demi-langkah soal CPNS (${params.category}) berikut dalam Bahasa Indonesia:

Soal:
${params.question}

Pilihan:
${optionsText}

Kunci / Opsi Terbaik: ${params.correctOption}
${params.userOption ? `Jawaban Peserta: ${params.userOption}` : ''}

Format pembahasan dalam 3 bagian singkat:
1. Konsep Kunci / Dasar Aturan
2. Langkah Penyelesaian (atau Trik Cepat untuk TIU)
3. Mengapa Opsi ${params.correctOption} Paling Tepat`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah tutor CPNS SKD ahli. Berikan penjelasan langkah-demi-langkah yang terstruktur, padat, dan maksimal 220 kata agar hemat token namun mudah dipahami.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const text = (response.text ?? '').trim();
    return {
      explanation: text,
      inputTokens:
        response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt),
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(text),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function tutorChatTurn(params: {
  message: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  focusCategory?: 'TWK' | 'TIU' | 'TKP' | 'UMUM';
}): Promise<{ reply: string; inputTokens: number; outputTokens: number }> {
  const ai = getAiClient();
  const recentHistory = params.history.slice(-6);
  const transcript = recentHistory
    .map((h) => `${h.role === 'user' ? 'Peserta' : 'Tutor'}: ${h.text}`)
    .join('\n');

  const prompt = transcript
    ? `Konteks percakapan sebelumnya:\n${transcript}\n\nPertanyaan peserta saat ini (${params.focusCategory ?? 'UMUM'}):\n${params.message}`
    : `Pertanyaan peserta (${params.focusCategory ?? 'UMUM'}):\n${params.message}`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah Gemini AI Tutor khusus seleksi CPNS SKD (TWK, TIU, TKP) di Indonesia. Jawab dalam Bahasa Indonesia yang jelas, terstruktur dengan poin atau langkah singkat (maksimal 260 kata), dan fokus pada pemahaman konsep serta strategi menjawab CAT BKN.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const reply = (response.text ?? '').trim();
    return {
      reply,
      inputTokens:
        response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt),
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(reply),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function analyzeDocumentFile(params: {
  fileBuffer: Buffer;
  mimeType: string;
  fileName: string;
  taskType: 'summary' | 'extract' | 'qa';
  question?: string;
}): Promise<{
  analysis: string;
  structuredPoints: Array<{ topic: string; category: string; keyFact: string }>;
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();
  const base64Data = params.fileBuffer.toString('base64');

  const taskInstruction =
    params.taskType === 'summary'
      ? 'Ringkas poin-poin inti dokumen ini untuk persiapan ujian CPNS (TWK/TIU/TKP).'
      : params.taskType === 'extract'
        ? 'Ekstrak data terstruktur, pasal/angka penting, definisi, dan kisi-kisi materi CPNS dari dokumen ini.'
        : `Jawab pertanyaan peserta berikut secara akurat hanya berdasarkan isi dokumen ini: "${params.question || 'Apa poin utama dokumen ini?'}"`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: base64Data,
            },
          },
          {
            text: `Nama berkas: ${params.fileName}\nTugas: ${taskInstruction}\n\nBerikan jawaban terstruktur dalam JSON sesuai skema.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'Anda adalah analis dokumen CPNS. Analisis file yang diunggah secara akurat berdasarkan isi dokumen, gunakan Bahasa Indonesia yang jelas, dan keluarkan JSON sesuai skema.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: {
              type: Type.STRING,
              description: 'Ringkasan atau jawaban lengkap yang merujuk langsung pada isi dokumen.',
            },
            structuredPoints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  category: { type: Type.STRING },
                  keyFact: { type: Type.STRING },
                },
                required: ['topic', 'category', 'keyFact'],
              },
            },
          },
          required: ['analysis', 'structuredPoints'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText) as {
      analysis?: string;
      structuredPoints?: Array<{ topic: string; category: string; keyFact: string }>;
    };

    return {
      analysis: parsed.analysis ?? 'Dokumen berhasil dianalisis.',
      structuredPoints: Array.isArray(parsed.structuredPoints) ? parsed.structuredPoints : [],
      inputTokens:
        response.usageMetadata?.promptTokenCount ??
        Math.ceil(params.fileBuffer.byteLength / 32) + 200,
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ??
        CostControlManager.estimateTokensFromText(rawText),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function startDeepResearch(topic: string): Promise<{ interactionId: string; status: string }> {
  const ai = getAiClient();
  try {
    const interaction = await ai.interactions.create({
      agent: DEEP_RESEARCH_AGENT,
      input: `Lakukan riset mendalam dalam Bahasa Indonesia mengenai topik persiapan seleksi CPNS / regulasi ASN terbaru berikut, sertakan sumber rujukan resmi dan poin ringkas:\n\n${topic}`,
      agent_config: {
        type: 'deep-research',
        thinking_summaries: 'auto',
      },
      background: true,
    });
    return {
      interactionId: interaction.id,
      status: interaction.status ?? 'in_progress',
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function getDeepResearchStatus(interactionId: string): Promise<{
  interactionId: string;
  status: string;
  thoughts: string[];
  searchQueries: string[];
  reportText: string;
  error?: string;
}> {
  const ai = getAiClient();
  try {
    const interaction = await ai.interactions.get(interactionId);
    const thoughts: string[] = [];
    const searchQueries: string[] = [];
    let reportText = '';

    for (const step of interaction.steps ?? []) {
      const s = step as unknown as Record<string, unknown>;
      if (s.type === 'thought' && Array.isArray(s.summary)) {
        const text = (s.summary as Array<{ text?: string }>).map((c) => c.text ?? '').join('');
        if (text) thoughts.push(text);
      } else if (s.type === 'google_search_call' && s.arguments && typeof s.arguments === 'object') {
        const args = s.arguments as { queries?: string[]; query?: string };
        if (Array.isArray(args.queries)) searchQueries.push(...args.queries);
        else if (typeof args.query === 'string') searchQueries.push(args.query);
      } else if (s.type === 'model_output' && Array.isArray(s.content)) {
        for (const c of s.content as Array<{ type?: string; text?: string }>) {
          if (c.type === 'text' && c.text) {
            reportText += c.text;
          }
        }
      }
    }

    return {
      interactionId: interaction.id,
      status: interaction.status ?? 'in_progress',
      thoughts,
      searchQueries,
      reportText,
      error: (interaction as unknown as { error?: string }).error,
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export interface GroundedCandidateItemInput {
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
}

function extractJsonBlock(rawText: string): unknown {
  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fencedMatch ? fencedMatch[1] : rawText).trim();
  const objStart = candidate.indexOf('{');
  const arrStart = candidate.indexOf('[');
  let slice = candidate;
  if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
    const objEnd = candidate.lastIndexOf('}');
    if (objEnd > objStart) slice = candidate.slice(objStart, objEnd + 1);
  } else if (arrStart !== -1) {
    const arrEnd = candidate.lastIndexOf(']');
    if (arrEnd > arrStart) slice = candidate.slice(arrStart, arrEnd + 1);
  }
  return JSON.parse(slice);
}

function normalizeGroundedItems(
  rawItems: unknown,
  defaultChannel: UpdateChannel,
  fallbackUrl: string,
  fallbackTitle: string
): GroundedCandidateItemInput[] {
  if (!Array.isArray(rawItems)) return [];
  const results: GroundedCandidateItemInput[] = [];

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const summary = typeof obj.summary === 'string' ? obj.summary.trim() : '';
    if (!title || !summary) continue;

    const rawUrl = typeof obj.sourceUrl === 'string' ? obj.sourceUrl.trim() : fallbackUrl;
    const urlCheck = validatePublicSourceUrl(rawUrl);
    const safeUrl = urlCheck.valid && urlCheck.normalizedUrl ? urlCheck.normalizedUrl : fallbackUrl;
    if (!validatePublicSourceUrl(safeUrl).valid) continue;

    const rawCategory = typeof obj.category === 'string' ? obj.category.toUpperCase() : 'REGULASI';
    const category = (['TWK', 'TIU', 'TKP', 'REGULASI'].includes(rawCategory)
      ? rawCategory
      : defaultChannel === 'regulation_updates'
        ? 'REGULASI'
        : 'TWK') as 'TWK' | 'TIU' | 'TKP' | 'REGULASI';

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

    const rawCopyright = typeof obj.copyrightStatus === 'string' ? obj.copyrightStatus : undefined;
    const requestedCopyrightStatus = (['public_government', 'open_educational', 'summary_only', 'restricted_confidential'].includes(
      rawCopyright || ''
    )
      ? rawCopyright
      : undefined) as CopyrightStatus | undefined;

    const examYear =
      typeof obj.examinationYear === 'number' && obj.examinationYear >= 2000 && obj.examinationYear <= 2035
        ? Math.floor(obj.examinationYear)
        : null;

    results.push({
      channel: defaultChannel,
      category,
      topic: typeof obj.topic === 'string' && obj.topic.trim() ? obj.topic.trim() : 'Seleksi CPNS SKD',
      title: title.slice(0, 180),
      summary: summary.slice(0, 800),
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
      explanation: typeof obj.explanation === 'string' && obj.explanation.trim() ? obj.explanation.trim() : undefined,
      sourceTitle:
        typeof obj.sourceTitle === 'string' && obj.sourceTitle.trim() ? obj.sourceTitle.trim() : fallbackTitle,
      sourceUrl: safeUrl,
      publicationDate:
        typeof obj.publicationDate === 'string' && obj.publicationDate.trim() ? obj.publicationDate.trim() : null,
      examinationYear: examYear,
      originalPublicationEvidence:
        typeof obj.originalPublicationEvidence === 'string' && obj.originalPublicationEvidence.trim()
          ? obj.originalPublicationEvidence.trim()
          : 'Ditemukan melalui penelusuran Google Search grounding terhadap halaman publik terindeks.',
      requestedCopyrightStatus,
    });
  }
  return results;
}

export async function searchPublicCpnsSources(params: {
  query: string;
  channel: UpdateChannel;
  focusDomains?: string[];
}): Promise<{
  items: GroundedCandidateItemInput[];
  inaccessibleSources: Array<{ url: string; reason: string }>;
  groundingCitations: Array<{ title: string; uri: string }>;
  searchQueries: string[];
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();
  const domainHint =
    params.focusDomains && params.focusDomains.length > 0
      ? params.focusDomains.join(', ')
      : 'bkn.go.id, jdih.menpan.go.id, jdih.bkn.go.id, sscasn.bkn.go.id, cat.bkn.go.id, *.go.id, *.ac.id';

  const channelTask =
    params.channel === 'regulation_updates'
      ? 'Fokus mencari pembaruan regulasi resmi CPNS/CASN, nilai ambang batas, kisi-kisi SKD, dan aturan CAT BKN terbaru.'
      : params.channel === 'historical_published'
        ? 'Fokus mencari publikasi soal latihan historis yang dipublikasikan secara terbuka oleh instansi resmi, perguruan tinggi, atau repositori edukasi publik. JANGAN menyalin penuh koleksi soal komersial berhak cipta; jika situs berhak cipta komersial, set copyrightStatus="summary_only" dan isi ringkasan saja tanpa menyalin teks soal penuh.'
        : 'Berdasarkan hasil pencarian regulasi/kisi-kisi resmi CPNS terbaru dari internet publik, susun maksimal 3 soal latihan CPNS SKD baru (TWK/TIU/TKP) yang orisinal, disertai opsi A-E, kunci jawaban, dan pembahasan. Cantumkan URL sumber kisi-kisi/regulasi yang menjadi dasar penyusunan.';

  const prompt = `Lakukan penelusuran informasi publik terindeks di web untuk persiapan CPNS Indonesia dengan kueri: "${params.query}".
Prioritaskan domain resmi: ${domainHint}.

${channelTask}

ATURAN KEPATUHAN WAJIB:
1. Jangan pernah mengumpulkan atau menyertakan bocoran soal rahasia atau dokumen tidak sah.
2. Jangan pernah menyebut soal dari sumber tidak resmi sebagai "Soal Asli BKN".
3. Jika ada situs target yang tidak dapat diakses, diblokir, atau memerlukan login/berbayar, laporkan jujur dalam "inaccessibleSources" dan jangan mengarang isinya.
4. Sertakan hanya URL yang benar-benar ditemukan melalui alat penelusuran.

Keluarkan HANYA satu blok JSON valid dalam format \`\`\`json ... \`\`\` dengan struktur:
{
  "items": [
    {
      "category": "REGULASI" | "TWK" | "TIU" | "TKP",
      "topic": "string",
      "title": "string",
      "summary": "string ringkas namun informatif",
      "question": "opsional jika tersedia & diizinkan disalin",
      "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
      "correctOption": "A" | "B" | "C" | "D" | "E",
      "explanation": "opsional pembahasan",
      "sourceTitle": "judul halaman/dokumen sumber",
      "sourceUrl": "https://...",
      "publicationDate": "YYYY-MM-DD atau null",
      "examinationYear": 2024 | null,
      "originalPublicationEvidence": "bukti singkat publikasi asal",
      "copyrightStatus": "public_government" | "open_educational" | "summary_only"
    }
  ],
  "inaccessibleSources": [
    { "url": "https://...", "reason": "alasan jujur jika gagal diakses" }
  ]
}`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah mesin riset sumber publik CPNS Indonesia yang jujur, patuh hak cipta, dan hanya melaporkan sumber publik terindeks yang benar-benar dapat diakses.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ googleSearch: {} }, { urlContext: {} }],
      },
    });

    const candidate = response.candidates?.[0];
    const groundingMetadata = candidate?.groundingMetadata as
      | {
          webSearchQueries?: string[];
          groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
        }
      | undefined;

    const groundingCitations = (groundingMetadata?.groundingChunks ?? [])
      .map((chunk) => ({
        title: chunk.web?.title || 'Sumber Publik Terindeks',
        uri: chunk.web?.uri || '',
      }))
      .filter((c) => validatePublicSourceUrl(c.uri).valid);

    const searchQueries = Array.isArray(groundingMetadata?.webSearchQueries)
      ? groundingMetadata!.webSearchQueries
      : [params.query];

    const rawText = (response.text ?? '').trim();
    let parsedObj: { items?: unknown; inaccessibleSources?: unknown } = {};
    try {
      const extracted = extractJsonBlock(rawText);
      if (extracted && typeof extracted === 'object' && !Array.isArray(extracted)) {
        parsedObj = extracted as { items?: unknown; inaccessibleSources?: unknown };
      } else if (Array.isArray(extracted)) {
        parsedObj = { items: extracted };
      }
    } catch {
      parsedObj = {};
    }

    const fallbackUrl = groundingCitations[0]?.uri || 'https://www.bkn.go.id/';
    const fallbackTitle = groundingCitations[0]?.title || 'Sumber Publik Terindeks';
    let items = normalizeGroundedItems(parsedObj.items, params.channel, fallbackUrl, fallbackTitle);

    // If grounding returned citations but model prose wasn't strict JSON, capture safe summary metadata
    if (items.length === 0 && groundingCitations.length > 0 && rawText.length > 20) {
      items = groundingCitations.slice(0, 2).map((cite) => ({
        channel: params.channel,
        category: params.channel === 'regulation_updates' ? 'REGULASI' : 'TWK',
        topic: params.query.slice(0, 80),
        title: cite.title,
        summary: rawText.slice(0, 420),
        sourceTitle: cite.title,
        sourceUrl: cite.uri,
        publicationDate: null,
        examinationYear: null,
        originalPublicationEvidence: 'Tercatat dalam metadata sitasi Google Search grounding.',
        requestedCopyrightStatus: 'summary_only',
      }));
    }

    const inaccessibleSources = Array.isArray(parsedObj.inaccessibleSources)
      ? (parsedObj.inaccessibleSources as Array<{ url?: string; reason?: string }>)
          .filter((s) => typeof s?.url === 'string' && typeof s?.reason === 'string')
          .map((s) => ({ url: s.url!, reason: s.reason! }))
      : [];

    return {
      items,
      inaccessibleSources,
      groundingCitations,
      searchQueries,
      inputTokens:
        response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt),
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(rawText),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function refreshMonitoredSourceWithUrlContext(source: {
  title: string;
  url: string;
  classification: SourceClassification;
}): Promise<{
  accessible: boolean;
  accessNote: string;
  items: GroundedCandidateItemInput[];
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();

  const prompt = `Periksa halaman web publik berikut secara langsung menggunakan URL Context:
URL: ${source.url}
Nama Sumber: ${source.title}

Tugas:
1. Laporkan secara jujur apakah URL tersebut berhasil diakses atau mengalami kendala (misalnya gagal dimuat, timeout, diblokir bot/403, atau kosong).
2. Jika berhasil diakses, ekstrak maksimal 3 pembaruan regulasi CPNS/CASN, pengumuman SSCASN/BKN, atau informasi publik edukatif yang relevan. Jika situs berhak cipta komersial, gunakan copyrightStatus="summary_only" dan isi ringkasan saja.

Keluarkan HANYA satu blok JSON valid dalam \`\`\`json ... \`\`\`:
{
  "accessible": true | false,
  "accessNote": "keterangan jujur status akses halaman",
  "items": [
    {
      "channel": "regulation_updates" | "historical_published",
      "category": "REGULASI" | "TWK" | "TIU" | "TKP",
      "topic": "string",
      "title": "string",
      "summary": "string",
      "sourceTitle": "${source.title}",
      "sourceUrl": "${source.url}",
      "publicationDate": "YYYY-MM-DD atau null",
      "examinationYear": 2024 | null,
      "originalPublicationEvidence": "bukti publikasi pada halaman sumber",
      "copyrightStatus": "public_government" | "open_educational" | "summary_only"
    }
  ]
}`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah pemeriksa pembaruan portal resmi CPNS. Jangan pernah mengarang isi halaman jika URL tidak dapat diakses.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ urlContext: {} }, { googleSearch: {} }],
      },
    });

    const candidate = response.candidates?.[0] as
      | {
          urlContextMetadata?: {
            urlMetadata?: Array<{ retrievedUrl?: string; urlRetrievalStatus?: string }>;
          };
        }
      | undefined;

    const urlMetaList = candidate?.urlContextMetadata?.urlMetadata ?? [];
    const failedUrlMeta = urlMetaList.find(
      (m) =>
        m.urlRetrievalStatus &&
        !m.urlRetrievalStatus.includes('SUCCESS') &&
        !m.urlRetrievalStatus.includes('OK')
    );

    const rawText = (response.text ?? '').trim();
    let parsed: { accessible?: boolean; accessNote?: string; items?: unknown } = {};
    try {
      const extracted = extractJsonBlock(rawText);
      if (extracted && typeof extracted === 'object' && !Array.isArray(extracted)) {
        parsed = extracted as { accessible?: boolean; accessNote?: string; items?: unknown };
      }
    } catch {
      parsed = {};
    }

    const accessible = failedUrlMeta ? false : parsed.accessible !== false;
    const accessNote = failedUrlMeta
      ? `URL tidak dapat diakses langsung oleh URL Context (${failedUrlMeta.urlRetrievalStatus}).`
      : typeof parsed.accessNote === 'string' && parsed.accessNote.trim()
        ? parsed.accessNote.trim()
        : accessible
          ? 'Halaman sumber publik berhasil diakses dan diperiksa.'
          : 'Sumber tidak dapat diakses atau tidak menampilkan konten publik.';

    const items = accessible
      ? normalizeGroundedItems(parsed.items, 'regulation_updates', source.url, source.title).map((item) => ({
          ...item,
          sourceClassification: source.classification,
        }))
      : [];

    return {
      accessible,
      accessNote,
      items,
      inputTokens:
        response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt),
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(rawText),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function extractUpdatesFromUploadedDocument(params: {
  fileBuffer: Buffer;
  mimeType: string;
  fileName: string;
  channel: UpdateChannel;
  sourceUrl?: string;
}): Promise<{
  items: GroundedCandidateItemInput[];
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();
  const base64Data = params.fileBuffer.toString('base64');

  const safeUrl =
    params.sourceUrl && validatePublicSourceUrl(params.sourceUrl).valid
      ? validatePublicSourceUrl(params.sourceUrl).normalizedUrl!
      : `Dokumen Unggahan Admin: ${params.fileName}`;

  try {
    const response = await ai.models.generateContent({
      model: FREE_TIER_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType,
              data: base64Data,
            },
          },
          {
            text: `Ekstrak maksimal 5 entri untuk Pusat Pembaruan Soal (saluran: ${params.channel}) dari dokumen "${params.fileName}".
Jika dokumen berupa regulasi/kebijakan, gunakan category "REGULASI" dan isi summary. Jika dokumen berisi soal latihan publik atau materi soal yang dapat diadaptasi, ekstrak topic, title, summary, serta question/options/correctOption/explanation bila diizinkan. Jangan menyalin materi rahasia/bocoran.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'Anda mengekstrak materi dan soal CPNS dari dokumen yang diunggah administrator untuk ditinjau sebelum diterbitkan. Keluarkan JSON valid sesuai skema.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              topic: { type: Type.STRING },
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              question: { type: Type.STRING },
              optionA: { type: Type.STRING },
              optionB: { type: Type.STRING },
              optionC: { type: Type.STRING },
              optionD: { type: Type.STRING },
              optionE: { type: Type.STRING },
              correctOption: { type: Type.STRING },
              explanation: { type: Type.STRING },
              publicationDate: { type: Type.STRING },
              examinationYear: { type: Type.INTEGER },
              originalPublicationEvidence: { type: Type.STRING },
            },
            required: ['category', 'topic', 'title', 'summary', 'originalPublicationEvidence'],
          },
        },
      },
    });

    const rawText = (response.text ?? '[]').trim();
    const parsed = JSON.parse(rawText) as Array<Record<string, unknown>>;

    const items: GroundedCandidateItemInput[] = parsed.slice(0, 5).map((obj) => {
      const cat = String(obj.category || 'REGULASI').toUpperCase();
      const validCat = (['TWK', 'TIU', 'TKP', 'REGULASI'].includes(cat) ? cat : 'REGULASI') as
        | 'TWK'
        | 'TIU'
        | 'TKP'
        | 'REGULASI';
      const hasOpts =
        typeof obj.optionA === 'string' &&
        typeof obj.optionB === 'string' &&
        typeof obj.optionC === 'string' &&
        typeof obj.optionD === 'string' &&
        typeof obj.optionE === 'string';
      const rawCorrect = String(obj.correctOption || '').trim().toUpperCase().slice(0, 1);

      return {
        channel: params.channel,
        category: validCat,
        topic: String(obj.topic || 'Dokumen Unggahan Admin'),
        title: String(obj.title || params.fileName),
        summary: String(obj.summary || ''),
        question: typeof obj.question === 'string' && obj.question.trim() ? obj.question.trim() : undefined,
        options: hasOpts
          ? {
              A: String(obj.optionA),
              B: String(obj.optionB),
              C: String(obj.optionC),
              D: String(obj.optionD),
              E: String(obj.optionE),
            }
          : undefined,
        correctOption: ['A', 'B', 'C', 'D', 'E'].includes(rawCorrect)
          ? (rawCorrect as 'A' | 'B' | 'C' | 'D' | 'E')
          : undefined,
        explanation: typeof obj.explanation === 'string' ? obj.explanation : undefined,
        sourceTitle: `Dokumen Admin: ${params.fileName}`,
        sourceUrl: safeUrl,
        publicationDate: typeof obj.publicationDate === 'string' && obj.publicationDate.trim() ? obj.publicationDate.trim() : null,
        examinationYear: typeof obj.examinationYear === 'number' ? obj.examinationYear : null,
        originalPublicationEvidence: String(
          obj.originalPublicationEvidence || `Diunggah langsung oleh administrator melalui berkas ${params.fileName}.`
        ),
        sourceClassification: params.sourceUrl ? undefined : 'uploaded_document',
        requestedCopyrightStatus: params.sourceUrl ? undefined : 'open_educational',
      };
    });

    return {
      items,
      inputTokens:
        response.usageMetadata?.promptTokenCount ?? Math.ceil(params.fileBuffer.byteLength / 32) + 200,
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(rawText),
    };
  } catch (err) {
    throw classifyUpstreamError(err);
  }
}

export async function analyzeYouTubeVideoAndCreateLesson(params: {
  videoId: string;
  videoUrl: string;
  videoTitle?: string;
  channelName?: string;
  channelId?: string;
  channelUrl?: string;
  publicationDate?: string;
  preferredCategory?: VideoSubtestCategory;
  focusTopic?: string;
}): Promise<{
  lesson: VideoAnalysisAndLesson;
  inputTokens: number;
  outputTokens: number;
}> {
  const ai = getAiClient();
  const todayIso = new Date().toISOString().slice(0, 10);
  const guessedTopic = classifyCpnsVideoTopic(
    `${params.videoTitle ?? ''} ${params.focusTopic ?? ''}`
  );
  const category = params.preferredCategory ?? guessedTopic.category;

  const prompt = `Analisis video edukasi YouTube publik berikut untuk persiapan CPNS SKD Indonesia dan ubah menjadi modul pembelajaran Bahasa Indonesia baku yang ORISINAL:

URL Video: ${params.videoUrl}
Judul Referensi: ${params.videoTitle || 'Deteksi dari video'}
Channel: ${params.channelName || 'Channel Edukasi CPNS'}
Tanggal Publikasi: ${params.publicationDate || 'Deteksi jika tersedia'}
Fokus Kategori: ${category}
${params.focusTopic ? `Fokus Topik Peserta: ${params.focusTopic}` : ''}

ATURAN KETAT:
1. Video kreator YouTube hanyalah referensi belajar tambahan, BUKAN otoritas resmi BKN.
2. JANGAN menyalin transkrip penuh video atau menyalin koleksi soal komersial berhak cipta. Susun penjelasan dengan kata-kata Anda sendiri yang orisinal.
3. JANGAN pernah menyebut soal dari video kreator atau soal AI sebagai "Soal Asli BKN". Gunakan authenticityType: "ai_original" untuk soal baru Anda atau "creator_discussed" jika merujuk tipe soal yang dibahas kreator.
4. Jika video bersifat privat, khusus anggota (members-only), atau tidak dapat diakses/dipahami, kembalikan {"accessible": false, "accessError": "alasan jujur"} tanpa mengarang isi video.
5. Untuk TIU numerik, sertakan "mathChecks" berisi array {"expression": "ekspresi aritmatika valid hanya angka dan + - * / ^ ( )", "claimedResult": angka} dan verifikasi perhitungannya.
6. Untuk TWK, tautkan dengan regulasi resmi (UUD 1945, UU, atau KepmenPAN-RB).
7. Untuk TKP, analisis kelima opsi A-E (skor 1-5), makna perilaku, serta konsekuensinya.

Keluarkan HANYA satu blok JSON valid dalam \`\`\`json ... \`\`\` sesuai struktur:
{
  "accessible": true,
  "category": "TWK" | "TIU" | "TKP",
  "analysis": {
    "videoTitle": "judul video",
    "channelName": "nama channel",
    "publicationDate": "YYYY-MM-DD",
    "mainSubject": "TWK / TIU / TKP ...",
    "specificTopic": "topik spesifik",
    "importantConcepts": ["konsep 1", "konsep 2"],
    "formulasOrPrinciples": ["rumus atau prinsip 1"],
    "explanationMethods": ["metode penjelasan video"],
    "relevantTimestamps": [
      { "timestamp": "01:15", "topic": "topik segmen", "summary": "ringkasan 1 kalimat orisinal" }
    ],
    "exampleProblemTypes": ["tipe soal yang dibahas"],
    "commonMistakes": ["kesalahan umum peserta"],
    "recommendedExercises": ["saran latihan lanjutan"]
  },
  "lesson": {
    "learningObjectives": ["A. tujuan 1", "A. tujuan 2"],
    "introduction": "B. pengantar topik",
    "detailedConceptExplanation": "C. penjelasan konsep mendalam dalam Bahasa Indonesia orisinal",
    "stepByStepSolving": ["D. langkah 1", "D. langkah 2", "D. langkah 3"],
    "formulasAndPrinciples": [
      { "name": "E. nama rumus/prinsip", "expression": "rumus", "whyUsed": "mengapa rumus digunakan" }
    ],
    "shortcutsAndTechniques": ["F. trik cepat dan teknik penyelesaian"],
    "commonMistakes": ["G. kesalahan yang sering dilakukan peserta"],
    "workedExamples": [
      {
        "title": "H. Contoh Terbimbing",
        "problemSummary": "ringkasan soal contoh orisinal",
        "steps": ["langkah 1", "langkah 2"],
        "intermediateResults": ["hasil antara 1"],
        "alternativeMethod": "metode penyelesaian alternatif",
        "shortcutTechnique": "cara cepat menghemat waktu",
        "finalAnswer": "jawaban akhir",
        "mathChecks": [{ "expression": "2 * 5 + 10", "claimedResult": 20 }]
      }
    ],
    "originalPracticeQuestions": [
      {
        "topic": "topik soal",
        "question": "I. soal latihan orisinal baru",
        "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
        "answerKey": "A" | "B" | "C" | "D" | "E",
        "tkpScores": { "A": 5, "B": 4, "C": 3, "D": 2, "E": 1 },
        "detailedExplanation": "K. penjelasan lengkap mengapa jawaban benar dan opsi lain salah",
        "authenticityType": "ai_original",
        "mathChecks": [{ "expression": "100 / 4", "claimedResult": 25 }]
      }
    ],
    "additionalExercises": [
      {
        "prompt": "L. soal/tugas latihan tambahan",
        "targetSkill": "keterampilan target",
        "hint": "petunjuk pengerjaan",
        "answerGuidance": "panduan jawaban"
      }
    ]
  },
  "specializedTwk": {
    "constitutionalConcept": "konsep konstitusi/kebangsaan jika TWK",
    "officialRegulationConnection": "kaitan pasal UUD 1945 / UU / KepmenPAN-RB",
    "practicalExamples": ["contoh praktis ASN"],
    "authoritativeReferences": [{ "title": "JDIH BKN / KemenPAN-RB", "url": "https://jdih.bkn.go.id/" }]
  },
  "specializedTiu": {
    "subType": "numerical" | "verbal" | "figural",
    "numericalVerificationSummary": "ringkasan verifikasi hitungan jika numerik",
    "verbalLogicalStructure": {
      "majorPremise": "premis mayor jika verbal",
      "minorPremise": "premis minor jika verbal",
      "validConclusion": "kesimpulan sah",
      "eliminationRules": ["aturan eliminasi opsi"]
    },
    "figuralTransformationGuide": ["panduan pola figural langkah demi langkah jika figural"]
  },
  "specializedTkp": {
    "workplaceScenario": "skenario tempat kerja jika TKP",
    "behavioralCompetencies": ["kompetensi perilaku ASN"],
    "optionAnalyses": [
      { "option": "A", "score": 5, "summary": "...", "behavioralMeaning": "...", "consequence": "..." },
      { "option": "B", "score": 4, "summary": "...", "behavioralMeaning": "...", "consequence": "..." },
      { "option": "C", "score": 3, "summary": "...", "behavioralMeaning": "...", "consequence": "..." },
      { "option": "D", "score": 2, "summary": "...", "behavioralMeaning": "...", "consequence": "..." },
      { "option": "E", "score": 1, "summary": "...", "behavioralMeaning": "...", "consequence": "..." }
    ],
    "professionalDecisionRationale": "alasan pengambilan keputusan profesional ASN",
    "verifiedRubricNote": "catatan rubrik skor 1-5 TKP"
  }
}`;

  const videoParts = [
    {
      fileData: {
        fileUri: params.videoUrl,
      },
    },
    { text: prompt },
  ];

  let response;
  let agenticUsed = false;

  try {
    // Attempt agentic video processing with codeExecution when supported by model/config
    try {
      response = await ai.models.generateContent({
        model: FREE_TIER_MODEL,
        contents: { parts: videoParts },
        config: {
          systemInstruction:
            'Anda adalah analis video pembelajaran CPNS dan dosen penyusun modul SKD. Analisis video YouTube secara jujur dan keluarkan modul orisinal Bahasa Indonesia dalam format JSON.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          tools: [{ codeExecution: {} }],
        },
      });
      agenticUsed = true;
    } catch (firstErr) {
      const errMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      // Fallback cleanly to standard video fileData call if codeExecution + fileData returns 400 on this endpoint
      if (errMsg.includes('400') || errMsg.includes('INVALID_ARGUMENT') || errMsg.includes('not supported')) {
        response = await ai.models.generateContent({
          model: FREE_TIER_MODEL,
          contents: { parts: videoParts },
          config: {
            systemInstruction:
              'Anda adalah analis video pembelajaran CPNS dan dosen penyusun modul SKD. Analisis video YouTube secara jujur dan keluarkan modul orisinal Bahasa Indonesia dalam format JSON.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        agenticUsed = false;
      } else {
        throw firstErr;
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('private') || msg.includes('unavailable') || msg.includes('unaccessible')) {
      throw new GeminiServiceError(
        'Video YouTube tersebut bersifat privat, khusus anggota, atau tidak dapat diakses secara publik.',
        422,
        'VIDEO_INACCESSIBLE'
      );
    }
    throw classifyUpstreamError(err);
  }

  const rawText = (response.text ?? '').trim();
  let parsed: Record<string, unknown> = {};
  try {
    const block = extractJsonBlock(rawText);
    if (block && typeof block === 'object' && !Array.isArray(block)) {
      parsed = block as Record<string, unknown>;
    }
  } catch {
    throw new GeminiServiceError(
      'Model gagal menghasilkan struktur analisis video JSON yang lengkap. Silakan coba lagi.',
      502,
      'INVALID_VIDEO_JSON'
    );
  }

  if (parsed.accessible === false) {
    throw new GeminiServiceError(
      typeof parsed.accessError === 'string' && parsed.accessError.trim()
        ? parsed.accessError.trim()
        : 'Video tidak dapat diakses secara publik untuk dianalisis.',
      422,
      'VIDEO_INACCESSIBLE'
    );
  }

  const rawCat = typeof parsed.category === 'string' ? parsed.category.toUpperCase() : category;
  const resolvedCategory: VideoSubtestCategory = (['TWK', 'TIU', 'TKP'].includes(rawCat)
    ? rawCat
    : category) as VideoSubtestCategory;

  const aObj = (parsed.analysis && typeof parsed.analysis === 'object' ? parsed.analysis : {}) as Record<string, unknown>;
  const lObj = (parsed.lesson && typeof parsed.lesson === 'object' ? parsed.lesson : {}) as Record<string, unknown>;

  const toStrArr = (val: unknown, fallback: string[]): string[] =>
    Array.isArray(val) && val.length > 0
      ? val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : fallback;

  const rawTimestamps = Array.isArray(aObj.relevantTimestamps) ? aObj.relevantTimestamps : [];
  const relevantTimestamps =
    rawTimestamps.length > 0
      ? rawTimestamps
          .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
          .map((t) => ({
            timestamp: typeof t.timestamp === 'string' ? t.timestamp : '00:00',
            topic: typeof t.topic === 'string' ? t.topic : 'Segmen Utama',
            summary: typeof t.summary === 'string' ? t.summary : 'Pembahasan materi inti.',
          }))
      : [{ timestamp: '00:00', topic: 'Pembahasan Utama', summary: 'Ringkasan konsep inti video.' }];

  const rawFormulas = Array.isArray(lObj.formulasAndPrinciples) ? lObj.formulasAndPrinciples : [];
  const formulasAndPrinciples =
    rawFormulas.length > 0
      ? rawFormulas
          .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
          .map((f) => ({
            name: typeof f.name === 'string' ? f.name : 'Prinsip Kunci',
            expression: typeof f.expression === 'string' ? f.expression : '-',
            whyUsed: typeof f.whyUsed === 'string' ? f.whyUsed : 'Mempercepat ketepatan analisis soal SKD.',
          }))
      : [
          {
            name: 'Prinsip Pemetaan Konsep SKD',
            expression: 'Identifikasi Kata Kunci -> Terapkan Aturan -> Eliminasi Pengecoh',
            whyUsed: 'Menjaga akurasi jawaban di bawah batas waktu CAT BKN.',
          },
        ];

  const rawWorked = Array.isArray(lObj.workedExamples) ? lObj.workedExamples : [];
  const workedExamples =
    rawWorked.length > 0
      ? rawWorked
          .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
          .map((w, idx) => {
            const rawMath = Array.isArray(w.mathChecks) ? w.mathChecks : [];
            const mathChecks = rawMath
              .filter((m): m is { expression?: string; claimedResult?: number } => Boolean(m && typeof m === 'object'))
              .filter((m) => typeof m.expression === 'string' && typeof m.claimedResult === 'number')
              .map((m) => verifyNumericCalculation(m.expression!, m.claimedResult!));
            return {
              title: typeof w.title === 'string' ? w.title : `Contoh Terbimbing ${idx + 1}`,
              problemSummary: typeof w.problemSummary === 'string' ? w.problemSummary : 'Studi kasus penerapan konsep.',
              steps: toStrArr(w.steps, ['Analisis informasi soal dan terapkan konsep inti.']),
              intermediateResults: toStrArr(w.intermediateResults, ['Langkah antara teridentifikasi.']),
              alternativeMethod:
                typeof w.alternativeMethod === 'string'
                  ? w.alternativeMethod
                  : 'Gunakan eliminasi opsi secara bertahap untuk memastikan konsistensi.',
              shortcutTechnique:
                typeof w.shortcutTechnique === 'string'
                  ? w.shortcutTechnique
                  : 'Fokus pada kata kunci atau penyederhanaan pola terlebih dahulu.',
              finalAnswer: typeof w.finalAnswer === 'string' ? w.finalAnswer : 'Lihat langkah penyelesaian.',
              mathChecks: mathChecks.length > 0 ? mathChecks : undefined,
              figuralSteps: Array.isArray(w.figuralSteps) ? (w.figuralSteps as FiguralShapeStep[]) : undefined,
            };
          })
      : [
          {
            title: 'Contoh Terbimbing Penerapan Konsep',
            problemSummary: `Penerapan konsep ${typeof aObj.specificTopic === 'string' ? aObj.specificTopic : resolvedCategory}.`,
            steps: ['Identifikasi inti pertanyaan.', 'Terapkan prinsip utama.', 'Verifikasi pilihan paling tepat.'],
            intermediateResults: ['Premis dan aturan kunci terverifikasi.'],
            alternativeMethod: 'Uji balik kesesuaian setiap opsi terhadap aturan dasar.',
            shortcutTechnique: 'Eliminasi opsi yang bertentangan langsung dengan prinsip inti.',
            finalAnswer: 'Sesuai analisis langkah di atas.',
          },
        ];

  const rawQuestions = Array.isArray(lObj.originalPracticeQuestions) ? lObj.originalPracticeQuestions : [];
  const originalPracticeQuestions =
    rawQuestions.length > 0
      ? rawQuestions
          .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
          .slice(0, 3)
          .map((q, idx) => {
            const opts = (q.options && typeof q.options === 'object' ? q.options : {}) as Record<string, unknown>;
            const rawAns = String(q.answerKey || 'A').trim().toUpperCase().slice(0, 1);
            const answerKey = (['A', 'B', 'C', 'D', 'E'].includes(rawAns) ? rawAns : 'A') as
              | 'A'
              | 'B'
              | 'C'
              | 'D'
              | 'E';
            const rawAuth = String(q.authenticityType || 'ai_original') as VideoQuestionAuthenticity;
            const authenticityType: VideoQuestionAuthenticity =
              rawAuth === 'creator_discussed' || rawAuth === 'historical_publisher' ? rawAuth : 'ai_original';
            const rawMath = Array.isArray(q.mathChecks) ? q.mathChecks : [];
            const mathChecks = rawMath
              .filter((m): m is { expression?: string; claimedResult?: number } => Boolean(m && typeof m === 'object'))
              .filter((m) => typeof m.expression === 'string' && typeof m.claimedResult === 'number')
              .map((m) => verifyNumericCalculation(m.expression!, m.claimedResult!));

            const tkpRaw = q.tkpScores && typeof q.tkpScores === 'object' ? (q.tkpScores as Record<string, unknown>) : null;
            return {
              id: `vprac-${params.videoId}-${idx + 1}`,
              category: resolvedCategory,
              topic: typeof q.topic === 'string' ? q.topic : guessedTopic.matchedTopics[0],
              question: typeof q.question === 'string' ? q.question : 'Soal latihan orisinal berdasarkan konsep video.',
              options: {
                A: typeof opts.A === 'string' ? opts.A : 'Opsi A',
                B: typeof opts.B === 'string' ? opts.B : 'Opsi B',
                C: typeof opts.C === 'string' ? opts.C : 'Opsi C',
                D: typeof opts.D === 'string' ? opts.D : 'Opsi D',
                E: typeof opts.E === 'string' ? opts.E : 'Opsi E',
              },
              answerKey,
              tkpScores:
                resolvedCategory === 'TKP' && tkpRaw
                  ? {
                      A: Number(tkpRaw.A ?? (answerKey === 'A' ? 5 : 2)),
                      B: Number(tkpRaw.B ?? (answerKey === 'B' ? 5 : 3)),
                      C: Number(tkpRaw.C ?? (answerKey === 'C' ? 5 : 4)),
                      D: Number(tkpRaw.D ?? (answerKey === 'D' ? 5 : 1)),
                      E: Number(tkpRaw.E ?? (answerKey === 'E' ? 5 : 2)),
                    }
                  : undefined,
              detailedExplanation:
                typeof q.detailedExplanation === 'string'
                  ? q.detailedExplanation
                  : `Opsi ${answerKey} paling sesuai dengan prinsip materi ini.`,
              authenticityType,
              authenticityLabel: resolveQuestionAuthenticityLabel(authenticityType),
              mathChecks: mathChecks.length > 0 ? mathChecks : undefined,
            };
          })
      : [];

  const rawAdditional = Array.isArray(lObj.additionalExercises) ? lObj.additionalExercises : [];
  const additionalExercises =
    rawAdditional.length > 0
      ? rawAdditional
          .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
          .map((e) => ({
            prompt: typeof e.prompt === 'string' ? e.prompt : 'Kerjakan latihan mandiri lanjutan.',
            targetSkill: typeof e.targetSkill === 'string' ? e.targetSkill : resolvedCategory,
            hint: typeof e.hint === 'string' ? e.hint : 'Terapkan konsep inti materi.',
            answerGuidance: typeof e.answerGuidance === 'string' ? e.answerGuidance : 'Periksa konsistensi hasil.',
          }))
      : [
          {
            prompt: `Buat ringkasan 3 poin dan selesaikan 2 soal sejenis tentang ${typeof aObj.specificTopic === 'string' ? aObj.specificTopic : resolvedCategory}.`,
            targetSkill: 'Pemantapan Konsep Mandiri',
            hint: 'Gunakan rumus dan teknik eliminasi dari bagian E dan F.',
            answerGuidance: 'Cocokkan jawaban dengan pembahasan langkah demi langkah.',
          },
        ];

  const resolvedTitle =
    (typeof aObj.videoTitle === 'string' && aObj.videoTitle.trim()) ||
    params.videoTitle ||
    `Video Pembelajaran ${resolvedCategory}`;
  const resolvedChannelName =
    (typeof aObj.channelName === 'string' && aObj.channelName.trim()) ||
    params.channelName ||
    'Channel Edukasi CPNS';
  const resolvedPubDate =
    (typeof aObj.publicationDate === 'string' && aObj.publicationDate.trim()) ||
    params.publicationDate ||
    todayIso;

  const rawTwk = parsed.specializedTwk && typeof parsed.specializedTwk === 'object' ? (parsed.specializedTwk as Record<string, unknown>) : null;
  const rawTiu = parsed.specializedTiu && typeof parsed.specializedTiu === 'object' ? (parsed.specializedTiu as Record<string, unknown>) : null;
  const rawTkp = parsed.specializedTkp && typeof parsed.specializedTkp === 'object' ? (parsed.specializedTkp as Record<string, unknown>) : null;

  const constructed: VideoAnalysisAndLesson = {
    id: buildLessonIdForVideo(params.videoId),
    category: resolvedCategory,
    isSeededReference: false,
    analysis: {
      videoTitle: resolvedTitle,
      channelName: resolvedChannelName,
      channelId: params.channelId || 'public-youtube',
      channelUrl: params.channelUrl || params.videoUrl,
      videoUrl: params.videoUrl,
      videoId: params.videoId,
      publicationDate: resolvedPubDate,
      analysisDate: todayIso,
      mainSubject: typeof aObj.mainSubject === 'string' ? aObj.mainSubject : `Materi SKD ${resolvedCategory}`,
      specificTopic: typeof aObj.specificTopic === 'string' ? aObj.specificTopic : guessedTopic.matchedTopics[0],
      importantConcepts: toStrArr(aObj.importantConcepts, ['Pemahaman konsep inti dan strategi eliminasi.']),
      formulasOrPrinciples: toStrArr(aObj.formulasOrPrinciples, ['Prinsip penyelesaian terstruktur SKD BKN.']),
      explanationMethods: toStrArr(aObj.explanationMethods, ['Penjelasan langkah demi langkah dan studi kasus.']),
      relevantTimestamps,
      exampleProblemTypes: toStrArr(aObj.exampleProblemTypes, [`Tipe soal ${resolvedCategory} standar CAT.`]),
      commonMistakes: toStrArr(aObj.commonMistakes, ['Kurang teliti membaca syarat soal.']),
      recommendedExercises: toStrArr(aObj.recommendedExercises, ['Latihan soal berwaktu sesuai standar CAT.']),
    },
    lesson: {
      learningObjectives: toStrArr(lObj.learningObjectives, [`Menguasai topik ${resolvedCategory} dari referensi video.`]),
      introduction:
        typeof lObj.introduction === 'string' && lObj.introduction.trim()
          ? lObj.introduction
          : `Pengantar materi ${resolvedCategory} yang dirangkum secara orisinal dari video ${resolvedTitle}.`,
      detailedConceptExplanation:
        typeof lObj.detailedConceptExplanation === 'string' && lObj.detailedConceptExplanation.trim()
          ? lObj.detailedConceptExplanation
          : 'Penjelasan konsep inti disusun ulang agar mudah dipahami peserta CPNS.',
      stepByStepSolving: toStrArr(lObj.stepByStepSolving, ['Identifikasi data kunci.', 'Terapkan konsep utama.', 'Tentukan pilihan terbaik.']),
      formulasAndPrinciples,
      shortcutsAndTechniques: toStrArr(lObj.shortcutsAndTechniques, ['Sederhanakan informasi sebelum menghitung atau menyimpulkan.']),
      commonMistakes: toStrArr(lObj.commonMistakes, ['Terburu-buru memilih opsi pengecoh tanpa verifikasi ulang.']),
      workedExamples,
      originalPracticeQuestions,
      additionalExercises,
    },
    specializedTwk:
      resolvedCategory === 'TWK' && rawTwk
        ? {
            constitutionalConcept:
              typeof rawTwk.constitutionalConcept === 'string'
                ? rawTwk.constitutionalConcept
                : 'Keterkaitan konsep kebangsaan dengan konstitusi dan etika ASN.',
            officialRegulationConnection:
              typeof rawTwk.officialRegulationConnection === 'string'
                ? rawTwk.officialRegulationConnection
                : 'UUD NRI Tahun 1945 dan UU Nomor 20 Tahun 2023 tentang ASN.',
            practicalExamples: toStrArr(rawTwk.practicalExamples, ['Penerapan dalam pelayanan publik sehari-hari.']),
            authoritativeReferences:
              Array.isArray(rawTwk.authoritativeReferences) && rawTwk.authoritativeReferences.length > 0
                ? (rawTwk.authoritativeReferences as Array<{ title: string; url: string }>)
                : [{ title: 'JDIH BKN', url: 'https://jdih.bkn.go.id/' }],
          }
        : undefined,
    specializedTiu:
      resolvedCategory === 'TIU'
        ? {
            subType:
              rawTiu && ['numerical', 'verbal', 'figural'].includes(String(rawTiu.subType))
                ? (String(rawTiu.subType) as 'numerical' | 'verbal' | 'figural')
                : 'numerical',
            numericalVerificationSummary:
              rawTiu && typeof rawTiu.numericalVerificationSummary === 'string'
                ? rawTiu.numericalVerificationSummary
                : 'Perhitungan numerik diverifikasi menggunakan pengecekan ekspresi programatik.',
            verbalLogicalStructure:
              rawTiu?.verbalLogicalStructure && typeof rawTiu.verbalLogicalStructure === 'object'
                ? (rawTiu.verbalLogicalStructure as {
                    majorPremise: string;
                    minorPremise: string;
                    validConclusion: string;
                    eliminationRules: string[];
                  })
                : undefined,
            figuralTransformationGuide: Array.isArray(rawTiu?.figuralTransformationGuide)
              ? (rawTiu!.figuralTransformationGuide as string[])
              : undefined,
          }
        : undefined,
    specializedTkp:
      resolvedCategory === 'TKP' && rawTkp
        ? {
            workplaceScenario:
              typeof rawTkp.workplaceScenario === 'string'
                ? rawTkp.workplaceScenario
                : 'Skenario dilema pelayanan publik dan profesionalisme ASN.',
            behavioralCompetencies: toStrArr(rawTkp.behavioralCompetencies, ['Pelayanan Publik', 'Profesionalisme']),
            optionAnalyses: Array.isArray(rawTkp.optionAnalyses)
              ? (rawTkp.optionAnalyses as TkpOptionAnalysis[])
              : [],
            professionalDecisionRationale:
              typeof rawTkp.professionalDecisionRationale === 'string'
                ? rawTkp.professionalDecisionRationale
                : 'Mengutamakan solusi cepat yang tetap patuh SOP dan berorientasi kepuasan publik.',
            verifiedRubricNote:
              typeof rawTkp.verifiedRubricNote === 'string'
                ? rawTkp.verifiedRubricNote
                : 'Mengacu pada pembobotan TKP skala 1–5 CAT BKN.',
          }
        : undefined,
    sourceAttribution: {
      channelName: resolvedChannelName,
      channelId: params.channelId || 'public-youtube',
      videoTitle: resolvedTitle,
      videoUrl: params.videoUrl,
      relevantTimestamps: relevantTimestamps.map((t) => `${t.timestamp} — ${t.topic}`),
      publicationDate: resolvedPubDate,
      analysisDate: todayIso,
      authorityDisclaimer: YOUTUBE_AUTHORITY_DISCLAIMER,
      copyrightNotice: YOUTUBE_COPYRIGHT_POLICY_NOTE,
      modelUsed: FREE_TIER_MODEL,
      agenticVideoProcessingUsed: agenticUsed,
      agenticExecutionNote: response.executableCode
        ? 'Pemrosesan agenik Gemini (codeExecution) dijalankan untuk memverifikasi analisis/perhitungan.'
        : 'Diverifikasi secara programatik oleh validator numerik server.',
    },
  };

  verifyLessonCalculations(constructed);

  return {
    lesson: constructed,
    inputTokens:
      response.usageMetadata?.promptTokenCount ?? CostControlManager.estimateTokensFromText(prompt) + 600,
    outputTokens:
      response.usageMetadata?.candidatesTokenCount ?? CostControlManager.estimateTokensFromText(rawText),
  };
}

