import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, ExternalLink, Search } from 'lucide-react';
import { CPNS_CURRICULUM, LearningModule } from '../data/cpnsCurriculum';
import { QuotaStatus, ResearchItem } from '../services/apiClient';
import { StoredCatSummary } from '../services/firebaseClient';
import { calculateCurriculumCompletionPct, SubtestCategory } from '../utils/cpnsScoring';
import { ActiveTab } from './TopNav';

interface CurriculumSectionProps {
  completedModuleIds: string[];
  onToggleModuleComplete: (mod: LearningModule) => void;
  catHistory: StoredCatSummary[];
  quotaStatus: QuotaStatus | null;
  onNavigateTab: (tab: ActiveTab) => void;
  publishedUpdates?: ResearchItem[];
  honestyStatement?: string;
}

const CATEGORY_LABELS: Record<'ALL' | SubtestCategory, string> = {
  ALL: 'Semua Materi',
  TWK: 'TWK',
  TIU: 'TIU',
  TKP: 'TKP',
};

export function CurriculumSection({
  completedModuleIds,
  onToggleModuleComplete,
  catHistory,
  quotaStatus,
  onNavigateTab,
  publishedUpdates = [],
  honestyStatement,
}: CurriculumSectionProps) {
  const [filter, setFilter] = useState<'ALL' | SubtestCategory>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>(CPNS_CURRICULUM[0].id);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const filteredModules = useMemo(() => {
    return CPNS_CURRICULUM.filter((mod) => {
      const matchCat = filter === 'ALL' || mod.category === filter;
      const q = searchTerm.trim().toLowerCase();
      const matchText =
        !q ||
        mod.title.toLowerCase().includes(q) ||
        mod.subtitle.toLowerCase().includes(q) ||
        mod.keyConcepts.some((k) => k.toLowerCase().includes(q));
      return matchCat && matchText;
    });
  }, [filter, searchTerm]);

  const activeModule = useMemo(() => {
    return (
      filteredModules.find((m) => m.id === selectedId) ??
      filteredModules[0] ??
      CPNS_CURRICULUM[0]
    );
  }, [filteredModules, selectedId]);

  const completionPct = calculateCurriculumCompletionPct(
    CPNS_CURRICULUM.length,
    completedModuleIds
  );

  const latestCatScore = catHistory.length > 0 ? catHistory[0] : null;
  const isCompleted = completedModuleIds.includes(activeModule.id);

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-[#047857]">
                Akses Terbuka Tanpa Biaya Langganan · Kurikulum SKD BKN
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                CPNS MASTER AI - GRATIS UNTUK SEMUA PESERTA
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Seluruh materi TWK, TIU, dan TKP, arsip soal publik, latihan soal AI, pembahasan langkah-demi-langkah, simulasi ujian CAT, analisis hasil, serta AI Tutor tersedia 100% gratis tanpa paywall maupun kartu kredit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('simulasi-cat')}
                className="px-5 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mulai Simulasi CAT
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('bank-soal')}
                className="px-5 py-2.5 bg-white text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Bank Soal &amp; AI
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/cpns_study_hero_1796353604845.jpg"
                alt="Meja belajar persiapan seleksi CPNS dengan buku hukum tata negara dan perangkat CAT"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200">
                <BookOpen className="w-10 h-10 text-[#B91C1C] mb-3" />
                <p className="font-display font-bold text-slate-800">Portal Belajar CPNS SKD</p>
                <p className="text-xs text-slate-600 mt-1">TWK · TIU · TKP · Simulasi CAT</p>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-column Progress & Free Quota KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/70">
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Progres Materi SKD</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
              {completionPct}%
            </p>
            <p className="text-xs text-slate-600 font-mono tabular-nums">
              {completedModuleIds.length} / {CPNS_CURRICULUM.length} modul selesai
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Riwayat Simulasi CAT</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
              {catHistory.length}
            </p>
            <p className="text-xs text-slate-600">
              {latestCatScore
                ? `Terakhir: ${latestCatScore.totalScore} (${latestCatScore.passed ? 'Lulus' : 'Evaluasi'})`
                : 'Belum ada simulasi'}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Kuota AI Harian Peserta</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
              {quotaStatus ? `${quotaStatus.remainingToday}/${quotaStatus.dailyLimit}` : '25/25'}
            </p>
            <p className="text-xs text-slate-600">
              Gratis · {quotaStatus?.freeModel ?? 'gemini-4-hydrogen'}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Status Akses Platform</p>
            <p className="text-2xl font-bold text-[#047857]">100% Gratis</p>
            <p className="text-xs text-slate-600">Tanpa langganan · Tanpa kunci berbayar</p>
          </div>
        </div>
      </section>

      {/* Curriculum Explorer */}
      <section aria-labelledby="kurikulum-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 id="kurikulum-heading" className="font-display text-2xl font-bold text-slate-900">
              Kurikulum Materi SKD Lengkap (TWK, TIU, TKP)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pilih modul untuk mempelajari konsep kunci, contoh kasus, dan strategi ujian CAT BKN.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="cari-materi" className="sr-only">
                Cari materi CPNS
              </label>
              <input
                id="cari-materi"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari topik materi..."
                className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30 focus:border-[#B91C1C] w-56"
              />
            </div>

            <div role="tablist" aria-label="Filter subtes materi" className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filter === cat}
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Module list */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {filteredModules.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 text-center">
                Tidak ada modul yang sesuai dengan kata kunci "{searchTerm}".
              </div>
            ) : (
              filteredModules.map((mod) => {
                const selected = mod.id === activeModule.id;
                const done = completedModuleIds.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedId(mod.id)}
                    className={`w-full text-left p-4 transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      selected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#B91C1C]">{mod.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{mod.estimatedMinutes} menit</span>
                        {done && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#047857]">Selesai</span>
                          </>
                        )}
                      </div>
                      <p className={`text-sm font-semibold leading-snug ${selected ? 'text-slate-900' : 'text-slate-800'}`}>
                        {mod.title}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2">{mod.subtitle}</p>
                    </div>
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Module detail reader */}
          <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#B91C1C]">{activeModule.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Estimasi belajar {activeModule.estimatedMinutes} menit</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#047857] font-medium">Akses Gratis</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {activeModule.title}
                </h3>
                <p className="text-sm text-slate-600">{activeModule.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={() => onToggleModuleComplete(activeModule)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCompleted
                    ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] hover:bg-[#D1FAE5]'
                    : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                }`}
              >
                {isCompleted ? 'Sudah Selesai Dipelajari' : 'Tandai Selesai'}
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">Ringkasan Materi</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{activeModule.summary}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900">Poin Kunci Kurikulum</h4>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {activeModule.keyConcepts.map((concept) => (
                  <li key={concept}>{concept}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              {activeModule.sections.map((sec) => (
                <div key={sec.heading} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <h4 className="text-sm font-bold text-slate-900">{sec.heading}</h4>
                  <p className="text-sm text-slate-700 leading-relaxed">{sec.body}</p>
                  {sec.example && (
                    <p className="text-xs text-slate-600 pt-2 border-t border-slate-200 leading-relaxed">
                      <strong className="text-slate-800">Contoh Kasus:</strong> {sec.example}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive SVG Figural Diagram for TIU Figural module */}
            {activeModule.id === 'tiu-figural' && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Ilustrasi Pola Rotasi Figural (90° Searah Jarum Jam)
                </h4>
                <div className="grid grid-cols-4 gap-3">
                  {[0, 90, 180, 270].map((deg, idx) => (
                    <div
                      key={deg}
                      className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col items-center gap-2"
                    >
                      <svg
                        viewBox="0 0 64 64"
                        className="w-12 h-12"
                        aria-label={`Langkah figural ${idx + 1}: rotasi ${deg} derajat`}
                      >
                        <rect x="6" y="6" width="52" height="52" rx="4" fill="none" stroke="#CBD5E1" strokeWidth="2" />
                        <g transform={`rotate(${deg} 32 32)`}>
                          <line x1="32" y1="32" x2="32" y2="12" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="32" cy="14" r="4.5" fill="#B91C1C" />
                          <rect x="14" y="14" width="7" height="7" fill="#0F172A" />
                        </g>
                      </svg>
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        Pola {idx + 1} ({deg}°)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <h4 className="text-sm font-bold text-slate-900">Strategi Menjawab Soal CAT</h4>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {activeModule.examTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      </section>

      {/* Channel A: Official Regulation & Policy Updates */}
      <section aria-labelledby="regulasi-resmi-heading" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#047857]">
              Saluran Pembaruan A · Terverifikasi Administrator
            </p>
            <h2 id="regulasi-resmi-heading" className="font-display text-2xl font-bold text-slate-900">
              Pembaruan Regulasi &amp; Kebijakan Resmi CASN/CPNS
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            {honestyStatement ||
              'Bersumber dari publikasi publik terindeks yang berhasil diakses dan diverifikasi.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {publishedUpdates
            .filter((item) => item.channel === 'regulation_updates')
            .map((reg) => (
              <article key={reg.id} className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#B91C1C]">{reg.topic}</span>
                  <span className="font-semibold text-[#047857]">{reg.authenticityLabel}</span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">{reg.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{reg.summary}</p>
                <div className="pt-3 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                  <p>
                    <strong className="text-slate-800">Sumber:</strong> {reg.sourceTitle} ·{' '}
                    {reg.sourceUrl.startsWith('http') ? (
                      <a
                        href={reg.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#B91C1C] hover:underline break-all"
                      >
                        {reg.sourceUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span>{reg.sourceUrl}</span>
                    )}
                  </p>
                  <p className="font-mono tabular-nums">
                    Terbit: {reg.publicationDate || 'Tidak tercatat'} · Diambil: {reg.retrievalDate} · Status Hak Cipta: {reg.copyrightStatus}
                  </p>
                </div>
              </article>
            ))}
        </div>
      </section>
    </div>
  );
}
