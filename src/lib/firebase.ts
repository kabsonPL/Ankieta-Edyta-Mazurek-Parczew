import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  BUILT_IN_RESEARCHER_EMAILS,
  PRIMARY_ADMIN_EMAIL,
  SCHEMA_VERSION,
  SURVEY_QUESTIONS,
  validateCompleteAnswers,
  type StoredSurveyResponse,
  type SurveyAnswers,
} from '../data/surveyData';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
  path: string | null,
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isQuotaError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('Quota exceeded') || message.includes('Free daily');
}

export function getQuotaUpgradeUrl(): string {
  return `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
}

export function isPermissionDeniedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('Missing or insufficient permissions') ||
    message.includes('permission-denied')
  );
}

export function generateSafeDocId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  let id = 'r_';
  for (let i = 0; i < bytes.length; i += 1) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

export async function submitAnonymousSurvey(answers: SurveyAnswers): Promise<void> {
  const missing = validateCompleteAnswers(answers);
  if (missing.length > 0) {
    throw new Error(`Brakuje odpowiedzi na pytania: ${missing.join(', ')}`);
  }

  const responseId = generateSafeDocId();
  const path = `survey_responses/${responseId}`;

  const payload: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
    submittedAt: serverTimestamp(),
  };

  for (const question of SURVEY_QUESTIONS) {
    payload[question.id] = answers[question.id] as string;
  }

  try {
    await setDoc(doc(db, 'survey_responses', responseId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function signInResearcherWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  return credential.user;
}

export async function signOutResearcher(): Promise<void> {
  await signOut(auth);
}

export function isPrimaryAdminUser(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export async function checkResearcherAuthorization(user: User | null): Promise<boolean> {
  if (!user || !user.email || !user.emailVerified) return false;
  const emailLower = user.email.toLowerCase();
  if (BUILT_IN_RESEARCHER_EMAILS.includes(emailLower)) {
    return true;
  }

  const path = `researchers/${emailLower}`;
  try {
    const snap = await getDoc(doc(db, 'researchers', emailLower));
    return snap.exists();
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function mapDocToSurveyResponse(
  id: string,
  data: Record<string, unknown>,
): StoredSurveyResponse {
  const rawTs = data.submittedAt as Timestamp | undefined;
  const submittedAt =
    rawTs && typeof rawTs.toDate === 'function' ? rawTs.toDate() : null;

  return {
    id,
    schemaVersion: Number(data.schemaVersion ?? 1),
    submittedAt,
    q1: String(data.q1 ?? ''),
    q2: String(data.q2 ?? ''),
    q3: String(data.q3 ?? ''),
    q4: String(data.q4 ?? ''),
    q5: String(data.q5 ?? ''),
    q6: String(data.q6 ?? ''),
    q7: String(data.q7 ?? ''),
    q8: String(data.q8 ?? ''),
    q9: String(data.q9 ?? ''),
    q10: String(data.q10 ?? ''),
    q11: String(data.q11 ?? ''),
    q12: String(data.q12 ?? ''),
    q13: String(data.q13 ?? ''),
    q14: String(data.q14 ?? ''),
    q15: String(data.q15 ?? ''),
    q16: String(data.q16 ?? ''),
    q17: String(data.q17 ?? ''),
  };
}

export async function fetchSurveyResponses(maxRows = 1000): Promise<StoredSurveyResponse[]> {
  const path = 'survey_responses';
  try {
    const q = query(
      collection(db, path),
      where('schemaVersion', '==', SCHEMA_VERSION),
      orderBy('submittedAt', 'desc'),
      limit(maxRows),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) =>
      mapDocToSurveyResponse(docSnap.id, docSnap.data()),
    );
  } catch (error) {
    // Fallback without orderBy in case composite index is still initializing
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('requires an index') || msg.includes('failed-precondition')) {
      try {
        const fallbackQuery = query(
          collection(db, path),
          where('schemaVersion', '==', SCHEMA_VERSION),
          limit(maxRows),
        );
        const snapshot = await getDocs(fallbackQuery);
        const rows = snapshot.docs.map((docSnap) =>
          mapDocToSurveyResponse(docSnap.id, docSnap.data()),
        );
        rows.sort((a, b) => (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0));
        return rows;
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteSurveyResponseById(responseId: string): Promise<void> {
  const path = `survey_responses/${responseId}`;
  try {
    await deleteDoc(doc(db, 'survey_responses', responseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface ResearcherEntry {
  email: string;
  role: string;
  createdAt: Date | null;
}

export async function fetchAuthorizedResearchers(): Promise<ResearcherEntry[]> {
  const path = 'researchers';
  try {
    const q = query(
      collection(db, path),
      where('role', '==', 'researcher'),
      limit(50),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawTs = data.createdAt as Timestamp | undefined;
      return {
        email: String(data.email ?? docSnap.id),
        role: String(data.role ?? 'researcher'),
        createdAt: rawTs && typeof rawTs.toDate === 'function' ? rawTs.toDate() : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAuthorizedResearcher(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const emailPattern = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!emailPattern.test(email) || email.length > 254) {
    throw new Error('Podaj poprawny adres e-mail Google.');
  }
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Musisz być zalogowany jako administrator.');
  }

  const path = `researchers/${email}`;
  try {
    await setDoc(doc(db, 'researchers', email), {
      email,
      role: 'researcher',
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAuthorizedResearcher(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const path = `researchers/${normalized}`;
  try {
    await deleteDoc(doc(db, 'researchers', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
