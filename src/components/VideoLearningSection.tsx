import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Link2,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  analyzeYouTubeVideo,
  discoverYouTubeVideos,
  DiscoveredYouTubeVideo,
  fetchYouTubeChannels,
  FiguralShapeStep,
  QuotaStatus,
  RegisteredYouTubeChannel,
  VideoAnalysisAndLesson,
  VideoSubtestCategory,
} from '../services/apiClient';
import { OptionKey } from '../utils/cpnsScoring';

interface VideoLearningSectionProps {
  candidateUid?: string;
  quotaStatus: QuotaStatus | null;
  onQuotaUpdate: (quota: QuotaStatus) => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

function FiguralDiagramSvg({ step }: { step: FiguralShapeStep }) {
  const dotCoords: Record<FiguralShapeStep['dotCorner'], { cx: number; cy: number }> = {
    'top-left': { cx: 16, cy: 16 },
    'top-right': { cx: 84, cy: 16 },
    'bottom-right': { cx: 84, cy: 84 },
    'bottom-left': { cx: 16, cy: 84 },
  };
  const dot = dotCoords[step.dotCorner] || dotCoords['top-left'];
  const fillCol = step.filled ? '#1E293B' : 'none';
  const strokeCol = '#0F172A';

  return (
    <div className="border border-slate-200 rounded-xl bg-white p-3 flex flex-col items-center text-center gap-2">
      <p className="text-xs font-bold text-slate-900">{step.label}</p>
      <svg
        viewBox="0 0 100 100"
        className="w-20 h-20 border border-slate-200 rounded-lg bg-slate-50"
        role="img"
        aria-label={`${step.label}: ${step.caption}`}
      >
        {/* Outer grid crosshairs */}
        <line x1="50" y1="6" x2="50" y2="94" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="6" y1="50" x2="94" y2="50" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />

        {/* Corner tracking marker dot */}
        <circle cx={dot.cx} cy={dot.cy} r="5.5" fill="#B91C1C" />

        {/* Rotated main geometric shape */}
        <g transform={`rotate(${step.rotationDeg} 50 50)`}>
          {step.shape === 'triangle' && (
            <polygon
              points="50,22 76,72 24,72"
              fill={fillCol}
              stroke={strokeCol}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {step.shape === 'square' && (
            <rect
              x="28"
              y="28"
              width="44"
              height="44"
              fill={fillCol}
              stroke={strokeCol}
              strokeWidth="3"
              rx="3"
            />
          )}
          {step.shape === 'pentagon' && (
            <polygon
              points="50,20 78,40 67,74 33,74 22,40"
              fill={fillCol}
              stroke={strokeCol}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
          {step.shape === 'arrow' && (
            <path
              d="M50 18 L72 44 L59 44 L59 80 L41 80 L41 44 L28 44 Z"
              fill={fillCol}
              stroke={strokeCol}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}
        </g>
      </svg>
      <p className="text-[11px] text-slate-600 leading-snug">{step.caption}</p>
    </div>
  );
}

function getLessonSpecialtyLabel(lesson: VideoAnalysisAndLesson): string {
  if (lesson.category === 'TWK') return 'TWK Konstitusi & Regulasi';
  if (lesson.category === 'TKP') return 'TKP Analisis 5 Opsi';
  if (lesson.specializedTiu?.subType === 'figural') return 'TIU Figural Visual';
  if (lesson.specializedTiu?.subType === 'verbal') return 'TIU Verbal Logis';
  return 'TIU Numerik Terverifikasi';
}

export function VideoLearningSection({
  candidateUid,
  quotaStatus,
  onQuotaUpdate,
}: VideoLearningSectionProps) {
  const [channels, setChannels] = useState<RegisteredYouTubeChannel[]>([]);
  const [lessons, setLessons] = useState<VideoAnalysisAndLesson[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [authorityDisclaimer, setAuthorityDisclaimer] = useState<string>('');
  const [copyrightNotice, setCopyrightNotice] = useState<string>('');

  const [discoveredVideos, setDiscoveredVideos] = useState<DiscoveredYouTubeVideo[]>([]);
  const [discoveryFetchedAt, setDiscoveryFetchedAt] = useState<string | null>(null);
  const [discoveryWarnings, setDiscoveryWarnings] = useState<string[]>([]);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);

  const [channelFilter, setChannelFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | VideoSubtestCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [customUrl, setCustomUrl] = useState('');
  const [customCategory, setCustomCategory] = useState<'' | VideoSubtestCategory>('');
  const [customTopic, setCustomTopic] = useState('');

  const [analyzingVideoUrl, setAnalyzingVideoUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [showFullAnalysisMeta, setShowFullAnalysisMeta] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, OptionKey>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  const loadInitialData = useCallback(async () => {
    setDiscoveryLoading(true);
    try {
      const [channelsRes, discoverRes] = await Promise.all([
        fetchYouTubeChannels(),
        discoverYouTubeVideos({ refresh: false }),
      ]);
      setChannels(channelsRes.channels);
      setAuthorityDisclaimer(channelsRes.authorityDisclaimer);
      setCopyrightNotice(channelsRes.copyrightNotice);
      setLessons(channelsRes.lessons);
      if (channelsRes.lessons.length > 0) {
        setSelectedLessonId((prev) => prev || channelsRes.lessons[0].id);
      }
      setDiscoveredVideos(discoverRes.videos);
      setDiscoveryFetchedAt(discoverRes.fetchedAt);
      setDiscoveryWarnings(discoverRes.feedWarnings);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat daftar channel dan materi video pembelajaran.'
      );
    } finally {
      setDiscoveryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRefreshDiscovery = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setDiscoveryLoading(true);
    try {
      const res = await discoverYouTubeVideos({ refresh: true });
      setDiscoveredVideos(res.videos);
      setDiscoveryFetchedAt(res.fetchedAt);
      setDiscoveryWarnings(res.feedWarnings);
      setStatusMsg(
        `Berhasil menyegarkan ${res.totalDiscovered} video publik dari Privat Al Faiz dan Sang Tutor.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyegarkan feed video channel.');
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const handleAnalyzeVideo = async (payload: {
    videoUrl: string;
    videoTitle?: string;
    channelName?: string;
    channelId?: string;
    channelUrl?: string;
    publicationDate?: string;
    preferredCategory?: VideoSubtestCategory;
    focusTopic?: string;
  }) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setAnalyzingVideoUrl(payload.videoUrl);
    try {
      const res = await analyzeYouTubeVideo({
        ...payload,
        candidateUid,
      });
      setLessons(res.lessons);
      setSelectedLessonId(res.lesson.id);
      onQuotaUpdate(res.quota);
      setStatusMsg(
        res.cached
          ? `Materi video "${res.lesson.analysis.specificTopic}" dimuat dari cache hemat kuota (${res.model}).`
          : `Materi pembelajaran terstruktur berhasil disusun oleh ${res.model} dari video publik.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menganalisis video YouTube.');
    } finally {
      setAnalyzingVideoUrl(null);
    }
  };

  const handleCustomUrlSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = customUrl.trim();
    if (!raw) {
      setErrorMsg('Masukkan URL video YouTube publik terlebih dahulu.');
      return;
    }
    const lower = raw.toLowerCase();
    if (
      ['members-only', 'member only', 'khusus anggota', 'private video', 'video pribadi', 'paid-only'].some((m) =>
        lower.includes(m)
      )
    ) {
      setErrorMsg('Video khusus anggota, privat, atau berbayar tidak diizinkan diakses tanpa otorisasi resmi.');
      return;
    }
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtu.be') {
        setErrorMsg('Hanya URL resmi YouTube publik (youtube.com atau youtu.be) yang didukung.');
        return;
      }
    } catch {
      setErrorMsg('Format URL YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=Lwu8PiV4cp0');
      return;
    }
    handleAnalyzeVideo({
      videoUrl: raw,
      preferredCategory: customCategory || undefined,
      focusTopic: customTopic.trim() || undefined,
    });
  };

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return discoveredVideos.filter((v) => {
      if (channelFilter !== 'ALL' && v.channelId !== channelFilter) return false;
      if (categoryFilter !== 'ALL' && v.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.channelName.toLowerCase().includes(q) ||
        v.matchedTopics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [channelFilter, categoryFilter, discoveredVideos, searchQuery]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => categoryFilter === 'ALL' || l.category === categoryFilter);
  }, [categoryFilter, lessons]);

  const activeLesson = useMemo(() => {
    return (
      lessons.find((l) => l.id === selectedLessonId) ??
      filteredLessons[0] ??
      lessons[0] ??
      null
    );
  }, [filteredLessons, lessons, selectedLessonId]);

  return (
    <div className="space-y-8">
      {/* Header & Non-Authority Compliance Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <p className="text-xs font-semibold tracking-wide text-[#047857]">
              CPNS MASTER AI - GRATIS UNTUK SEMUA PESERTA · Mesin Pembelajaran Video AI
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Pembelajaran Video YouTube &amp; Pembahasan Langkah-demi-Langkah
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mengubah video edukasi publik dari channel terdaftar menjadi materi tertulis terstruktur berbahasa Indonesia (bagian A–L), rumus terverifikasi secara programatik, diagram figural, analisis 5 opsi TKP, serta latihan soal baru yang siap diuji.
            </p>
          </div>

          {quotaStatus && (
            <div className="border border-slate-200 rounded-xl bg-slate-50 p-4 min-w-[240px] shrink-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Kuota AI Gratis Harian
              </p>
              <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-1">
                {quotaStatus.remainingToday} / {quotaStatus.dailyLimit} tersisa
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Model gratis aktif: {quotaStatus.freeModel}
              </p>
            </div>
          )}
        </div>

        {/* Mandatory Authority & Copyright Disclaimers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 leading-relaxed space-y-1">
              <p className="font-semibold">Status Referensi Tambahan (Bukan Otoritas BKN)</p>
              <p>
                {authorityDisclaimer ||
                  'Video dari Privat Al Faiz dan Sang Tutor hanya menjadi referensi belajar tambahan. Kreator YouTube bukan otoritas resmi BKN; regulasi pemerintah (BKN / KemenPAN-RB) tetap menjadi acuan utama.'}
              </p>
            </div>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 leading-relaxed space-y-1">
              <p className="font-semibold text-slate-900">Kepatuhan Hak Cipta &amp; Akses Publik</p>
              <p>
                {copyrightNotice ||
                  'Hanya video publik yang diproses. Sistem menyusun ringkasan dan soal orisinal tanpa menyalin transkrip penuh ataupun soal komersial berhak cipta.'}
              </p>
            </div>
          </div>
        </div>

        {/* Registered Official Learning Channels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {channels.map((ch) => (
            <div
              key={ch.id}
              className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#B91C1C]">Channel Terdaftar</span>
                  <span>·</span>
                  <span className="font-mono">{ch.handle}</span>
                  <span>·</span>
                  <span>{ch.focusAreas.join(' / ')}</span>
                </div>
                <p className="font-display text-base font-bold text-slate-900">{ch.name}</p>
                <p className="text-[11px] font-mono text-slate-500 truncate">
                  Channel ID: {ch.channelId}
                </p>
              </div>
              <a
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shrink-0 self-start sm:self-center"
              >
                Buka Channel
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-900 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-950 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Custom Video Analyzer & Channel Video Discovery */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Video Discovery & Custom URL Input */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          {/* Custom Public URL Analyzer */}
          <form
            onSubmit={handleCustomUrlSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#B91C1C]" />
                Analisis URL Video YouTube Publik
              </h2>
              <p className="text-xs text-slate-600">
                Masukkan tautan video YouTube publik untuk diproses Gemini AI di backend menjadi materi lengkap A–L. Video khusus anggota atau privat otomatis ditolak.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="yt-custom-url" className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Video YouTube Publik
                </label>
                <input
                  id="yt-custom-url"
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30 focus:border-[#B91C1C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="yt-custom-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                    Prioritas Subtes (Opsional)
                  </label>
                  <select
                    id="yt-custom-cat"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as '' | VideoSubtestCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                  >
                    <option value="">Deteksi Otomatis</option>
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="yt-custom-topic" className="block text-xs font-semibold text-slate-700 mb-1">
                    Fokus Topik (Opsional)
                  </label>
                  <input
                    id="yt-custom-topic"
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="Contoh: Silogisme, UUD 1945"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={analyzingVideoUrl !== null}
              className="w-full py-2.5 px-4 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {analyzingVideoUrl === customUrl.trim() && customUrl.trim()
                ? 'Sedang Memproses Video dengan Gemini...'
                : 'Analisis & Susun Materi Belajar'}
            </button>
          </form>

          {/* Discovered Public Videos Feed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Penemuan Video Publik Channel
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Diprioritaskan sesuai kisi-kisi TWK, TIU, dan TKP.
                  {discoveryFetchedAt && (
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      Diperbarui: {new Date(discoveryFetchedAt).toLocaleString('id-ID')}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshDiscovery}
                disabled={discoveryLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${discoveryLoading ? 'animate-spin' : ''}`} />
                Segarkan
              </button>
            </div>

            {/* Filters */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau topik (Pancasila, Figural, TKP)..."
                  aria-label="Cari video channel"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="tablist" aria-label="Filter Subtes Video" className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={categoryFilter === cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-white text-[#B91C1C] shadow-xs border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat === 'ALL' ? 'Semua' : cat}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filter Channel"
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">Semua Channel</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.channelId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {discoveryWarnings.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                {discoveryWarnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            )}

            {/* Video Feed Items */}
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {discoveryLoading && discoveredVideos.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Menghubungi feed publik YouTube channel terdaftar...
                </p>
              ) : filteredVideos.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Tidak ada video yang cocok dengan filter pencarian.
                </p>
              ) : (
                filteredVideos.map((video) => {
                  const alreadyHasLesson = lessons.some((l) => l.analysis.videoId === video.videoId);
                  const isBusy = analyzingVideoUrl === video.videoUrl;
                  return (
                    <article
                      key={video.videoId}
                      className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 hover:border-slate-300 transition-colors bg-slate-50/50"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="w-24 h-14 object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-200"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                            <span className="text-[#B91C1C]">{video.category}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-700">{video.channelName}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 font-normal">{video.publishedAt}</span>
                          </div>
                          <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                            {video.title}
                          </h3>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-700">Topik Prioritas: </span>
                        {video.matchedTopics.join(', ')}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <a
                          href={video.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                        >
                          Tonton di YouTube
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          disabled={analyzingVideoUrl !== null}
                          onClick={() => {
                            if (alreadyHasLesson) {
                              const found = lessons.find((l) => l.analysis.videoId === video.videoId);
                              if (found) setSelectedLessonId(found.id);
                              return;
                            }
                            handleAnalyzeVideo({
                              videoUrl: video.videoUrl,
                              videoTitle: video.title,
                              channelName: video.channelName,
                              channelId: video.channelId,
                              channelUrl: video.channelUrl,
                              publicationDate: video.publishedAt,
                              preferredCategory: video.category,
                            });
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                            alreadyHasLesson
                              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Play className="w-3 h-3" />
                          {isBusy
                            ? 'Memproses...'
                            : alreadyHasLesson
                            ? 'Buka Materi Tersedia'
                            : 'Analisis dengan AI'}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Lesson Selector & Complete Step-by-Step AI Lesson Reader */}
        <div className="lg:col-span-7 space-y-6">
          {/* Ready Lessons Selector */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Pustaka Materi Hasil Analisis Video ({filteredLessons.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Pilih topik di bawah ini untuk membaca penjelasan terstruktur lengkap bagian A–L dan soal latihan terverifikasi.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredLessons.map((item) => {
                const isSelected = activeLesson?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedLessonId(item.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#B91C1C] bg-red-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[#B91C1C]">{getLessonSpecialtyLabel(item)}</span>
                      <span className="text-slate-500">{item.analysis.channelName}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1 leading-snug line-clamp-2">
                      {item.analysis.specificTopic}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {item.analysis.videoTitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Full Lesson Viewer */}
          {activeLesson && (
            <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
              {/* Source Attribution Header */}
              <header className="space-y-4 border-b border-slate-200 pb-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                  <span className="text-[#B91C1C]">{activeLesson.analysis.mainSubject}</span>
                  <span>·</span>
                  <span>{activeLesson.sourceAttribution.channelName}</span>
                  <span>·</span>
                  <span>Publikasi Video: {activeLesson.sourceAttribution.publicationDate}</span>
                  <span>·</span>
                  <span>Analisis AI: {activeLesson.sourceAttribution.analysisDate}</span>
                </div>

                <h2 className="font-display text-2xl font-bold text-slate-900 leading-tight">
                  {activeLesson.analysis.specificTopic}
                </h2>

                {/* Complete Source Attribution Card */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs text-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      Atribusi Sumber Video Asli: {activeLesson.sourceAttribution.videoTitle}
                    </p>
                    <a
                      href={activeLesson.sourceAttribution.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline"
                    >
                      Tonton Video Asli
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <p>
                    <span className="font-semibold text-slate-900">Channel: </span>
                    {activeLesson.sourceAttribution.channelName} ({activeLesson.sourceAttribution.channelId})
                    {' · '}
                    <span className="font-semibold text-slate-900">Model: </span>
                    {activeLesson.sourceAttribution.modelUsed}
                    {activeLesson.sourceAttribution.agenticVideoProcessingUsed
                      ? ' (Pemrosesan Video Agentik Aktif)'
                      : ' (Terstruktur)'}
                  </p>
                  {activeLesson.sourceAttribution.agenticExecutionNote && (
                    <p className="text-[11px] text-slate-600">
                      {activeLesson.sourceAttribution.agenticExecutionNote}
                    </p>
                  )}
                  <div className="pt-1 border-t border-slate-200">
                    <p className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-600" />
                      Timestamp Video Relevan:
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {activeLesson.analysis.relevantTimestamps.map((ts, idx) => (
                        <li key={idx} className="text-[11px] text-slate-700">
                          <span className="font-mono font-bold text-slate-900">{ts.timestamp}</span>
                          {' — '}
                          <span className="font-semibold">{ts.topic}:</span> {ts.summary}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Collapsible 13-Point Video Analysis Metadata */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowFullAnalysisMeta((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-[#B91C1C] cursor-pointer"
                  >
                    {showFullAnalysisMeta ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                    {showFullAnalysisMeta
                      ? 'Sembunyikan Ringkasan Analisis 13-Poin Video'
                      : 'Lihat Ringkasan Analisis 13-Poin Video'}
                  </button>

                  {showFullAnalysisMeta && (
                    <div className="mt-3 p-4 border border-slate-200 rounded-xl bg-white grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Konsep Penting Teridentifikasi</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {activeLesson.analysis.importantConcepts.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Metode Penjelasan Kreator</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {activeLesson.analysis.explanationMethods.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Tipe Soal Contoh</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {activeLesson.analysis.exampleProblemTypes.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 mb-1">Latihan yang Direkomendasikan</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {activeLesson.analysis.recommendedExercises.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </header>

              {/* A & B: Learning Objectives & Introduction */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    A. Tujuan Pembelajaran
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed">
                    {activeLesson.lesson.learningObjectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    B. Pengantar Topik
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeLesson.lesson.introduction}
                  </p>
                </div>
              </section>

              {/* C & D: Detailed Concept & Step-by-Step Solving */}
              <section className="space-y-5">
                <div className="space-y-2">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    C. Penjelasan Konsep Mendalam
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeLesson.lesson.detailedConceptExplanation}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    D. Langkah-demi-Langkah Penyelesaian Soal
                  </h3>
                  <ol className="space-y-2">
                    {activeLesson.lesson.stepByStepSolving.map((step, idx) => (
                      <li
                        key={idx}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 leading-relaxed"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              {/* E, F, G: Formulas (+ Why Used), Shortcuts, Common Mistakes */}
              <section className="space-y-5">
                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    E. Rumus, Prinsip &amp; Alasan Penggunaannya
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeLesson.lesson.formulasAndPrinciples.map((fp, idx) => (
                      <div key={idx} className="p-4 border border-slate-200 rounded-xl space-y-1.5 bg-white">
                        <p className="text-xs font-bold text-[#B91C1C]">{fp.name}</p>
                        <p className="font-mono text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                          {fp.expression}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <span className="font-semibold text-slate-800">Mengapa digunakan: </span>
                          {fp.whyUsed}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-2">
                    <h3 className="font-display text-sm font-bold text-emerald-950">
                      F. Trik Cepat &amp; Teknik Hemat Waktu
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5 text-xs text-emerald-950 leading-relaxed">
                      {activeLesson.lesson.shortcutsAndTechniques.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-red-50/60 border border-red-200 rounded-xl space-y-2">
                    <h3 className="font-display text-sm font-bold text-red-950">
                      G. Kesalahan Umum yang Harus Dihindari
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5 text-xs text-red-950 leading-relaxed">
                      {activeLesson.lesson.commonMistakes.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Specialized Subtest Sections */}
              {activeLesson.specializedTiu?.subType === 'numerical' &&
                activeLesson.specializedTiu.numericalVerificationSummary && (
                  <section className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <p className="text-xs font-bold text-slate-900">
                      Verifikasi Khusus TIU Numerik
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {activeLesson.specializedTiu.numericalVerificationSummary}
                    </p>
                  </section>
                )}

              {activeLesson.specializedTiu?.subType === 'verbal' &&
                activeLesson.specializedTiu.verbalLogicalStructure && (
                  <section className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Struktur Logika TIU Verbal &amp; Aturan Eliminasi
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-white border border-slate-200 rounded-lg">
                        <p className="font-bold text-slate-900 mb-1">Premis Mayor</p>
                        <p className="text-slate-700">{activeLesson.specializedTiu.verbalLogicalStructure.majorPremise}</p>
                      </div>
                      <div className="p-3 bg-white border border-slate-200 rounded-lg">
                        <p className="font-bold text-slate-900 mb-1">Premis Minor</p>
                        <p className="text-slate-700">{activeLesson.specializedTiu.verbalLogicalStructure.minorPremise}</p>
                      </div>
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                        <p className="font-bold text-emerald-950 mb-1">Kesimpulan Sah</p>
                        <p className="text-emerald-900">{activeLesson.specializedTiu.verbalLogicalStructure.validConclusion}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 mb-1">Aturan Eliminasi Opsi:</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                        {activeLesson.specializedTiu.verbalLogicalStructure.eliminationRules.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </div>
                  </section>
                )}

              {activeLesson.specializedTiu?.subType === 'figural' &&
                activeLesson.specializedTiu.figuralTransformationGuide && (
                  <section className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Panduan Transformasi Bentuk TIU Figural
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                      {activeLesson.specializedTiu.figuralTransformationGuide.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </section>
                )}

              {activeLesson.specializedTwk && (
                <section className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Keterkaitan Konstitusi &amp; Regulasi Resmi Pemerintah (TWK)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                    <div className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-1">
                      <p className="font-bold text-slate-900">Konsep Konstitusional</p>
                      <p className="leading-relaxed">{activeLesson.specializedTwk.constitutionalConcept}</p>
                    </div>
                    <div className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-1">
                      <p className="font-bold text-slate-900">Rujukan Peraturan Resmi</p>
                      <p className="leading-relaxed">{activeLesson.specializedTwk.officialRegulationConnection}</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-slate-900">Contoh Praktik Bernegara &amp; ASN:</p>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                      {activeLesson.specializedTwk.practicalExamples.map((ex, idx) => (
                        <li key={idx}>{ex}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-900 mb-1.5">
                      Referensi Otoritatif Pemerintah:
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {activeLesson.specializedTwk.authoritativeReferences.map((ref, idx) => (
                        <a
                          key={idx}
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
                        >
                          {ref.title}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {activeLesson.specializedTkp && (
                <section className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Analisis Kompetensi Perilaku &amp; Seluruh 5 Opsi TKP
                    </h3>
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Skenario Kerja: </span>
                      {activeLesson.specializedTkp.workplaceScenario}
                    </p>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Kompetensi Dinilai: </span>
                      {activeLesson.specializedTkp.behavioralCompetencies.join(' · ')}
                    </p>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                          <th className="py-2.5 px-3 font-bold">Opsi</th>
                          <th className="py-2.5 px-3 font-bold">Skor</th>
                          <th className="py-2.5 px-3 font-bold">Tindakan &amp; Makna Perilaku</th>
                          <th className="py-2.5 px-3 font-bold">Konsekuensi Layanan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activeLesson.specializedTkp.optionAnalyses.map((row) => (
                          <tr key={row.option} className={row.score === 5 ? 'bg-emerald-50/50' : ''}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{row.option}</td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#B91C1C] tabular-nums">
                              {row.score}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 space-y-0.5">
                              <p className="font-semibold text-slate-900">{row.summary}</p>
                              <p>{row.behavioralMeaning}</p>
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">{row.consequence}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p>
                      <span className="font-bold text-slate-900">Rasional Keputusan Skor 5: </span>
                      {activeLesson.specializedTkp.professionalDecisionRationale}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {activeLesson.specializedTkp.verifiedRubricNote}
                    </p>
                  </div>
                </section>
              )}

              {/* H: Worked Examples with Intermediate Results, Shortcuts & Programmatic / Figural Verification */}
              <section className="space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  H. Contoh Soal Terpandu &amp; Verifikasi Solusi
                </h3>
                {activeLesson.lesson.workedExamples.map((ex, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-xl p-5 space-y-4 bg-white">
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900">{ex.title}</h4>
                      <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">{ex.problemSummary}</p>
                    </div>

                    {ex.figuralSteps && ex.figuralSteps.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-900">
                          Diagram Transformasi Visual Langkah-demi-Langkah:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {ex.figuralSteps.map((step, sIdx) => (
                            <FiguralDiagramSvg key={sIdx} step={step} />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-900">Tahapan Pengerjaan:</p>
                      <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {ex.steps.map((st, stIdx) => (
                          <li key={stIdx}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    {ex.intermediateResults.length > 0 && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                        <p className="text-xs font-bold text-slate-900">Hasil Antara:</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-xs font-mono text-slate-700">
                          {ex.intermediateResults.map((ir, irIdx) => (
                            <li key={irIdx}>{ir}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {ex.mathChecks && ex.mathChecks.length > 0 && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1">
                        <p className="text-xs font-bold text-emerald-950">
                          Verifikasi Komputasi Programatik:
                        </p>
                        {ex.mathChecks.map((mc, mcIdx) => (
                          <p key={mcIdx} className="text-xs font-mono text-emerald-900 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>{mc.note}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 border border-slate-200 rounded-lg">
                        <p className="font-bold text-slate-900 mb-0.5">Metode Alternatif</p>
                        <p className="text-slate-700">{ex.alternativeMethod}</p>
                      </div>
                      <div className="p-3 border border-slate-200 rounded-lg">
                        <p className="font-bold text-slate-900 mb-0.5">Trik Cepat</p>
                        <p className="text-slate-700">{ex.shortcutTechnique}</p>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-[#047857]">
                      Kesimpulan Akhir: {ex.finalAnswer}
                    </p>
                  </div>
                ))}
              </section>

              {/* I, J, K: Interactive Original Practice Questions + Answer Keys + Authenticity */}
              <section className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    I, J &amp; K. Soal Latihan Orisinal, Kunci Jawaban &amp; Pembahasan Mendalam
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pilih jawaban di bawah untuk memeriksa ketepatan, kunci jawaban, bobot skor, dan verifikasi langkah penyelesaian.
                  </p>
                </div>

                {activeLesson.lesson.originalPracticeQuestions.map((q, qIdx) => {
                  const chosen = selectedAnswers[q.id];
                  const isChecked = !!checkedQuestions[q.id];
                  const isCorrect = chosen === q.answerKey;

                  return (
                    <div key={q.id} className="border border-slate-200 rounded-xl p-5 space-y-4 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-900">
                          Latihan #{qIdx + 1} · {q.category} · {q.topic}
                        </span>
                        <span className="font-semibold text-amber-800">
                          Status Keaslian: {q.authenticityLabel}
                        </span>
                      </div>

                      <p className="text-sm text-slate-900 leading-relaxed font-medium">{q.question}</p>

                      {q.figuralPromptSteps && q.figuralPromptSteps.length > 0 && (
                        <div className="grid grid-cols-3 gap-3">
                          {q.figuralPromptSteps.map((step, sIdx) => (
                            <FiguralDiagramSvg key={sIdx} step={step} />
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        {OPTION_KEYS.map((opt) => {
                          const selected = chosen === opt;
                          const isKey = q.answerKey === opt;
                          let styleCls = 'border-slate-200 bg-white hover:border-slate-300';
                          if (isChecked) {
                            if (isKey) styleCls = 'border-emerald-500 bg-emerald-50';
                            else if (selected) styleCls = 'border-red-400 bg-red-50';
                          } else if (selected) {
                            styleCls = 'border-[#B91C1C] bg-red-50/40';
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setSelectedAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: opt,
                                }))
                              }
                              className={`w-full text-left p-3 rounded-lg border text-xs transition-colors flex items-start justify-between gap-3 cursor-pointer ${styleCls}`}
                            >
                              <span>
                                <span className="font-bold text-slate-900 mr-2">{opt}.</span>
                                <span className="text-slate-800">{q.options[opt]}</span>
                              </span>
                              {isChecked && q.tkpScores && (
                                <span className="font-mono font-bold text-slate-700 shrink-0">
                                  Skor {q.tkpScores[opt]}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedQuestions((prev) => ({
                              ...prev,
                              [q.id]: true,
                            }))
                          }
                          disabled={!chosen}
                          className="px-4 py-2 bg-[#B91C1C] text-white text-xs font-semibold rounded-lg hover:bg-[#991B1B] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          Periksa Kunci &amp; Pembahasan
                        </button>

                        {isChecked && (
                          <span
                            className={`text-xs font-bold ${
                              isCorrect ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {isCorrect
                              ? `Tepat! Kunci: ${q.answerKey}`
                              : `Pilihan Anda: ${chosen} · Kunci Jawaban: ${q.answerKey}`}
                          </span>
                        )}
                      </div>

                      {isChecked && (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs text-slate-700">
                          <p className="font-bold text-slate-900">
                            Kunci Jawaban: {q.answerKey} — Pembahasan Detail
                          </p>
                          <p className="leading-relaxed">{q.detailedExplanation}</p>

                          {q.mathChecks && q.mathChecks.length > 0 && (
                            <div className="pt-2 border-t border-slate-200 space-y-1">
                              {q.mathChecks.map((mc, mIdx) => (
                                <p key={mIdx} className="font-mono text-emerald-800 flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  <span>{mc.note}</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>

              {/* L: Additional Exercises */}
              <section className="space-y-3 border-t border-slate-200 pt-6">
                <h3 className="font-display text-base font-bold text-slate-900">
                  L. Latihan Mandiri Tambahan
                </h3>
                <div className="space-y-3">
                  {activeLesson.lesson.additionalExercises.map((ex, idx) => {
                    const key = `${activeLesson.id}-extra-${idx}`;
                    const open = !!revealedHints[key];
                    return (
                      <div key={key} className="p-4 border border-slate-200 rounded-xl bg-slate-50/70 space-y-2">
                        <p className="text-[11px] font-semibold text-[#B91C1C]">
                          Target Kompetensi: {ex.targetSkill}
                        </p>
                        <p className="text-sm font-medium text-slate-900">{ex.prompt}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }))
                          }
                          className="text-xs font-semibold text-slate-700 hover:text-[#B91C1C] underline cursor-pointer"
                        >
                          {open ? 'Sembunyikan Petunjuk & Panduan Jawaban' : 'Tampilkan Petunjuk & Panduan Jawaban'}
                        </button>
                        {open && (
                          <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1">
                            <p>
                              <span className="font-bold text-slate-900">Petunjuk: </span>
                              {ex.hint}
                            </p>
                            <p>
                              <span className="font-bold text-emerald-800">Panduan Jawaban: </span>
                              {ex.answerGuidance}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Footer Source Disclaimer */}
              <footer className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800">Pernyataan Kepatuhan &amp; Otoritas:</p>
                <p>{activeLesson.sourceAttribution.authorityDisclaimer}</p>
                <p>{activeLesson.sourceAttribution.copyrightNotice}</p>
              </footer>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}
