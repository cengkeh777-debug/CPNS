import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AdminPanelSection } from './components/AdminPanelSection';
import { CatSimulationSection } from './components/CatSimulationSection';
import { CurriculumSection } from './components/CurriculumSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PracticeBankSection } from './components/PracticeBankSection';
import { ActiveTab, TopNav } from './components/TopNav';
import { TutorAndDocsSection } from './components/TutorAndDocsSection';
import { VideoLearningSection } from './components/VideoLearningSection';
import { LearningModule } from './data/cpnsCurriculum';
import {
  fetchPublishedResearchUpdates,
  fetchQuotaStatus,
  QuotaStatus,
  ResearchItem,
} from './services/apiClient';
import {
  auth,
  ensureCandidateProfile,
  loadCatResultsFromFirestore,
  loadModuleProgressFromFirestore,
  saveCatResultToFirestore,
  saveModuleProgressToFirestore,
  signInWithGoogle,
  signOutCandidate,
  StoredCatSummary,
  testFirestoreConnection,
} from './services/firebaseClient';
import { CatAnalysisResult } from './utils/cpnsScoring';

const LOCAL_PROGRESS_KEY = 'cpns_master_completed_modules_v1';
const LOCAL_CAT_HISTORY_KEY = 'cpns_master_cat_history_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('materi');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_PROGRESS_KEY, [])
  );
  const [catHistory, setCatHistory] = useState<StoredCatSummary[]>(() =>
    readLocalJson<StoredCatSummary[]>(LOCAL_CAT_HISTORY_KEY, [])
  );
  const [quotaStatus, setQuotaStatus] = useState<QuotaStatus | null>(null);
  const [publishedUpdates, setPublishedUpdates] = useState<ResearchItem[]>([]);
  const [honestyStatement, setHonestyStatement] = useState<string>('');

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  const refreshQuota = useCallback(async (uid?: string) => {
    try {
      const q = await fetchQuotaStatus(uid);
      setQuotaStatus(q);
    } catch {
      // Server might be restarting briefly; keep current status
    }
  }, []);

  const refreshPublishedUpdates = useCallback(async () => {
    try {
      const res = await fetchPublishedResearchUpdates();
      setPublishedUpdates(res.items);
      setHonestyStatement(res.honestyStatement);
    } catch {
      // Server might be restarting briefly
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      refreshQuota(nextUser?.uid);

      if (nextUser) {
        try {
          await ensureCandidateProfile(nextUser);
          const [remoteProgress, remoteCats] = await Promise.all([
            loadModuleProgressFromFirestore(nextUser.uid),
            loadCatResultsFromFirestore(nextUser.uid),
          ]);

          setCompletedModuleIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteProgress]));
            window.localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(merged));
            return merged;
          });

          if (remoteCats.length > 0) {
            setCatHistory(remoteCats);
            window.localStorage.setItem(LOCAL_CAT_HISTORY_KEY, JSON.stringify(remoteCats));
          }
        } catch (err) {
          console.error('Sinkronisasi Firestore tertunda:', err);
        }
      }
    });
    return () => unsubscribe();
  }, [refreshQuota]);

  useEffect(() => {
    refreshQuota(user?.uid);
    refreshPublishedUpdates();
  }, [activeTab, refreshPublishedUpdates, refreshQuota, user?.uid]);

  const handleSignIn = async () => {
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? `Masuk Google dibatalkan atau tertunda (${err.message}). Anda tetap dapat belajar gratis tanpa login.`
          : 'Gagal masuk dengan Google.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutCandidate();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleModuleComplete = async (mod: LearningModule) => {
    const alreadyDone = completedModuleIds.includes(mod.id);
    const nextCompleted = !alreadyDone;
    const updatedList = nextCompleted
      ? Array.from(new Set([...completedModuleIds, mod.id]))
      : completedModuleIds.filter((id) => id !== mod.id);

    setCompletedModuleIds(updatedList);
    try {
      window.localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(updatedList));
    } catch {
      // Ignore storage quota errors
    }

    if (user) {
      try {
        await saveModuleProgressToFirestore({
          uid: user.uid,
          moduleId: mod.id,
          category: mod.category,
          completed: nextCompleted,
          masteryScore: nextCompleted ? 100 : 0,
        });
      } catch (err) {
        console.error('Gagal menyimpan progres ke Firestore:', err);
      }
    }
  };

  const handleSaveCatResult = async (result: CatAnalysisResult) => {
    const entry: StoredCatSummary = {
      id: `local-${Date.now()}`,
      mode: result.mode,
      totalQuestions: result.totalQuestions,
      twkScore: result.twk.score,
      tiuScore: result.tiu.score,
      tkpScore: result.tkp.score,
      totalScore: result.totalScore,
      passed: result.passedAllThresholds,
      durationSeconds: result.durationSeconds,
      createdAtIso: new Date().toISOString(),
    };

    const nextHistory = [entry, ...catHistory].slice(0, 30);
    setCatHistory(nextHistory);
    try {
      window.localStorage.setItem(LOCAL_CAT_HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // Ignore storage errors
    }

    if (user) {
      try {
        await saveCatResultToFirestore(user.uid, result);
      } catch (err) {
        console.error('Gagal menyimpan hasil CAT ke Firestore:', err);
      }
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <TopNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          user={user}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
          {authNotice && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-4">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {activeTab === 'materi' && (
            <CurriculumSection
              completedModuleIds={completedModuleIds}
              onToggleModuleComplete={handleToggleModuleComplete}
              catHistory={catHistory}
              quotaStatus={quotaStatus}
              onNavigateTab={setActiveTab}
              publishedUpdates={publishedUpdates}
              honestyStatement={honestyStatement}
            />
          )}

          {activeTab === 'materi-video' && (
            <VideoLearningSection
              candidateUid={user?.uid}
              quotaStatus={quotaStatus}
              onQuotaUpdate={setQuotaStatus}
            />
          )}

          {activeTab === 'bank-soal' && (
            <PracticeBankSection
              candidateUid={user?.uid}
              quotaStatus={quotaStatus}
              onQuotaUpdate={setQuotaStatus}
              publishedUpdates={publishedUpdates}
              honestyStatement={honestyStatement}
            />
          )}

          {activeTab === 'simulasi-cat' && (
            <CatSimulationSection
              candidateUid={user?.uid}
              catHistory={catHistory}
              onSaveCatResult={handleSaveCatResult}
              onQuotaUpdate={setQuotaStatus}
            />
          )}

          {activeTab === 'tutor-dokumen' && (
            <TutorAndDocsSection
              candidateUid={user?.uid}
              quotaStatus={quotaStatus}
              onQuotaUpdate={setQuotaStatus}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'panel-admin' && (
            <AdminPanelSection
              user={user}
              onQuotaUpdate={setQuotaStatus}
              onPublishedChange={refreshPublishedUpdates}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">
              CPNS MASTER AI - GRATIS UNTUK SEMUA PESERTA
            </p>
            <p>
              Akses penuh materi TWK, TIU, TKP, arsip soal publik, simulasi CAT BKN, dan AI Tutor tanpa biaya langganan.
            </p>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
