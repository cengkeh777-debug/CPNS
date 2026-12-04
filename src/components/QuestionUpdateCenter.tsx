import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Globe,
  Info,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  addAdminMonitoredSource,
  fetchAdminResearchOverview,
  importAdminQuestionBank,
  MonitoredSource,
  publishAdminApprovedUpdates,
  refreshAdminMonitoredSource,
  ResearchItem,
  ResearchRunLog,
  ResearchScheduleStatus,
  reviewAdminResearchItem,
  runAdminPublicSearch,
  triggerAdminWeeklyCheck,
  UpdateChannel,
  updateAdminSourceApproval,
  uploadAdminResearchDocument,
  VerificationStatus,
} from '../services/apiClient';

interface QuestionUpdateCenterProps {
  adminToken: string;
  onPublishedChange: () => void;
}

const CHANNEL_META: Record<
  UpdateChannel,
  { code: string; title: string; subtitle: string }
> = {
  regulation_updates: {
    code: 'Saluran A',
    title: 'Pembaruan Regulasi & Kebijakan Resmi',
    subtitle: 'Peraturan BKN, KepmenPAN-RB, ambang batas SKD, dan aturan SSCASN/CAT.',
  },
  historical_published: {
    code: 'Saluran B',
    title: 'Soal Historis Publikasi Terbuka',
    subtitle: 'Publikasi soal terbuka berverifikasi atau ringkasan metadata hak cipta.',
  },
  ai_generated: {
    code: 'Saluran C',
    title: 'Soal Latihan Baru Berbasis AI',
    subtitle: 'Soal latihan baru disintesis dari kisi-kisi regulasi terverifikasi.',
  },
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  bkn_official: '1 · Publikasi Resmi BKN',
  jdih_panrb: '2 · JDIH PAN-RB',
  jdih_bkn: '3 · JDIH BKN',
  sscasn: '4 · Portal SSCASN',
  cat_bkn: '5 · Portal CAT BKN',
  ministry_official: '6 · Situs Kementerian/Lembaga',
  public_educational: '7 · Publikasi Pendidikan Terbuka',
  historical_public: '8 · Arsip Soal Publik Historis',
  educational_research: '9 · Sumber Riset Edukasi',
  uploaded_document: 'Dokumen Unggahan Admin',
  ai_synthesized: 'Sintesis AI Terverifikasi',
};

const SAMPLE_BANK_JSON = JSON.stringify(
  [
    {
      category: 'TWK',
      topic: 'Sistem Pemerintahan & Otonomi Daerah',
      title: 'Latihan Terbuka Prinsip NKRI dan Desentralisasi',
      summary:
        'Materi latihan konsep otonomi daerah berdasarkan UU Pemerintahan Daerah yang dipublikasikan secara terbuka pada repositori akademik.',
      question:
        'Penyerahan urusan pemerintahan oleh pemerintah pusat kepada daerah otonom berdasarkan asas otonomi dikenal sebagai...',
      options: {
        A: 'Dekonsentrasi',
        B: 'Desentralisasi',
        C: 'Tugas Pembantuan',
        D: 'Sentralisasi',
        E: 'Koordinasi Vertikal',
      },
      correctOption: 'B',
      explanation:
        'Desentralisasi adalah penyerahan urusan pemerintahan dari pemerintah pusat kepada daerah otonom berdasarkan asas otonomi.',
      sourceTitle: 'Repositori Pembelajaran Terbuka Tata Negara',
      sourceUrl: 'https://bkn.go.id/layanan-publik-contoh',
      publicationDate: '2024-10-12',
      examinationYear: 2024,
      originalPublicationEvidence:
        'Modul belajar terbuka yang dirilis sebagai bahan pendalaman materi kewarganegaraan.',
      copyrightStatus: 'open_educational',
    },
  ],
  null,
  2
);

export function QuestionUpdateCenter({ adminToken, onPublishedChange }: QuestionUpdateCenterProps) {
  const [sources, setSources] = useState<MonitoredSource[]>([]);
  const [items, setItems] = useState<ResearchItem[]>([]);
  const [schedule, setSchedule] = useState<ResearchScheduleStatus | null>(null);
  const [runLogs, setRunLogs] = useState<ResearchRunLog[]>([]);
  const [honestyStatement, setHonestyStatement] = useState<string>('');
  const [loadingOverview, setLoadingOverview] = useState(false);

  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Channel & Review Filters
  const [activeChannel, setActiveChannel] = useState<UpdateChannel>('regulation_updates');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');

  // 1. Search now state
  const [searchQuery, setSearchQuery] = useState('Nilai ambang batas SKD CPNS BKN KemenPANRB terbaru');
  const [forceRefreshSearch, setForceRefreshSearch] = useState(false);
  const [searching, setSearching] = useState(false);

  // 2. Add source URL state
  const [newSourceTitle, setNewSourceTitle] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [addingSource, setAddingSource] = useState(false);
  const [refreshingSourceId, setRefreshingSourceId] = useState<string | null>(null);
  const [runningWeekly, setRunningWeekly] = useState(false);

  // 3. Upload document state
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docSourceUrl, setDocSourceUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // 4. Import question bank state
  const [importJsonText, setImportJsonText] = useState('');
  const [importingBank, setImportingBank] = useState(false);

  // 5. Publish state
  const [publishing, setPublishing] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await fetchAdminResearchOverview(adminToken);
      setSources(data.sources);
      setItems(data.items);
      setSchedule(data.schedule);
      setRunLogs(data.runLogs);
      setHonestyStatement(data.honestyStatement);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memuat Pusat Pembaruan Soal.');
    } finally {
      setLoadingOverview(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSearchNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setActionError(null);
    setActionMsg(null);
    setSearching(true);
    try {
      const res = await runAdminPublicSearch(adminToken, {
        query: searchQuery.trim(),
        channel: activeChannel,
        forceRefresh: forceRefreshSearch,
      });
      setSources(res.sources);
      setItems(res.items);
      setSchedule(res.schedule);
      setRunLogs(res.runLogs);
      setHonestyStatement(res.honestyStatement);
      if (res.cached) {
        setActionMsg(res.message || 'Menggunakan hasil cache sumber publik untuk menghemat kuota.');
      } else {
        setActionMsg(
          `Penelusuran selesai (${CHANNEL_META[activeChannel].code}): ${res.runLog?.addedCount ?? 0} entri masuk antrean tinjauan, ${res.runLog?.duplicateSkippedCount ?? 0} duplikat dilewati, ${res.runLog?.blockedConfidentialCount ?? 0} materi rahasia diblokir.`
        );
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Penelusuran publik gagal dijalankan.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceUrl.trim()) return;
    setActionError(null);
    setActionMsg(null);
    setAddingSource(true);
    try {
      const res = await addAdminMonitoredSource(adminToken, {
        title: newSourceTitle.trim() || newSourceUrl.trim(),
        url: newSourceUrl.trim(),
      });
      setSources(res.sources);
      setNewSourceTitle('');
      setNewSourceUrl('');
      setActionMsg(`Sumber "${res.source.title}" ditambahkan dengan klasifikasi ${CLASSIFICATION_LABELS[res.source.classification]}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menambahkan URL sumber.');
    } finally {
      setAddingSource(false);
    }
  };

  const handleSourceApproval = async (id: string, status: 'approved' | 'rejected') => {
    setActionError(null);
    setActionMsg(null);
    try {
      const res = await updateAdminSourceApproval(adminToken, id, status);
      setSources(res.sources);
      setActionMsg(`Status sumber "${res.source.title}" diubah menjadi ${status === 'approved' ? 'Disetujui' : 'Ditolak'}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memperbarui status sumber.');
    }
  };

  const handleRefreshSource = async (id: string) => {
    setActionError(null);
    setActionMsg(null);
    setRefreshingSourceId(id);
    try {
      const res = await refreshAdminMonitoredSource(adminToken, id);
      setSources(res.sources);
      setItems(res.items);
      setRunLogs(res.runLogs);
      setHonestyStatement(res.honestyStatement);
      setActionMsg(
        `Penyegaran "${res.source.title}" (${res.source.lastAccessStatus === 'accessible' ? 'Dapat Diakses' : 'Tidak Dapat Diakses'}): ${res.source.lastAccessNote}`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyegarkan sumber.');
    } finally {
      setRefreshingSourceId(null);
    }
  };

  const handleWeeklyCheck = async (force: boolean) => {
    setActionError(null);
    setActionMsg(null);
    setRunningWeekly(true);
    try {
      const res = await triggerAdminWeeklyCheck(adminToken, force);
      setSchedule(res.schedule);
      setSources(res.sources);
      setItems(res.items);
      setRunLogs(res.runLogs);
      setHonestyStatement(res.honestyStatement);
      setActionMsg(
        res.skipped
          ? res.reason || 'Pemantauan mingguan dilewati.'
          : `Pemantauan mingguan sumber resmi selesai: ${res.runLog?.addedCount ?? 0} entri baru ditambahkan.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menjalankan pemantauan mingguan.');
    } finally {
      setRunningWeekly(false);
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) return;
    setActionError(null);
    setActionMsg(null);
    setUploadingDoc(true);
    try {
      const res = await uploadAdminResearchDocument(adminToken, {
        file: docFile,
        channel: activeChannel,
        sourceUrl: docSourceUrl.trim() || undefined,
      });
      setItems(res.items);
      setRunLogs(res.runLogs);
      setDocFile(null);
      setDocSourceUrl('');
      setActionMsg(
        `Dokumen diproses ke ${CHANNEL_META[activeChannel].code}: ${res.runLog.addedCount} entri menunggu tinjauan, ${res.runLog.blockedConfidentialCount} diblokir.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memproses dokumen.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleImportBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJsonText.trim()) return;
    setActionError(null);
    setActionMsg(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importJsonText);
    } catch {
      setActionError('Format JSON bank soal tidak valid.');
      return;
    }
    if (!Array.isArray(parsed)) {
      setActionError('JSON bank soal harus berupa array [...].');
      return;
    }

    setImportingBank(true);
    try {
      const res = await importAdminQuestionBank(adminToken, {
        channel: activeChannel,
        items: parsed,
      });
      setItems(res.items);
      setRunLogs(res.runLogs);
      setActionMsg(
        `Impor bank soal selesai: ${res.runLog.addedCount} entri masuk antrean tinjauan, ${res.runLog.duplicateSkippedCount} duplikat dilewati, ${res.runLog.blockedConfidentialCount} materi rahasia diblokir, ${res.rejectedInvalidUrlCount} URL tidak sah ditolak.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengimpor bank soal.');
    } finally {
      setImportingBank(false);
    }
  };

  const handleReviewItem = async (id: string, decision: 'approved' | 'rejected') => {
    setActionError(null);
    setActionMsg(null);
    try {
      const res = await reviewAdminResearchItem(adminToken, id, decision);
      setItems(res.items);
      setActionMsg(
        `Entri "${res.item.title}" ditandai ${decision === 'approved' ? 'Disetujui (siap diterbitkan)' : 'Ditolak'}.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal meninjau entri.');
    }
  };

  const handlePublishApproved = async () => {
    setActionError(null);
    setActionMsg(null);
    setPublishing(true);
    try {
      const res = await publishAdminApprovedUpdates(adminToken);
      setItems(res.items);
      onPublishedChange();
      setActionMsg(
        res.publishedCount > 0
          ? `${res.publishedCount} pembaruan yang disetujui berhasil diterbitkan ke halaman peserta.`
          : 'Tidak ada item berstatus Disetujui yang siap diterbitkan.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menerbitkan pembaruan.');
    } finally {
      setPublishing(false);
    }
  };

  const channelCounts = useMemo(() => {
    const counts: Record<UpdateChannel, number> = {
      regulation_updates: 0,
      historical_published: 0,
      ai_generated: 0,
    };
    for (const item of items) {
      counts[item.channel] += 1;
    }
    return counts;
  }, [items]);

  const approvedReadyCount = useMemo(
    () => items.filter((i) => i.verificationStatus === 'approved').length,
    [items]
  );

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (item.channel !== activeChannel) return false;
      if (statusFilter !== 'ALL' && item.verificationStatus !== statusFilter) return false;
      return true;
    });
  }, [items, activeChannel, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Honesty Scope & Compliance Disclosure */}
      <div className="p-4 bg-slate-900 text-slate-100 rounded-xl flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed">
            <p className="font-bold text-white">
              Mesin Riset Publik Terindeks (Google Search Grounding &amp; URL Context · Tier Gratis)
            </p>
            <p className="text-slate-200">
              {honestyStatement ||
                'Hasil riset hanya mencerminkan sumber publik terindeks yang dapat diakses dan diproses pada saat penelusuran, bukan seluruh internet.'}
            </p>
            <p className="text-slate-300">
              Kepatuhan Hak Cipta &amp; Keaslian: Soal tidak resmi tidak pernah disebut Soal Asli BKN. Materi bocoran ditolak otomatis, dan koleksi komersial berhak cipta hanya disimpan ringkasan serta tautan sumbernya.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          disabled={loadingOverview}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Segarkan Data
        </button>
      </div>

      {/* Feedback Banner */}
      {actionError && (
        <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900">
          {actionError}
        </div>
      )}
      {actionMsg && (
        <div className="p-3.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-xs text-[#065F46]">
          {actionMsg}
        </div>
      )}

      {/* 3 Separate Update Channels Switcher + Publish Button */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Tiga Saluran Pusat Pembaruan Soal (Question Update Center)
            </h2>
            <p className="text-xs text-slate-600">
              Pilih saluran pembaruan untuk menelusuri sumber, mengimpor dokumen/bank soal, meninjau metadata verifikasi, dan menerbitkan.
            </p>
          </div>

          <button
            type="button"
            onClick={handlePublishApproved}
            disabled={publishing || approvedReadyCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#047857] text-white text-xs font-semibold rounded-lg hover:bg-[#065F46] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Terbitkan Pembaruan Disetujui ({approvedReadyCount})
          </button>
        </div>

        <div role="tablist" aria-label="Saluran Pembaruan Soal" className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['regulation_updates', 'historical_published', 'ai_generated'] as UpdateChannel[]).map((ch) => {
            const meta = CHANNEL_META[ch];
            const selected = activeChannel === ch;
            return (
              <button
                key={ch}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveChannel(ch)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-bold ${selected ? 'text-amber-300' : 'text-[#B91C1C]'}`}>
                    {meta.code}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    {channelCounts[ch]} entri
                  </span>
                </div>
                <p className="text-sm font-bold mt-1">{meta.title}</p>
                <p className={`text-xs mt-1 leading-relaxed ${selected ? 'text-slate-300' : 'text-slate-600'}`}>
                  {meta.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search Now + Weekly Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Search Now Form */}
        <form
          onSubmit={handleSearchNow}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900">
              Cari Sekarang di Sumber Publik Terindeks
            </h3>
            <span className="text-xs font-semibold text-[#B91C1C]">
              Target: {CHANNEL_META[activeChannel].code}
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="research-search-query" className="block text-xs font-semibold text-slate-700">
              Kueri Penelusuran Publik (Prioritas BKN, JDIH PANRB, JDIH BKN, SSCASN, CAT BKN, Kemdikbud/PTN)
            </label>
            <input
              id="research-search-query"
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Contoh: KepmenPANRB nilai ambang batas SKD CPNS terbaru..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={forceRefreshSearch}
                onChange={(e) => setForceRefreshSearch(e.target.checked)}
                className="w-4 h-4 accent-[#B91C1C]"
              />
              Abaikan cache sumber 12 jam (pencarian ulang paksa)
            </label>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#B91C1C] text-white text-xs font-semibold rounded-lg hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              {searching ? 'Menelusuri Web Publik...' : 'Cari Sekarang'}
            </button>
          </div>
        </form>

        {/* Weekly Official Monitoring Schedule */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#B91C1C]" />
              Pemantauan Mingguan Terjadwal
            </h3>
            <span className="text-xs font-semibold text-[#047857]">Interval 7 Hari</span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-600">
            <p>
              Pemantauan otomatis hanya berjalan pada sumber resmi teratas jika kuota layanan harian berada dalam batas aman.
            </p>
            <p className="font-mono tabular-nums text-slate-800">
              Terakhir: {schedule?.lastScheduledRunAt ? new Date(schedule.lastScheduledRunAt).toLocaleString('id-ID') : 'Belum pernah dijalankan'}
            </p>
            <p className="font-mono tabular-nums text-slate-800">
              Status Jadwal: {schedule?.dueNow ? 'Jatuh tempo (Siap dicek dalam kuota)' : 'Menunggu siklus berikutnya'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleWeeklyCheck(false)}
              disabled={runningWeekly}
              className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {runningWeekly ? 'Memeriksa...' : 'Cek Jadwal Mingguan'}
            </button>
            <button
              type="button"
              onClick={() => handleWeeklyCheck(true)}
              disabled={runningWeekly}
              className="px-3.5 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              Cek Manual Sekarang
            </button>
          </div>
        </aside>
      </div>

      {/* Monitored Sources + Add Source URL + Refresh Source + Approve/Reject Source */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Daftar Sumber Publik Terpantau (Prioritas Resmi 1–9)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Tambahkan URL sumber publik, setujui atau tolak sumber, dan segarkan untuk memeriksa keterjangkauan aktual.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="sm:col-span-4 space-y-1">
            <label htmlFor="add-src-title" className="block text-xs font-semibold text-slate-700">
              Judul Sumber
            </label>
            <input
              id="add-src-title"
              type="text"
              value={newSourceTitle}
              onChange={(e) => setNewSourceTitle(e.target.value)}
              placeholder="Misal: JDIH Kemenkumham / Portal PTN"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-6 space-y-1">
            <label htmlFor="add-src-url" className="block text-xs font-semibold text-slate-700">
              URL Sumber Publik (HTTPS/HTTP)
            </label>
            <input
              id="add-src-url"
              type="url"
              required
              value={newSourceUrl}
              onChange={(e) => setNewSourceUrl(e.target.value)}
              placeholder="https://jdih.menpan.go.id/..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={addingSource}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah URL
            </button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Klasifikasi</th>
                <th className="py-2 px-3 font-semibold">Sumber &amp; URL</th>
                <th className="py-2 px-3 font-semibold">Status Sumber</th>
                <th className="py-2 px-3 font-semibold">Aksesibilitas</th>
                <th className="py-2 pl-3 font-semibold text-right">Kontrol Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sources.map((src) => (
                <tr key={src.id}>
                  <td className="py-3 pr-3 font-medium text-slate-700 whitespace-nowrap">
                    {CLASSIFICATION_LABELS[src.classification] ?? src.classification}
                  </td>
                  <td className="py-3 px-3 space-y-0.5 max-w-xs">
                    <p className="font-semibold text-slate-900">{src.title}</p>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#B91C1C] hover:underline break-all"
                    >
                      {src.url}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-semibold">
                    <span
                      className={
                        src.approvalStatus === 'approved'
                          ? 'text-[#047857]'
                          : src.approvalStatus === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }
                    >
                      {src.approvalStatus === 'approved'
                        ? 'Disetujui'
                        : src.approvalStatus === 'rejected'
                          ? 'Ditolak'
                          : 'Menunggu'}
                    </span>
                  </td>
                  <td className="py-3 px-3 space-y-0.5 max-w-xs">
                    <p
                      className={`font-semibold ${
                        src.lastAccessStatus === 'accessible'
                          ? 'text-[#047857]'
                          : src.lastAccessStatus === 'inaccessible'
                            ? 'text-red-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {src.lastAccessStatus === 'accessible'
                        ? 'Dapat Diakses'
                        : src.lastAccessStatus === 'inaccessible'
                          ? 'Tidak Dapat Diakses'
                          : 'Belum Dicek'}
                    </p>
                    <p className="text-[11px] text-slate-500">{src.lastAccessNote}</p>
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRefreshSource(src.id)}
                        disabled={refreshingSourceId === src.id || src.approvalStatus === 'rejected'}
                        className="px-2.5 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        {refreshingSourceId === src.id ? 'Menyegarkan...' : 'Segarkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSourceApproval(src.id, 'approved')}
                        className="px-2.5 py-1.5 bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] rounded-md hover:bg-[#D1FAE5] cursor-pointer"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSourceApproval(src.id, 'rejected')}
                        className="px-2.5 py-1.5 bg-red-50 border border-red-200 text-red-700 rounded-md hover:bg-red-100 cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Upload Document + Import Question Bank */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={handleUploadDoc} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <FileUp className="w-4 h-4 text-[#B91C1C]" />
              Unggah Dokumen ke Antrean ({CHANNEL_META[activeChannel].code})
            </h3>
            <p className="text-xs text-slate-600">
              Ekstrak regulasi atau soal publik dari berkas .pdf, .docx, .xlsx, atau .pptx ke antrean tinjauan.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="admin-doc-file" className="block text-xs font-semibold text-slate-700">
                Berkas Dokumen (Maks. 12 MB)
              </label>
              <input
                id="admin-doc-file"
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 file:bg-slate-50 file:font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-doc-url" className="block text-xs font-semibold text-slate-700">
                URL Publik Asal Dokumen (Opsional)
              </label>
              <input
                id="admin-doc-url"
                type="url"
                value={docSourceUrl}
                onChange={(e) => setDocSourceUrl(e.target.value)}
                placeholder="https://jdih.menpan.go.id/..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!docFile || uploadingDoc}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploadingDoc ? 'Mengekstrak Dokumen...' : 'Unggah & Ekstrak ke Tinjauan'}
          </button>
        </form>

        <form onSubmit={handleImportBank} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-slate-900">
                Impor Bank Soal JSON Terverifikasi
              </h3>
              <p className="text-xs text-slate-600">
                Setiap item wajib memiliki metadata sumber, URL publik sah, dan bukti publikasi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImportJsonText(SAMPLE_BANK_JSON)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-md shrink-0 cursor-pointer"
            >
              Isi Contoh JSON
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="import-bank-json" className="sr-only">
              JSON Bank Soal
            </label>
            <textarea
              id="import-bank-json"
              rows={5}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='Tempel array JSON bank soal di sini, atau klik "Isi Contoh JSON"...'
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={!importJsonText.trim() || importingBank}
            className="px-4 py-2 bg-[#B91C1C] text-white text-xs font-semibold rounded-lg hover:bg-[#991B1B] disabled:opacity-50 cursor-pointer"
          >
            {importingBank ? 'Mengimpor...' : 'Impor Bank Soal ke Antrean'}
          </button>
        </form>
      </div>

      {/* Review Queue & Mandatory Source Verification Metadata */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Tinjau Soal &amp; Pembaruan — {CHANNEL_META[activeChannel].title}
            </h3>
            <p className="text-xs text-slate-600">
              Periksa seluruh metadata verifikasi sumber sebelum menyetujui dan menerbitkan ke peserta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            {(
              [
                ['ALL', 'Semua'],
                ['pending_review', 'Menunggu Tinjauan'],
                ['approved', 'Disetujui'],
                ['published', 'Diterbitkan'],
                ['rejected', 'Ditolak'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  statusFilter === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Belum ada entri pada {CHANNEL_META[activeChannel].code} dengan filter status ini. Gunakan "Cari Sekarang", "Unggah Dokumen", atau "Impor Bank Soal" untuk menambahkan kandidat pembaruan.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleItems.map((item) => (
              <article key={item.id} className="border border-slate-200 rounded-xl p-5 space-y-4 bg-slate-50/40">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-bold text-[#B91C1C]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">{item.authenticityLabel}</span>
                    </div>
                    <h4 className="font-display text-base font-bold text-slate-900">{item.title}</h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-bold ${
                        item.verificationStatus === 'published'
                          ? 'text-[#047857]'
                          : item.verificationStatus === 'approved'
                            ? 'text-blue-700'
                            : item.verificationStatus === 'rejected'
                              ? 'text-red-700'
                              : 'text-amber-700'
                      }`}
                    >
                      {item.verificationStatus === 'published'
                        ? 'Diterbitkan'
                        : item.verificationStatus === 'approved'
                          ? 'Disetujui'
                          : item.verificationStatus === 'rejected'
                            ? 'Ditolak'
                            : 'Menunggu Tinjauan'}
                    </span>

                    {item.verificationStatus !== 'published' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReviewItem(item.id, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-semibold rounded-md hover:bg-[#D1FAE5] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewItem(item.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-md hover:bg-red-100 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{item.summary}</p>

                {item.summaryOnly && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-950 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Mode Ringkasan &amp; Tautan Saja (Summary-Only): Penyalinan teks soal penuh dinonaktifkan untuk menghormati hak cipta sumber.
                    </span>
                  </div>
                )}

                {item.question && !item.summaryOnly && (
                  <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2 text-xs">
                    <p className="font-semibold text-slate-900">{item.question}</p>
                    {item.options && (
                      <ul className="space-y-1 text-slate-700">
                        {(['A', 'B', 'C', 'D', 'E'] as const).map((k) => (
                          <li key={k}>
                            <span className="font-mono font-bold">{k}.</span> {item.options![k]}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.correctOption && (
                      <p className="font-semibold text-[#047857]">Kunci: {item.correctOption}</p>
                    )}
                  </div>
                )}

                {/* Mandatory Source Verification Metadata Grid */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <dt className="text-slate-500">Judul &amp; URL Sumber</dt>
                    <dd className="font-medium text-slate-900 mt-0.5 break-all">
                      {item.sourceTitle} ·{' '}
                      {item.sourceUrl.startsWith('http') ? (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#B91C1C] hover:underline"
                        >
                          {item.sourceUrl}
                        </a>
                      ) : (
                        <span className="font-mono">{item.sourceUrl}</span>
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
                    <dt className="text-slate-500">Klasifikasi &amp; Hak Cipta</dt>
                    <dd className="text-slate-900 mt-0.5">
                      {CLASSIFICATION_LABELS[item.sourceClassification] ?? item.sourceClassification} · {item.copyrightStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Bukti Publikasi Asal</dt>
                    <dd className="text-slate-800 mt-0.5">{item.originalPublicationEvidence}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent Research Run Logs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
          <Globe className="w-4 h-4 text-slate-700" />
          Log Penelusuran &amp; Sumber Tidak Terjangkau
        </h3>
        {runLogs.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada aktivitas riset pada sesi server ini.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {runLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-slate-900">
                    [{log.trigger}] {log.queryOrUrl}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {new Date(log.timestamp).toLocaleTimeString('id-ID')} · +{log.addedCount} baru · {log.duplicateSkippedCount} duplikat · {log.blockedConfidentialCount} diblokir
                  </span>
                </div>
                {log.inaccessibleSources.length > 0 && (
                  <p className="text-red-700">
                    Sumber tidak dapat diakses: {log.inaccessibleSources.map((s) => `${s.url} (${s.reason})`).join('; ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
