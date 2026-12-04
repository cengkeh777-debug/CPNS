import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { AlertTriangle, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  AdminUsageSnapshot,
  clearAdminCache,
  fetchAdminAuthStatus,
  fetchAdminUsage,
  loginAdmin,
  QuotaStatus,
  setupFirstRunAdmin,
  updateAdminConfig,
} from '../services/apiClient';
import { QuestionUpdateCenter } from './QuestionUpdateCenter';

interface AdminPanelSectionProps {
  user: User | null;
  onQuotaUpdate: (q: QuotaStatus) => void;
  onPublishedChange?: () => void;
}

export function AdminPanelSection({ user, onQuotaUpdate, onPublishedChange }: AdminPanelSectionProps) {
  const [adminSection, setAdminSection] = useState<'quota' | 'research'>('research');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    envPasscodeSet: boolean;
    authenticated: boolean;
    subject: string | null;
  } | null>(null);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [snapshot, setSnapshot] = useState<AdminUsageSnapshot | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Editable quota fields
  const [perUserDailyLimit, setPerUserDailyLimit] = useState(25);
  const [dailyGlobalLimit, setDailyGlobalLimit] = useState(250);
  const [rateLimitPerMinute, setRateLimitPerMinute] = useState(6);
  const [budgetAlertThresholdPct, setBudgetAlertThresholdPct] = useState(80);
  const [deepResearchEnabled, setDeepResearchEnabled] = useState(false);
  const [billingWarningAck, setBillingWarningAck] = useState(false);

  const loadStatus = useCallback(async (token: string | null) => {
    try {
      const status = await fetchAdminAuthStatus(token);
      setAuthStatus(status);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal memeriksa status administrator.');
    }
  }, []);

  const loadUsage = useCallback(async (token: string) => {
    setLoadingUsage(true);
    try {
      const data = await fetchAdminUsage(token);
      setSnapshot(data);
      setPerUserDailyLimit(data.config.perUserDailyLimit);
      setDailyGlobalLimit(data.config.dailyGlobalLimit);
      setRateLimitPerMinute(data.config.rateLimitPerMinute);
      setBudgetAlertThresholdPct(data.config.budgetAlertThresholdPct);
      setDeepResearchEnabled(data.config.deepResearchEnabled);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal memuat pemantauan penggunaan.');
    } finally {
      setLoadingUsage(false);
    }
  }, []);

  useEffect(() => {
    loadStatus(adminToken);
  }, [adminToken, loadStatus]);

  useEffect(() => {
    if (adminToken) {
      loadUsage(adminToken);
    }
  }, [adminToken, loadUsage]);

  const handleSetupPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await setupFirstRunAdmin(passcodeInput);
      setAdminToken(res.token);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal menetapkan passcode administrator.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await loginAdmin({ passcode: passcodeInput });
      setAdminToken(res.token);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Passcode administrator tidak sesuai.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    if (!user) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const idToken = await user.getIdToken();
      const res = await loginAdmin({ firebaseIdToken: idToken });
      setAdminToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Akun Google ini bukan administrator terdaftar.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaveError(null);
    setSaveMessage(null);

    if (deepResearchEnabled && !billingWarningAck && !snapshot?.config.deepResearchEnabled) {
      setSaveError(
        'Centang kotak konfirmasi Peringatan Penagihan Administrator sebelum mengaktifkan fitur layanan berbayar.'
      );
      return;
    }

    try {
      const res = await updateAdminConfig(adminToken, {
        perUserDailyLimit,
        dailyGlobalLimit,
        rateLimitPerMinute,
        budgetAlertThresholdPct,
        deepResearchEnabled,
        confirmedBillingWarning: deepResearchEnabled ? true : undefined,
      });
      setSnapshot(res.snapshot);
      setSaveMessage('Pengaturan kuota, batas kecepatan, dan pengaman biaya berhasil disimpan.');
      onQuotaUpdate({
        day: res.snapshot.day,
        usedToday: 0,
        dailyLimit: res.snapshot.config.perUserDailyLimit,
        remainingToday: res.snapshot.config.perUserDailyLimit,
        rateLimitPerMinute: res.snapshot.config.rateLimitPerMinute,
        freeModel: 'gemini-4-hydrogen',
        deepResearchEnabled: res.snapshot.config.deepResearchEnabled,
        globalUtilizationPct: res.snapshot.metrics.globalUtilizationPct,
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  const handleClearCache = async () => {
    if (!adminToken) return;
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await clearAdminCache(adminToken);
      setSnapshot(res.snapshot);
      setSaveMessage(`Cache dibersihkan (${res.cleared} entri dihapus).`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal membersihkan cache.');
    }
  };

  if (!adminToken) {
    if (!authStatus) {
      return (
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-xs text-slate-600">
          Memeriksa konfigurasi autentikasi administrator...
        </div>
      );
    }

    const needsFirstRunSetup = !authStatus.configured && !authStatus.envPasscodeSet;

    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B91C1C]">
            <ShieldCheck className="w-4 h-4" />
            <span>Panel Administrator · Pemantauan Kuota &amp; Pengaman Biaya</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {needsFirstRunSetup ? 'Aktivasi Awal Akses Administrator' : 'Masuk Panel Administrator'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Panel ini khusus memantau penggunaan Gemini API gratis, cache, batas laju permintaan, dan peringatan anggaran—tanpa fitur langganan atau penagihan peserta.
          </p>
        </div>

        {needsFirstRunSetup ? (
          <form onSubmit={handleSetupPasscode} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-setup-pass" className="block text-xs font-semibold text-slate-700">
                Tetapkan Passcode Administrator Pertama (Minimal 6 karakter)
              </label>
              <input
                id="admin-setup-pass"
                type="password"
                required
                minLength={6}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Masukkan passcode administrator baru..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full px-4 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer disabled:opacity-50"
            >
              {authLoading ? 'Menyimpan...' : 'Klaim & Buka Panel Admin'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasscodeLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-login-pass" className="block text-xs font-semibold text-slate-700">
                Passcode Administrator
              </label>
              <input
                id="admin-login-pass"
                type="password"
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Masukkan passcode administrator..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full px-4 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {authLoading ? 'Memverifikasi...' : 'Masuk Panel Admin'}
            </button>
          </form>
        )}

        {user && (
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <p className="text-xs text-slate-600">
              Atau verifikasi menggunakan akun Google Firebase Anda ({user.email}):
            </p>
            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              disabled={authLoading}
              className="w-full px-4 py-2.5 bg-white text-slate-800 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Verifikasi sebagai Admin Google
            </button>
          </div>
        )}

        {authError && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            {authError}
          </div>
        )}
      </div>
    );
  }

  const metrics = snapshot?.metrics;
  const alertState = metrics?.budgetAlertStatus ?? 'normal';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#047857]">
            Kebijakan Akses Gratis Aktif · Tanpa Langganan Peserta
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Panel Administrator — Kendali Biaya &amp; Kuota Gemini AI
          </h1>
          <p className="text-xs text-slate-600">
            Kredensial API dikelola aman di server backend oleh pemilik aplikasi. Peserta tidak pernah diminta memasukkan kunci API.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadUsage(adminToken)}
            disabled={loadingUsage}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-xs font-semibold text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="px-3.5 py-2 bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer"
          >
            Kunci Panel
          </button>
        </div>
      </div>

      {/* Admin Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Menu Panel Administrator"
        className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminSection === 'research'}
          onClick={() => setAdminSection('research')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            adminSection === 'research' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pusat Pembaruan Soal &amp; Riset Publik
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminSection === 'quota'}
          onClick={() => setAdminSection('quota')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            adminSection === 'quota' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Kuota &amp; Pengaman Biaya API
        </button>
      </div>

      {adminSection === 'research' ? (
        <QuestionUpdateCenter
          adminToken={adminToken}
          onPublishedChange={() => onPublishedChange?.()}
        />
      ) : (
        <>

      {/* Budget Alert Status Banner */}
      <div
        className={`p-4 rounded-xl border flex items-start gap-3 ${
          alertState === 'critical'
            ? 'bg-red-50 border-red-200 text-red-950'
            : alertState === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#064E3B]'
        }`}
      >
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-xs">
          <p className="font-bold">
            Status Peringatan Anggaran &amp; Kuota:{' '}
            {alertState === 'critical'
              ? 'KRITIS (100% Kuota Global Harian Tercapai)'
              : alertState === 'warning'
                ? `PERINGATAN (>= ${snapshot?.config.budgetAlertThresholdPct ?? 80}% Kuota Harian Terpakai)`
                : 'NORMAL (Dalam Batas Aman Tier Gratis)'}
          </p>
          <p className="font-mono tabular-nums">
            Pemakaian Global Hari Ini: {metrics?.dailyGlobalUsed ?? 0} / {metrics?.dailyGlobalLimit ?? 250} panggilan ({metrics?.globalUtilizationPct ?? 0}%) · Model Aktif Gratis: gemini-4-hydrogen
          </p>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500">Total Permintaan AI</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {metrics?.totalRequests ?? 0}
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            Panggilan API nyata: {metrics?.geminiApiCalls ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500">Efisiensi Cache Respons</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#047857]">
            {metrics?.cacheHitRatePct ?? 0}%
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            {metrics?.cacheHits ?? 0} hit · {metrics?.activeCachedEntries ?? 0} entri tersimpan
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500">Permintaan Diblokir Pengaman</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {(metrics?.rateLimitedBlocked ?? 0) +
              (metrics?.quotaBlocked ?? 0) +
              (metrics?.duplicateBlocked ?? 0)}
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            Rate: {metrics?.rateLimitedBlocked ?? 0} · Duplikat: {metrics?.duplicateBlocked ?? 0} · Kuota: {metrics?.quotaBlocked ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500">Estimasi Pemakaian Token</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">
            {((metrics?.estimatedInputTokens ?? 0) + (metrics?.estimatedOutputTokens ?? 0)).toLocaleString('id-ID')}
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            In: {metrics?.estimatedInputTokens ?? 0} · Out: {metrics?.estimatedOutputTokens ?? 0}
          </p>
        </div>
      </div>

      {/* Config Form + Paid Feature Warning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Pengaturan Kuota, Rate Limit &amp; Peringatan Biaya
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cfg-user-limit" className="block text-xs font-semibold text-slate-700">
                Batas Harian AI per Peserta
              </label>
              <input
                id="cfg-user-limit"
                type="number"
                min={1}
                max={500}
                value={perUserDailyLimit}
                onChange={(e) => setPerUserDailyLimit(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-global-limit" className="block text-xs font-semibold text-slate-700">
                Batas Harian Global Platform
              </label>
              <input
                id="cfg-global-limit"
                type="number"
                min={10}
                max={10000}
                value={dailyGlobalLimit}
                onChange={(e) => setDailyGlobalLimit(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-rate-limit" className="block text-xs font-semibold text-slate-700">
                Rate Limit per Menit / Peserta
              </label>
              <input
                id="cfg-rate-limit"
                type="number"
                min={1}
                max={60}
                value={rateLimitPerMinute}
                onChange={(e) => setRateLimitPerMinute(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-budget-pct" className="block text-xs font-semibold text-slate-700">
                Ambang Peringatan Anggaran (%)
              </label>
              <input
                id="cfg-budget-pct"
                type="number"
                min={50}
                max={99}
                value={budgetAlertThresholdPct}
                onChange={(e) => setBudgetAlertThresholdPct(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Paid Service Administrator Warning Gate */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-950">
                  Peringatan Administrator Sebelum Mengaktifkan Fitur Paket Berbayar
                </p>
                <p className="text-xs text-amber-900 leading-relaxed">
                  Agen <span className="font-mono">deep-research-preview-04-2026</span> memerlukan kunci API dengan paket penagihan berbayar Google Cloud. Aplikasi tidak pernah mengaktifkannya secara otomatis agar tidak terjadi tagihan tak terduga.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={deepResearchEnabled}
                onChange={(e) => setDeepResearchEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#B91C1C]"
              />
              Aktifkan Fitur Riset Mendalam (Memerlukan Paket Berbayar)
            </label>

            {deepResearchEnabled && !snapshot?.config.deepResearchEnabled && (
              <label className="flex items-center gap-2.5 text-xs text-amber-950 cursor-pointer pl-6">
                <input
                  type="checkbox"
                  checked={billingWarningAck}
                  onChange={(e) => setBillingWarningAck(e.target.checked)}
                  className="w-4 h-4 accent-[#B91C1C]"
                />
                Saya mengonfirmasi risiko biaya dan telah mengatur batas anggaran Google Cloud.
              </label>
            )}
          </div>

          {saveError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {saveError}
            </div>
          )}
          {saveMessage && (
            <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg text-xs text-[#065F46]">
              {saveMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClearCache}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan Cache Respons
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#B91C1C] text-white text-xs font-semibold rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer"
            >
              Simpan Pengaturan Kendali Biaya
            </button>
          </div>
        </form>

        {/* Infrastructure Free-Tier Checklist */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Status Infrastruktur Hemat Biaya
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-700">Model AI Utama Peserta</span>
              <span className="font-mono text-[#047857] font-semibold">gemini-4-hydrogen (Gratis)</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-700">Database &amp; Autentikasi</span>
              <span className="font-semibold text-[#047857]">Firebase Spark Plan</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-700">Layanan Berbayar Otomatis</span>
              <span className="font-semibold text-slate-800">Dinonaktifkan</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-700">Paywall / Langganan Peserta</span>
              <span className="font-semibold text-slate-800">Tidak Ada (100% Gratis)</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-700">Peserta Aktif Hari Ini</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {metrics?.activeUniqueUsersToday ?? 0}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Recent Logs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Log Aktivitas Penggunaan AI Terbaru
        </h2>
        {!snapshot || snapshot.recentLogs.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada permintaan AI yang tercatat pada sesi server ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Waktu</th>
                  <th className="py-2 px-3 font-semibold">Endpoint</th>
                  <th className="py-2 px-3 font-semibold">Model</th>
                  <th className="py-2 px-3 font-semibold">Peserta</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 pl-3 font-semibold text-right">Token (In/Out)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshot.recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-800">{log.endpoint}</td>
                    <td className="py-2 px-3 font-mono text-slate-700">{log.model}</td>
                    <td className="py-2 px-3 font-mono text-slate-600">{log.userKey}</td>
                    <td className="py-2 px-3 font-semibold">
                      <span
                        className={
                          log.status === 'cached' || log.status === 'success'
                            ? 'text-[#047857]'
                            : 'text-amber-700'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2 pl-3 text-right font-mono tabular-nums text-slate-700">
                      {log.estimatedInputTokens} / {log.estimatedOutputTokens}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
