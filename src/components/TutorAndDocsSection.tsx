import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Globe,
  MessageSquare,
  Send,
  Upload,
} from 'lucide-react';
import {
  analyzeUploadedDocument,
  pollDeepResearchJob,
  QuotaStatus,
  sendTutorMessage,
  startDeepResearchJob,
} from '../services/apiClient';
import { ActiveTab } from './TopNav';

interface TutorAndDocsSectionProps {
  candidateUid?: string;
  quotaStatus: QuotaStatus | null;
  onQuotaUpdate: (q: QuotaStatus) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
  cached?: boolean;
}

export function TutorAndDocsSection({
  candidateUid,
  quotaStatus,
  onQuotaUpdate,
  onNavigateTab,
}: TutorAndDocsSectionProps) {
  const [subMode, setSubMode] = useState<'tutor' | 'documents' | 'deep-research'>('tutor');

  // AI Tutor state
  const [focusCategory, setFocusCategory] = useState<'UMUM' | 'TWK' | 'TIU' | 'TKP'>('UMUM');
  const [tutorInput, setTutorInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Halo! Saya Gemini AI Tutor gratis untuk persiapan CPNS SKD. Tanyakan pasal UUD 1945, trik berhitung TIU, atau strategi memilih opsi skor 5 pada TKP.',
    },
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);

  // Document Analyzer state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docTaskType, setDocTaskType] = useState<'summary' | 'extract' | 'qa'>('summary');
  const [docQuestion, setDocQuestion] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<{
    fileName: string;
    analysis: string;
    structuredPoints: Array<{ topic: string; category: string; keyFact: string }>;
    cached: boolean;
    model: string;
  } | null>(null);

  // Deep Research state
  const [researchTopic, setResearchTopic] = useState('');
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [researchStatus, setResearchStatus] = useState<string | null>(null);
  const [researchThoughts, setResearchThoughts] = useState<string[]>([]);
  const [researchQueries, setResearchQueries] = useState<string[]>([]);
  const [researchReport, setResearchReport] = useState<string>('');

  useEffect(() => {
    if (!interactionId || researchStatus === 'completed' || researchStatus === 'failed') return;
    const poll = window.setInterval(async () => {
      try {
        const res = await pollDeepResearchJob(interactionId);
        setResearchStatus(res.status);
        setResearchThoughts(res.thoughts);
        setResearchQueries(res.searchQueries);
        if (res.reportText) setResearchReport(res.reportText);
        if (res.status === 'completed' || res.status === 'failed') {
          setResearchLoading(false);
          if (res.error) setResearchError(res.error);
          window.clearInterval(poll);
        }
      } catch (err) {
        setResearchError(err instanceof Error ? err.message : 'Gagal memantau riset mendalam.');
        setResearchLoading(false);
        window.clearInterval(poll);
      }
    }, 6000);
    return () => window.clearInterval(poll);
  }, [interactionId, researchStatus]);

  const handleSendTutor = async (textOverride?: string) => {
    const msg = (textOverride ?? tutorInput).trim();
    if (msg.length < 2 || tutorLoading) return;

    setTutorError(null);
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text: msg };
    const prevTurns = chatHistory.filter((c) => c.id !== 'welcome');
    setChatHistory((prev) => [...prev, userTurn]);
    if (!textOverride) setTutorInput('');
    setTutorLoading(true);

    try {
      const res = await sendTutorMessage({
        message: msg,
        history: prevTurns.map((t) => ({ role: t.role, text: t.text })),
        focusCategory,
        candidateUid,
      });
      setChatHistory((prev) => [
        ...prev,
        { id: `m-${Date.now()}`, role: 'model', text: res.reply, cached: res.cached },
      ]);
      onQuotaUpdate(res.quota);
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'Gagal menghubungi AI Tutor.');
    } finally {
      setTutorLoading(false);
    }
  };

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setDocError('Pilih berkas .pdf, .docx, .xlsx, atau .pptx terlebih dahulu.');
      return;
    }
    setDocError(null);
    setDocLoading(true);
    try {
      const res = await analyzeUploadedDocument({
        file: selectedFile,
        taskType: docTaskType,
        question: docTaskType === 'qa' ? docQuestion : undefined,
        candidateUid,
      });
      setDocResult(res);
      onQuotaUpdate(res.quota);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Gagal menganalisis berkas.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleStartDeepResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (researchTopic.trim().length < 5) return;
    setResearchError(null);
    setResearchLoading(true);
    setResearchReport('');
    setResearchThoughts([]);
    setResearchQueries([]);
    try {
      const started = await startDeepResearchJob({
        topic: researchTopic.trim(),
        candidateUid,
      });
      setInteractionId(started.interactionId);
      setResearchStatus(started.status);
      onQuotaUpdate(started.quota);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Gagal memulai riset mendalam.');
      setResearchLoading(false);
    }
  };

  const starterPrompts = [
    'Jelaskan perbedaan wewenang MK dan MA dalam UUD 1945',
    'Berikan trik cepat menghitung soal perbandingan berbalik nilai TIU',
    'Bagaimana cara membedakan opsi skor 5 dan skor 4 di soal TKP Pelayanan Publik?',
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            AI Tutor, Analisis Dokumen &amp; Riset Kebijakan
          </h1>
          <p className="text-sm text-slate-600">
            Tutor interaktif &amp; analisis dokumen (.pdf, .docx, .xlsx, .pptx) berjalan gratis dengan model {quotaStatus?.freeModel ?? 'gemini-4-hydrogen'}.
          </p>
        </div>

        <div role="tablist" aria-label="Alat AI Belajar" className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'tutor'}
            onClick={() => setSubMode('tutor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subMode === 'tutor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            AI Tutor Gratis
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'documents'}
            onClick={() => setSubMode('documents')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subMode === 'documents' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Analisis Dokumen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'deep-research'}
            onClick={() => setSubMode('deep-research')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subMode === 'deep-research' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Riset Mendalam
          </button>
        </div>
      </div>

      {/* Mode 1: AI Tutor */}
      {subMode === 'tutor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="space-y-2">
              <label htmlFor="tutor-focus" className="block text-xs font-bold text-slate-800">
                Fokus Subtes Tutor
              </label>
              <select
                id="tutor-focus"
                value={focusCategory}
                onChange={(e) => setFocusCategory(e.target.value as 'UMUM' | 'TWK' | 'TIU' | 'TKP')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="UMUM">Semua Subtes SKD</option>
                <option value="TWK">TWK (Wawasan Kebangsaan)</option>
                <option value="TIU">TIU (Intelegensia Umum)</option>
                <option value="TKP">TKP (Karakteristik Pribadi)</option>
              </select>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-800">Pertanyaan Cepat</p>
              <div className="space-y-2">
                {starterPrompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSendTutor(p)}
                    className="w-full text-left p-3 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-mono tabular-nums">
                Sisa kuota hari ini: {quotaStatus ? `${quotaStatus.remainingToday}/${quotaStatus.dailyLimit}` : '25/25'}
              </p>
              <p>Batas laju: {quotaStatus?.rateLimitPerMinute ?? 6} permintaan/menit (respons identik dilayani dari cache).</p>
            </div>
          </aside>

          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[480px]">
            <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[460px]">
              {chatHistory.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      turn.role === 'user'
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    {turn.text}
                  </div>
                  {turn.cached && (
                    <span className="text-[11px] text-[#047857] mt-1 font-medium">
                      Dari cache hemat kuota
                    </span>
                  )}
                </div>
              ))}
              {tutorLoading && (
                <div className="text-xs text-slate-500 italic">AI Tutor sedang menyusun jawaban...</div>
              )}
            </div>

            {tutorError && (
              <div role="alert" className="mx-5 mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {tutorError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendTutor();
              }}
              className="p-4 border-t border-slate-200 flex items-center gap-3"
            >
              <label htmlFor="tutor-msg" className="sr-only">
                Tulis pertanyaan untuk AI Tutor
              </label>
              <input
                id="tutor-msg"
                type="text"
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder="Tanyakan materi TWK, trik soal TIU, atau strategi TKP..."
                className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
              />
              <button
                type="submit"
                disabled={tutorLoading || tutorInput.trim().length < 2}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                Kirim
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Mode 2: Document & File Analysis */}
      {subMode === 'documents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAnalyzeDoc}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Unggah Dokumen Materi / Kisi-Kisi
              </h2>
              <p className="text-xs text-slate-600">
                Mendukung PDF (.pdf), Word (.docx), Excel (.xlsx), dan PowerPoint (.pptx) hingga 12 MB melalui Gemini tier gratis.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="doc-upload" className="block text-xs font-semibold text-slate-700">
                Pilih Berkas Dokumen
              </label>
              <label
                htmlFor="doc-upload"
                className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100/70 transition-colors cursor-pointer text-center gap-2"
              >
                <Upload className="w-6 h-6 text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">
                  {selectedFile ? selectedFile.name : 'Klik untuk memilih berkas (.pdf, .docx, .xlsx, .pptx)'}
                </span>
                {selectedFile && (
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </span>
                )}
                <input
                  id="doc-upload"
                  type="file"
                  accept=".pdf,.docx,.xlsx,.pptx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="doc-task" className="block text-xs font-semibold text-slate-700">
                Jenis Analisis
              </label>
              <select
                id="doc-task"
                value={docTaskType}
                onChange={(e) => setDocTaskType(e.target.value as 'summary' | 'extract' | 'qa')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="summary">Ringkas Poin Kunci CPNS</option>
                <option value="extract">Ekstrak Data &amp; Kisi-Kisi Terstruktur</option>
                <option value="qa">Tanya Jawab Berdasarkan Isi Berkas</option>
              </select>
            </div>

            {docTaskType === 'qa' && (
              <div className="space-y-1.5">
                <label htmlFor="doc-q" className="block text-xs font-semibold text-slate-700">
                  Pertanyaan Spesifik tentang Berkas
                </label>
                <textarea
                  id="doc-q"
                  rows={3}
                  value={docQuestion}
                  onChange={(e) => setDocQuestion(e.target.value)}
                  placeholder="Contoh: Apa saja syarat passing grade yang tercantum di halaman 2?"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            )}

            {docError && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {docError}
              </div>
            )}

            <button
              type="submit"
              disabled={docLoading}
              className="w-full px-4 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {docLoading ? 'Menganalisis Dokumen...' : 'Analisis Dokumen Gratis'}
            </button>
          </form>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5 min-h-[360px]">
            {!docResult ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                <FileText className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-semibold text-slate-800">Belum Ada Hasil Analisis Dokumen</p>
                <p className="text-xs text-slate-500 max-w-md">
                  Unggah modul PDF, catatan Word, rekap nilai Excel, atau presentasi PowerPoint untuk dirangkum dan diekstrak menjadi poin belajar CPNS.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {docResult.fileName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Model: {docResult.model} · {docResult.cached ? 'Dari Cache Hemat Kuota' : 'Analisis Baru'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-900">Ringkasan / Jawaban Grounded</h4>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {docResult.analysis}
                  </p>
                </div>

                {docResult.structuredPoints.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-900">Ekstraksi Poin Terstruktur</h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3 font-semibold">Kategori</th>
                            <th className="py-2.5 px-3 font-semibold">Topik</th>
                            <th className="py-2.5 px-3 font-semibold">Fakta Kunci</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {docResult.structuredPoints.map((pt, i) => (
                            <tr key={`${pt.topic}-${i}`}>
                              <td className="py-2.5 px-3 font-semibold text-[#B91C1C] whitespace-nowrap">
                                {pt.category}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-900">{pt.topic}</td>
                              <td className="py-2.5 px-3 text-slate-700">{pt.keyFact}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mode 3: Deep Research (Paid-Plan Protected Feature) */}
      {subMode === 'deep-research' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-amber-950">
                  Peringatan Layanan Berbayar (Gemini Deep Research Agent)
                </h2>
                <p className="text-xs text-amber-900 leading-relaxed">
                  Fitur Riset Mendalam menggunakan agen <span className="font-mono">deep-research-preview-04-2026</span> yang memerlukan kunci API Gemini dengan paket berbayar aktif. Untuk mencegah biaya Google Cloud tak terduga, fitur ini dinonaktifkan secara default hingga diaktifkan oleh Administrator di Panel Admin.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('panel-admin')}
              className="px-3.5 py-2 bg-amber-900 text-white text-xs font-semibold rounded-lg hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kelola di Panel Admin
            </button>
          </div>

          {!quotaStatus?.deepResearchEnabled ? (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <p className="text-sm font-semibold text-slate-900">
                Status Saat Ini: Dinonaktifkan (Mode Hemat Biaya Aktif)
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Seluruh peserta tetap dapat menggunakan materi TWK/TIU/TKP, bank soal publik, AI Tutor, dan Analisis Dokumen secara gratis tanpa mengaktifkan layanan berbayar ini.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleStartDeepResearch} className="space-y-3">
                <label htmlFor="dr-topic" className="block text-xs font-semibold text-slate-700">
                  Topik Riset Mendalam Regulasi &amp; Kebijakan ASN
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="dr-topic"
                    type="text"
                    value={researchTopic}
                    onChange={(e) => setResearchTopic(e.target.value)}
                    placeholder="Contoh: Analisis perubahan kisi-kisi SKD KemenPAN-RB dan regulasi ASN terbaru"
                    className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={researchLoading || researchTopic.trim().length < 5}
                    className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {researchLoading ? 'Riset Berjalan...' : 'Jalankan Riset Mendalam'}
                  </button>
                </div>
              </form>

              {researchError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                  {researchError}
                </div>
              )}

              {(researchStatus || researchReport) && (
                <div className="space-y-4 p-5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">
                      Status Agen: {researchStatus || 'memulai'}
                    </span>
                    <span className="font-mono">ID: {interactionId}</span>
                  </div>

                  {researchQueries.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-700">Penelusuran Sumber Web:</p>
                      <ul className="text-xs text-slate-600 list-disc pl-5">
                        {researchQueries.map((q, i) => (
                          <li key={`${q}-${i}`}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {researchThoughts.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-700">Jejak Penalaran Agen:</p>
                      <div className="text-xs text-slate-600 space-y-1">
                        {researchThoughts.map((t, i) => (
                          <p key={i}>{t}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {researchReport && (
                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <p className="text-xs font-bold text-slate-900">Temuan &amp; Laporan Riset</p>
                      <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                        {researchReport}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
