import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CatAnalysisResult } from '../utils/cpnsScoring';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function initFirestoreClient() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: {
          timeoutSeconds: 25,
        },
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = initFirestoreClient();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey || !firebaseConfig.firestoreDatabaseId) {
    console.error('Please check your Firebase configuration.');
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutCandidate(): Promise<void> {
  await signOut(auth);
}

export async function ensureCandidateProfile(user: User): Promise<void> {
  if (!user.email) return;
  const userPath = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        displayName: (user.displayName || 'Peserta CPNS').slice(0, 100),
        email: user.email.slice(0, 160),
        targetInstansi: 'Kementerian / Lembaga / Pemda',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function saveModuleProgressToFirestore(params: {
  uid: string;
  moduleId: string;
  category: 'TWK' | 'TIU' | 'TKP';
  completed: boolean;
  masteryScore: number;
}): Promise<void> {
  const docPath = `users/${params.uid}/progress/${params.moduleId}`;
  try {
    await setDoc(
      doc(db, 'users', params.uid, 'progress', params.moduleId),
      {
        userId: params.uid,
        moduleId: params.moduleId,
        category: params.category,
        completed: params.completed,
        masteryScore: params.masteryScore,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function loadModuleProgressFromFirestore(uid: string): Promise<string[]> {
  const listPath = `users/${uid}/progress`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'progress'));
    const completedIds: string[] = [];
    snap.forEach((docItem) => {
      const data = docItem.data() as { moduleId?: string; completed?: boolean };
      if (data.completed && data.moduleId) {
        completedIds.push(data.moduleId);
      }
    });
    return completedIds;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, listPath);
  }
}

export async function saveCatResultToFirestore(uid: string, result: CatAnalysisResult): Promise<void> {
  const resultId = `cat-${Date.now()}`;
  const docPath = `users/${uid}/catResults/${resultId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'catResults', resultId), {
      userId: uid,
      mode: result.mode,
      totalQuestions: result.totalQuestions,
      twkScore: result.twk.score,
      tiuScore: result.tiu.score,
      tkpScore: result.tkp.score,
      totalScore: result.totalScore,
      passed: result.passedAllThresholds,
      durationSeconds: result.durationSeconds,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export interface StoredCatSummary {
  id: string;
  mode: 'mini' | 'medium' | 'full';
  totalQuestions: number;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  passed: boolean;
  durationSeconds: number;
  createdAtIso: string;
}

export async function loadCatResultsFromFirestore(uid: string): Promise<StoredCatSummary[]> {
  const listPath = `users/${uid}/catResults`;
  try {
    const q = query(collection(db, 'users', uid, 'catResults'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    const items: StoredCatSummary[] = [];
    snap.forEach((docItem) => {
      const d = docItem.data() as {
        mode: 'mini' | 'medium' | 'full';
        totalQuestions: number;
        twkScore: number;
        tiuScore: number;
        tkpScore: number;
        totalScore: number;
        passed: boolean;
        durationSeconds: number;
        createdAt?: { toDate?: () => Date };
      };
      items.push({
        id: docItem.id,
        mode: d.mode,
        totalQuestions: d.totalQuestions,
        twkScore: d.twkScore,
        tiuScore: d.tiuScore,
        tkpScore: d.tkpScore,
        totalScore: d.totalScore,
        passed: d.passed,
        durationSeconds: d.durationSeconds,
        createdAtIso: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, listPath);
  }
}
