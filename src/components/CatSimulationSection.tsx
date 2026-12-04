import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Flag, Play, RotateCcw, XCircle } from 'lucide-react';
import { buildCatExamSet } from '../data/cpnsQuestions';
import { QuotaStatus, requestStepByStepExplanation } from '../services/apiClient';
import { StoredCatSummary } from '../services/firebaseClient';
import {
  CatAnalysisResult,
  CatMode,
  CpnsQuestion,
  evaluateCatExam,
  OptionKey,
} from '../utils/cpnsScoring';

interface CatSimulationSectionProps {
  candidateUid?: string;
  catHistory: StoredCatSummary[];
  onSaveCatResult: (result: CatAnalysisResult) => void;
  onQuotaUpdate: (q: QuotaStatus) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CatSimulationSection({
  candidateUid,
  catHistory,
  onSaveCatResult,
  onQuotaUpdate,
}: CatSimulationSectionProps) {
  const [phase, setPhase] = useState<'setup' | 'running' | 'analysis'>('setup');
  const [mode, setMode] = useState<CatMode>('mini');
  const [questions, setQuestions] = useState<CpnsQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey | undefined>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [totalSeconds, setTotalSeconds] = useState(900);
  const [remainingSeconds, setRemainingSeconds] = useState(900);
  const [analysis, setAnalysis] = useState<CatAnalysisResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'unanswered'>('all');
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [loadingExpId, setLoadingExpId] = useState<string | null>(null);
  const [expError, setExpError] = useState<string | null>(null);
  const [portalImgFailed, setPortalImgFailed] = useState(false);

  const finishExam = (
    examMode: CatMode,
    examQuestions: CpnsQuestion[],
    examAnswers: Record<string, OptionKey | undefined>,
    elapsed: number
  ) => {
    const result = evaluateCatExam({
      mode: examMode,
      questions: examQuestions,
      answers: examAnswers,
      durationSeconds: elapsed,
    });
    setAnalysis(result);
    setPhase('analysis');
    onSaveCatResult(result);
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishExam(mode, questions, answers, totalSeconds);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, mode, questions, answers, totalSeconds]);

  const handleStartExam = (selectedMode: CatMode) => {
    const built = buildCatExamSet(selectedMode);
    setMode(selectedMode);
    setQuestions(built.questions);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setTotalSeconds(built.durationSeconds);
    setRemainingSeconds(built.durationSeconds);
    setAnalysis(null);
    setAiExplanations({});
    setExpError(null);
    setPhase('running');
  };

  const handleSubmitExam = () => {
    const elapsed = Math.max(1, totalSeconds - remainingSeconds);
    finishExam(mode, questions, answers, elapsed);
  };

  const currentQuestion = questions[currentIdx];

  const reviewQuestions = useMemo(() => {
    if (!analysis) return [];
    return questions.filter((q) => {
      const picked = answers[q.id];
      if (reviewFilter === 'unanswered') return !picked;
      if (reviewFilter === 'incorrect') {
        if (!picked) return true;
        if (q.category === 'TKP') {
          return (q.tkpScores?.[picked] ?? 0) < 5;
        }
        return picked !== q.correctOption;
      }
      return true;
    });
  }, [analysis, questions, answers, reviewFilter]);

  const handleExplainReview = async (q: CpnsQuestion) => {
    setExpError(null);
    setLoadingExpId(q.id);
    try {
      const res = await requestStepByStepExplanation({
        questionId: q.id,
        category: q.category,
        question: q.question,
        options: q.options,
        correctOption: q.correctOption,
        userOption: answers[q.id],
        candidateUid,
      });
      setAiExplanations((prev) => ({ ...prev, [q.id]: res.explanation }));
      onQuotaUpdate(res.quota);
    } catch (err) {
      setExpError(err instanceof Error ? err.message : 'Gagal memuat pembahasan AI.');
    } finally {
      setLoadingExpId(null);
    }
  };

  if (phase === 'setup') {
    const modes: Array<{
      id: CatMode;
      title: string;
      spec: string;
      desc: string;
    }> = [
      {
        id: 'mini',
        title: 'Simulasi Cepat',
        spec: '15 Soal · 15 Menit (5 TWK, 5 TIU, 5 TKP)',
        desc: 'Latihan kilat harian untuk menjaga ritme kecepatan menjawab CAT BKN.',
      },
      {
        id: 'medium',
        title: 'Simulasi Menengah',
        spec: '30 Soal · 30 Menit (10 TWK, 10 TIU, 10 TKP)',
        desc: 'Evaluasi keseimbangan tiga subtes lengkap dengan analisis passing grade proporsional.',
      },
      {
        id: 'full',
        title: 'Simulasi SKD Lengkap BKN',
        spec: '110 Soal · 100 Menit (30 TWK, 35 TIU, 45 TKP)',
        desc: 'Simulasi penuh standar resmi KemenPAN-RB: ambang batas TWK 65, TIU 80, dan TKP 166.',
      },
    ];

    return (
      <div className="space-y-8">
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-4 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#047857]">
              Simulasi CAT BKN Gratis · Tanpa Kunci Berbayar
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Simulasi Ujian CAT CPNS &amp; Analisis Passing Grade
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              Rasakan pengalaman ujian Computer Assisted Test (CAT) sesungguhnya dengan penghitung waktu mundur, navigasi matriks nomor soal, penanda ragu-ragu, serta laporan diagnostik hasil ujian otomatis.
            </p>
          </div>
          <div className="lg:col-span-5 bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200 min-h-[220px]">
            {!portalImgFailed ? (
              <img
                src="/src/assets/images/cpns_cat_portal_1796353604590.jpg"
                alt="Ilustrasi portal simulasi ujian CAT CPNS gratis"
                referrerPolicy="no-referrer"
                onError={() => setPortalImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-slate-600 text-sm font-semibold">
                Simulasi Ujian CAT SKD BKN
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {modes.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <p className="text-xs font-mono tabular-nums font-semibold text-[#B91C1C]">
                  {m.spec}
                </p>
                <h2 className="font-display text-xl font-bold text-slate-900">{m.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{m.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => handleStartExam(m.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                Mulai {m.title}
              </button>
            </div>
          ))}
        </section>

        {/* Cat Simulation History */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Riwayat Hasil Simulasi CAT
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {catHistory.length} sesi tercatat
            </span>
          </div>

          {catHistory.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Belum ada riwayat simulasi. Pilih salah satu paket simulasi di atas untuk memulai evaluasi pertama Anda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Mode</th>
                    <th className="py-2.5 px-3 font-semibold text-right">TWK</th>
                    <th className="py-2.5 px-3 font-semibold text-right">TIU</th>
                    <th className="py-2.5 px-3 font-semibold text-right">TKP</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Durasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {catHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium text-slate-900 capitalize">
                        {item.mode} ({item.totalQuestions} soal)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.twkScore}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.tiuScore}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.tkpScore}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {item.totalScore}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`text-xs font-semibold ${
                            item.passed ? 'text-[#047857]' : 'text-amber-700'
                          }`}
                        >
                          {item.passed ? 'Lulus Ambang Batas' : 'Perlu Latihan'}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-600">
                        {formatTimer(item.durationSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (phase === 'running' && currentQuestion) {
    const answeredCount = Object.values(answers).filter(Boolean).length;
    const isFlagged = Boolean(flagged[currentQuestion.id]);
    const currentChoice = answers[currentQuestion.id];

    return (
      <div className="space-y-6">
        {/* CAT Header Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-sm">
            <span className="font-display font-bold text-slate-900">
              Simulasi CAT ({mode.toUpperCase()})
            </span>
            <span aria-hidden="true" className="text-slate-300">|</span>
            <span className="font-mono tabular-nums text-slate-600">
              Soal {currentIdx + 1} / {questions.length}
            </span>
            <span aria-hidden="true" className="text-slate-300">|</span>
            <span className="font-mono tabular-nums text-slate-600">
              Dijawab: {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 font-mono tabular-nums text-base font-bold text-[#B91C1C]">
              <Clock className="w-4 h-4" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={handleSubmitExam}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Selesai Ujian
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Question Panel */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#B91C1C]">{currentQuestion.category}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.topic}</span>
              </div>
              <span>{currentQuestion.difficulty}</span>
            </div>

            <p className="text-base text-slate-900 leading-relaxed font-medium">
              {currentQuestion.question}
            </p>

            <div className="space-y-2.5">
              {(['A', 'B', 'C', 'D', 'E'] as OptionKey[]).map((optKey) => {
                const selected = currentChoice === optKey;
                return (
                  <button
                    key={optKey}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optKey }))
                    }
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'bg-[#FEF2F2] border-[#B91C1C] text-slate-900 font-medium'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`font-mono font-bold shrink-0 ${
                        selected ? 'text-[#B91C1C]' : 'text-slate-600'
                      }`}
                    >
                      {optKey}.
                    </span>
                    <span>{currentQuestion.options[optKey]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    isFlagged
                      ? 'bg-amber-50 border-amber-400 text-amber-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {isFlagged ? 'Ditandai Ragu' : 'Ragu-ragu'}
                </button>
              </div>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="px-5 py-2 bg-[#B91C1C] text-white text-xs font-semibold rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer"
                >
                  Simpan &amp; Lanjutkan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitExam}
                  className="px-5 py-2 bg-[#047857] text-white text-xs font-semibold rounded-lg hover:bg-[#065F46] transition-colors cursor-pointer"
                >
                  Kumpulkan Jawaban
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Grid */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Navigasi Nomor Soal
            </h2>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {questions.map((q, i) => {
                const isCurr = i === currentIdx;
                const isAns = Boolean(answers[q.id]);
                const isFlg = Boolean(flagged[q.id]);
                let cls = 'bg-slate-100 text-slate-700 border-slate-200';
                if (isFlg) cls = 'bg-amber-100 text-amber-900 border-amber-400';
                else if (isAns) cls = 'bg-[#ECFDF5] text-[#047857] border-[#6EE7B7]';
                if (isCurr) cls += ' ring-2 ring-[#B91C1C]';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(i)}
                    aria-label={`Buka soal nomor ${i + 1}`}
                    className={`h-9 text-xs font-mono tabular-nums font-bold rounded-md border transition-colors cursor-pointer ${cls}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-slate-200 grid grid-cols-3 gap-2 text-xs text-slate-600">
              <span>Hijau: Dijawab</span>
              <span>Kuning: Ragu</span>
              <span>Abu: Kosong</span>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Analysis View
  if (!analysis) return null;

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Award
                className={`w-4 h-4 ${
                  analysis.passedAllThresholds ? 'text-[#047857]' : 'text-amber-700'
                }`}
              />
              <span className={analysis.passedAllThresholds ? 'text-[#047857]' : 'text-amber-700'}>
                {analysis.passedAllThresholds
                  ? 'LULUS AMBANG BATAS PASSING GRADE'
                  : 'BELUM MEMENUHI AMBANG BATAS SUBTES'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Analisis Hasil Simulasi CAT
            </h1>
            <p className="text-xs text-slate-600 font-mono tabular-nums">
              Mode: {analysis.mode.toUpperCase()} · Terjawab: {analysis.answeredQuestions}/{analysis.totalQuestions} · Durasi: {formatTimer(analysis.durationSeconds)}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500">Skor Total SKD</p>
              <p className="font-mono tabular-nums text-3xl font-bold text-slate-900">
                {analysis.totalScore}
                <span className="text-base font-normal text-slate-500">/{analysis.maxTotalScore}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Simulasi Baru
            </button>
          </div>
        </div>

        {/* Subtest Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[analysis.twk, analysis.tiu, analysis.tkp].map((sub) => {
            const pct = sub.maxScore > 0 ? Math.round((sub.score / sub.maxScore) * 100) : 0;
            return (
              <div key={sub.category} className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-slate-900">{sub.category}</span>
                  <span
                    className={`text-xs font-semibold ${
                      sub.passed ? 'text-[#047857]' : 'text-red-700'
                    }`}
                  >
                    {sub.passed ? 'Memenuhi PG' : 'Di Bawah PG'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-2xl font-bold text-slate-900">{sub.score}</span>
                  <span className="text-xs text-slate-600">
                    Ambang Batas: {sub.passingGrade} (Maks {sub.maxScore})
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${sub.passed ? 'bg-[#047857]' : 'bg-[#B91C1C]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  {sub.category === 'TKP'
                    ? `Opsi skor 5: ${sub.correctOrMaxCount}/${sub.questionCount} soal`
                    : `Benar: ${sub.correctOrMaxCount}/${sub.questionCount} soal`} · Akurasi {sub.accuracyPct}%
                </p>
              </div>
            );
          })}
        </div>

        {/* Recommendations */}
        <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <h2 className="text-sm font-bold text-slate-900">
            Rekomendasi Evaluasi Belajar (Area Prioritas: {analysis.weakestCategory})
          </h2>
          <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
            {analysis.recommendations.map((rec) => (
              <li key={rec}>{rec}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Per-Question Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Pembahasan Hasil Ujian ({reviewQuestions.length} soal)
          </h2>
          <div role="tablist" aria-label="Filter tinjauan soal" className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {(
              [
                ['all', 'Semua Soal'],
                ['incorrect', 'Perlu Perbaikan'],
                ['unanswered', 'Belum Dijawab'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={reviewFilter === k}
                onClick={() => setReviewFilter(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  reviewFilter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {expError && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {expError}
          </div>
        )}

        <div className="space-y-4">
          {reviewQuestions.slice(0, 30).map((q, idx) => {
            const picked = answers[q.id];
            const isTkp = q.category === 'TKP';
            const isCorrect = picked === q.correctOption;

            return (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-800">
                    #{idx + 1} · {q.category} · {q.topic}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {!picked ? (
                      <span className="text-slate-500">Kosong (0)</span>
                    ) : isCorrect ? (
                      <span className="text-[#047857] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        {isTkp ? 'Optimal (5)' : 'Benar (+5)'}
                      </span>
                    ) : (
                      <span className="text-red-700 inline-flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        {isTkp
                          ? `Skor ${q.tkpScores?.[picked] ?? 2} (Opsi 5: ${q.correctOption})`
                          : `Salah (Anda: ${picked}, Kunci: ${q.correctOption})`}
                      </span>
                    )}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.question}</p>
                <p className="text-xs text-slate-600">
                  <strong>Opsi Terbaik ({q.correctOption}):</strong> {q.options[q.correctOption]}
                </p>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Pembahasan</span>
                    <button
                      type="button"
                      onClick={() => handleExplainReview(q)}
                      disabled={loadingExpId === q.id}
                      className="text-xs font-semibold text-[#B91C1C] underline underline-offset-4 cursor-pointer disabled:opacity-50"
                    >
                      {loadingExpId === q.id ? 'Menyusun AI...' : 'Penjelasan Detail AI'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{q.explanation}</p>
                  {aiExplanations[q.id] && (
                    <p className="text-xs text-slate-800 whitespace-pre-line pt-2 border-t border-slate-200 leading-relaxed">
                      {aiExplanations[q.id]}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
