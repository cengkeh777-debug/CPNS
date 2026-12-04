import { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, HelpCircle, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import { HISTORICAL_CPNS_QUESTIONS } from '../data/cpnsQuestions';
import {
  generateAiPracticeQuestions,
  QuotaStatus,
  requestStepByStepExplanation,
  ResearchItem,
} from '../services/apiClient';
import { CpnsQuestion, OptionKey, SubtestCategory } from '../utils/cpnsScoring';

interface PracticeBankSectionProps {
  candidateUid?: string;
  quotaStatus: QuotaStatus | null;
  onQuotaUpdate: (q: QuotaStatus) => void;
  publishedUpdates?: ResearchItem[];
  honestyStatement?: string;
}

export function PracticeBankSection({
  candidateUid,
  quotaStatus,
  onQuotaUpdate,
  publishedUpdates = [],
  honestyStatement,
}: PracticeBankSectionProps) {
  const [subTab, setSubTab] = useState<'historical' | 'verified-updates' | 'ai-generator'>('historical');
  const [catFilter, setCatFilter] = useState<'ALL' | SubtestCategory>('ALL');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, OptionKey>>({});
  const [aiExplanations, setAiExplanations] = useState<Record<string, { text: string; cached: boolean }>>({});
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  // AI Question Generator state
  const [genCategory, setGenCategory] = useState<SubtestCategory>('TWK');
  const [genTopic, setGenTopic] = useState('Pancasila & Pengamalan Sila');
  const [genDifficulty, setGenDifficulty] = useState<'Dasar' | 'Standar BKN' | 'HOTS'>('Standar BKN');
  const [genCount, setGenCount] = useState<number>(3);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genMeta, setGenMeta] = useState<{ cached: boolean; model: string } | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<CpnsQuestion[]>([]);

  const verifiedQuestionUpdates = useMemo(() => {
    return publishedUpdates.filter(
      (item) =>
        (item.channel === 'historical_published' || item.channel === 'ai_generated') &&
        (catFilter === 'ALL' || item.category === catFilter)
    );
  }, [publishedUpdates, catFilter]);

  const totalPublishedQuestionCount = useMemo(
    () =>
      publishedUpdates.filter(
        (item) => item.channel === 'historical_published' || item.channel === 'ai_generated'
      ).length,
    [publishedUpdates]
  );

  const visibleHistorical = useMemo(() => {
    return HISTORICAL_CPNS_QUESTIONS.filter((q) => catFilter === 'ALL' || q.category === catFilter);
  }, [catFilter]);

  const activeList = subTab === 'historical' ? visibleHistorical : generatedQuestions;

  const handleSelectOption = (questionId: string, opt: OptionKey) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: opt }));
  };

  const handleRequestAiExplanation = async (q: CpnsQuestion) => {
    setExplainError(null);
    setExplainingId(q.id);
    try {
      const res = await requestStepByStepExplanation({
        questionId: q.id,
        category: q.category,
        question: q.question,
        options: q.options,
        correctOption: q.correctOption,
        userOption: selectedAnswers[q.id],
        candidateUid,
      });
      setAiExplanations((prev) => ({
        ...prev,
        [q.id]: { text: res.explanation, cached: res.cached },
      }));
      onQuotaUpdate(res.quota);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Gagal memuat penjelasan AI.');
    } finally {
      setExplainingId(null);
    }
  };

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim()) return;
    setGenError(null);
    setGenLoading(true);
    try {
      const res = await generateAiPracticeQuestions({
        category: genCategory,
        topic: genTopic.trim(),
        difficulty: genDifficulty,
        count: genCount,
        candidateUid,
      });
      setGeneratedQuestions(res.questions);
      setGenMeta({ cached: res.cached, model: res.model });
      onQuotaUpdate(res.quota);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Gagal membuat soal latihan AI.');
    } finally {
      setGenLoading(false);
    }
  };

  const presetTopics: Record<SubtestCategory, string[]> = {
    TWK: ['Pancasila & Pengamalan Sila', 'UUD 1945 & Lembaga Negara', 'Integritas & Anti-Korupsi'],
    TIU: ['Silogisme & Penalaran Logis', 'Deret Angka & Perbandingan Kuantitatif', 'Soal Cerita Kecepatan'],
    TKP: ['Pelayanan Publik & SOP', 'Profesionalisme & TIK', 'Anti-Radikalisme ASN'],
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Bank Soal Publik &amp; Generator Latihan AI
          </h1>
          <p className="text-sm text-slate-600">
            Seluruh arsip soal SKD BKN dan generator latihan berbasis Gemini tier gratis tersedia tanpa batas langganan.
          </p>
        </div>

        <div role="tablist" aria-label="Mode Bank Soal" className="flex flex-col sm:flex-row sm:items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0 w-full md:w-auto">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'historical'}
            onClick={() => setSubTab('historical')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-center ${
              subTab === 'historical' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Arsip Soal Publik ({HISTORICAL_CPNS_QUESTIONS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'verified-updates'}
            onClick={() => setSubTab('verified-updates')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-center ${
              subTab === 'verified-updates' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Publikasi Terverifikasi ({totalPublishedQuestionCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'ai-generator'}
            onClick={() => setSubTab('ai-generator')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-center ${
              subTab === 'ai-generator' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Generator Soal AI
          </button>
        </div>
      </div>

      {(subTab === 'historical' || subTab === 'verified-updates') && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="tablist" aria-label="Filter subtes bank soal" className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={catFilter === cat}
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  catFilter === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'ALL' ? 'Semua Subtes' : cat}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {subTab === 'historical'
              ? `Menampilkan ${visibleHistorical.length} soal arsip publik gratis`
              : `Menampilkan ${verifiedQuestionUpdates.length} pembaruan Saluran B & C terverifikasi`}
          </p>
        </div>
      )}

      {subTab === 'ai-generator' && (
        <form onSubmit={handleGenerateQuestions} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Buat Paket Soal Latihan Otomatis
              </h2>
              <p className="text-xs text-slate-600">
                Menggunakan model gratis {quotaStatus?.freeModel ?? 'gemini-4-hydrogen'} dengan cache otomatis untuk menghemat kuota harian.
              </p>
            </div>
            <p className="text-xs font-mono tabular-nums text-slate-700">
              Sisa kuota AI hari ini: {quotaStatus ? `${quotaStatus.remainingToday}/${quotaStatus.dailyLimit}` : '25/25'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="gen-cat" className="block text-xs font-semibold text-slate-700">
                Subtes SKD
              </label>
              <select
                id="gen-cat"
                value={genCategory}
                onChange={(e) => {
                  const next = e.target.value as SubtestCategory;
                  setGenCategory(next);
                  setGenTopic(presetTopics[next][0]);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
              >
                <option value="TWK">TWK (Wawasan Kebangsaan)</option>
                <option value="TIU">TIU (Intelegensia Umum)</option>
                <option value="TKP">TKP (Karakteristik Pribadi)</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="gen-topic" className="block text-xs font-semibold text-slate-700">
                Topik Materi
              </label>
              <input
                id="gen-topic"
                type="text"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                placeholder="Misal: Silogisme, Pasal UUD 1945, Pelayanan Publik..."
                required
                minLength={2}
                maxLength={100}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="gen-diff" className="block text-xs font-semibold text-slate-700">
                  Tingkat
                </label>
                <select
                  id="gen-diff"
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value as 'Dasar' | 'Standar BKN' | 'HOTS')}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Dasar">Dasar</option>
                  <option value="Standar BKN">Standar BKN</option>
                  <option value="HOTS">HOTS</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="gen-count" className="block text-xs font-semibold text-slate-700">
                  Jumlah
                </label>
                <select
                  id="gen-count"
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono tabular-nums"
                >
                  <option value={3}>3 Soal</option>
                  <option value={5}>5 Soal</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>Topik cepat:</span>
              {presetTopics[genCategory].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGenTopic(preset)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={genLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {genLoading ? 'Menyusun Soal AI...' : 'Buat Soal Latihan AI'}
            </button>
          </div>

          {genError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              {genError}
            </div>
          )}

          {genMeta && generatedQuestions.length > 0 && (
            <div className="text-xs text-slate-600 flex items-center gap-2 pt-1">
              <span>Model: {genMeta.model}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#047857]">
                {genMeta.cached ? 'Dimuat dari Cache Hemat Kuota (0 kuota terpakai)' : 'Dihasilkan langsung (tersimpan ke cache)'}
              </span>
            </div>
          )}
        </form>
      )}

      {explainError && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {explainError}
        </div>
      )}

      {subTab === 'verified-updates' && (
        <div className="space-y-5">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
            {honestyStatement ||
              'Seluruh item di sini telah melalui pemeriksaan sumber dan persetujuan administrator. Soal tidak resmi tidak pernah dilabeli sebagai Soal Asli BKN.'}
          </div>

          {verifiedQuestionUpdates.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                Belum Ada Pembaruan Saluran B atau C yang Diterbitkan
              </p>
              <p className="text-xs text-slate-500">
                Administrator dapat menelusuri sumber publik atau mengimpor soal melalui Panel Admin lalu menerbitkannya ke sini.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {verifiedQuestionUpdates.map((item, idx) => {
                const chosen = selectedAnswers[item.id];
                const isTkp = item.category === 'TKP';
                const canPractice = Boolean(!item.summaryOnly && item.question && item.options);
                const isCorrect = item.correctOption ? chosen === item.correctOption : false;

                return (
                  <article key={item.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          Publikasi {idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B91C1C]">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.channel === 'historical_published'
                            ? 'Saluran B (Historis Publik)'
                            : 'Saluran C (Latihan AI)'}
                        </span>
                      </div>
                      <span className="font-semibold text-[#047857]">{item.authenticityLabel}</span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900">{item.title}</h2>
                    <p className="text-sm text-slate-700 leading-relaxed">{item.summary}</p>

                    {item.summaryOnly && (
                      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-950 flex items-start gap-2.5">
                        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          Konten penuh dilindungi hak cipta sumber ({item.copyrightStatus}). Hanya metadata verifikasi, ringkasan materi, dan tautan ke publikasi asal yang ditampilkan.
                        </span>
                      </div>
                    )}

                    {canPractice && item.question && item.options && (
                      <>
                        <p className="text-base text-slate-900 leading-relaxed font-medium pt-2 border-t border-slate-100">
                          {item.question}
                        </p>
                        <div className="space-y-2">
                          {(['A', 'B', 'C', 'D', 'E'] as OptionKey[]).map((optKey) => {
                            const isPicked = chosen === optKey;
                            const isRightOpt = item.correctOption === optKey;
                            let btnStyle = 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50';

                            if (chosen && item.correctOption) {
                              if (isRightOpt) {
                                btnStyle = 'bg-[#ECFDF5] border-[#059669] text-slate-900';
                              } else if (isPicked && !isRightOpt) {
                                btnStyle = isTkp
                                  ? 'bg-amber-50 border-amber-400 text-slate-900'
                                  : 'bg-red-50 border-red-400 text-slate-900';
                              }
                            }

                            return (
                              <button
                                key={optKey}
                                type="button"
                                onClick={() => handleSelectOption(item.id, optKey)}
                                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start justify-between gap-3 cursor-pointer ${btnStyle}`}
                              >
                                <div className="flex items-start gap-3">
                                  <span className="font-mono font-bold shrink-0">{optKey}.</span>
                                  <span>{item.options![optKey]}</span>
                                </div>
                                {chosen && isRightOpt && (
                                  <span className="text-xs font-semibold text-[#047857] shrink-0 flex items-center gap-1">
                                    <CheckCircle2 className="w-4 h-4" />
                                    {isTkp ? 'Skor 5' : 'Benar (+5)'}
                                  </span>
                                )}
                                {chosen && isPicked && !isRightOpt && item.correctOption && (
                                  <span className="text-xs font-semibold text-red-700 shrink-0 flex items-center gap-1">
                                    <XCircle className="w-4 h-4" />
                                    {isTkp ? 'Evaluasi' : 'Kurang Tepat (0)'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {chosen && item.explanation && (
                          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                            <p className="text-xs font-bold text-slate-900">
                              Pembahasan{' '}
                              {!isTkp && item.correctOption
                                ? isCorrect
                                  ? '— Jawaban Anda Tepat'
                                  : `— Kunci Jawaban: ${item.correctOption}`
                                : ''}
                            </p>
                            <p className="text-sm text-slate-700 leading-relaxed">{item.explanation}</p>
                          </div>
                        )}
                      </>
                    )}

                    {/* Source Verification Metadata Footer */}
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-xs text-slate-600">
                      <div>
                        <dt className="text-slate-500">Sumber &amp; Tautan</dt>
                        <dd className="font-medium text-slate-900 mt-0.5 break-all">
                          {item.sourceTitle} ·{' '}
                          {item.sourceUrl.startsWith('http') ? (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#B91C1C] hover:underline"
                            >
                              {item.sourceUrl}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span>{item.sourceUrl}</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Tanggal Terbit · Ambil · Tahun Ujian</dt>
                        <dd className="font-mono tabular-nums text-slate-900 mt-0.5">
                          {item.publicationDate || 'Tidak diketahui'} · {item.retrievalDate} ·{' '}
                          {item.examinationYear ?? 'Umum'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Bukti Publikasi &amp; Status Verifikasi</dt>
                        <dd className="text-slate-800 mt-0.5">
                          {item.originalPublicationEvidence} ({item.verificationStatus})
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Question Cards for Historical & AI Generator */}
      {subTab !== 'verified-updates' && (activeList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Belum Ada Soal AI yang Dibuat</p>
          <p className="text-xs text-slate-500">
            Pilih subtes dan topik di atas lalu klik "Buat Soal Latihan AI" untuk berlatih gratis.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {activeList.map((q, idx) => {
            const chosen = selectedAnswers[q.id];
            const isTkp = q.category === 'TKP';
            const isCorrect = chosen === q.correctOption;
            const tkpEarned = chosen && q.tkpScores ? q.tkpScores[chosen] : undefined;
            const aiExp = aiExplanations[q.id];

            return (
              <article key={q.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      Soal {idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B91C1C]">{q.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.difficulty}</span>
                  </div>
                  <span>{q.source}</span>
                </div>

                <p className="text-base text-slate-900 leading-relaxed font-medium">{q.question}</p>

                <div className="space-y-2">
                  {(['A', 'B', 'C', 'D', 'E'] as OptionKey[]).map((optKey) => {
                    const isPicked = chosen === optKey;
                    const isRightOpt = q.correctOption === optKey;
                    let btnStyle = 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50';

                    if (chosen) {
                      if (isRightOpt) {
                        btnStyle = 'bg-[#ECFDF5] border-[#059669] text-slate-900';
                      } else if (isPicked && !isRightOpt) {
                        btnStyle = isTkp
                          ? 'bg-amber-50 border-amber-400 text-slate-900'
                          : 'bg-red-50 border-red-400 text-slate-900';
                      }
                    }

                    return (
                      <button
                        key={optKey}
                        type="button"
                        onClick={() => handleSelectOption(q.id, optKey)}
                        className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start justify-between gap-3 cursor-pointer ${btnStyle}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="font-mono font-bold shrink-0">{optKey}.</span>
                          <span>{q.options[optKey]}</span>
                        </div>
                        {chosen && isRightOpt && (
                          <span className="text-xs font-semibold text-[#047857] shrink-0 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            {isTkp ? 'Skor 5' : 'Benar (+5)'}
                          </span>
                        )}
                        {chosen && isPicked && !isRightOpt && (
                          <span className="text-xs font-semibold text-red-700 shrink-0 flex items-center gap-1">
                            {isTkp ? (
                              <span className="text-amber-800">Skor {tkpEarned ?? 2}</span>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" />
                                Kurang Tepat (0)
                              </>
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {chosen && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        Pembahasan Langkah-demi-Langkah{' '}
                        {!isTkp && (isCorrect ? '— Jawaban Anda Tepat' : `— Kunci Jawaban: ${q.correctOption}`)}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleRequestAiExplanation(q)}
                        disabled={explainingId === q.id}
                        className="text-xs font-semibold text-[#B91C1C] hover:text-[#991B1B] underline underline-offset-4 cursor-pointer disabled:opacity-50"
                      >
                        {explainingId === q.id
                          ? 'Memuat Analisis AI...'
                          : 'Minta Penjelasan Detail AI'}
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{q.explanation}</p>

                    {aiExp && (
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-600">
                          Pendalaman Tutor AI {aiExp.cached ? '(Dimuat dari Cache)' : '(Gemini Tier Gratis)'}
                        </p>
                        <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                          {aiExp.text}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ))}
    </div>
  );
}
