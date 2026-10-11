import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signOut as fbSignOut,
  GoogleAuthProvider,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  setDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ScheduleBlock, FocusSession, EveningReview, UserPreferences } from '../types';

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle(): Promise<{ user: FirebaseUser | null; error?: string }> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return { user: cred.user };
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    const code = error?.code || '';
    let msg = error?.message || 'Google sign-in failed.';
    if (code === 'auth/unauthorized-domain') {
      msg = 'Domain "localhost" is not authorized in Firebase Console -> Auth -> Authorized Domains.';
    } else if (code === 'auth/popup-blocked') {
      msg = 'Sign-in popup was blocked by browser.';
    } else if (code === 'auth/popup-closed-by-user') {
      msg = 'Sign-in popup was closed before completing.';
    }
    return { user: null, error: msg };
  }
}

export async function logOut(): Promise<void> {
  await fbSignOut(auth);
}

// Test connection on startup as mandated by skill
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline.');
    }
  }
}

// User document sync
export async function syncUserProfile(userId: string, prefs: UserPreferences) {
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), {
      userId,
      wakeTime: prefs.wakeTime,
      sleepTime: prefs.sleepTime,
      workStart: prefs.workStart,
      workEnd: prefs.workEnd,
      theme: prefs.theme,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Block sync
export async function syncBlockToFirestore(userId: string, block: ScheduleBlock) {
  const path = `users/${userId}/blocks/${block.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'blocks', block.id), {
      ...block,
      userId
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Focus session sync
export async function syncSessionToFirestore(userId: string, session: FocusSession) {
  const path = `users/${userId}/sessions/${session.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'sessions', session.id), {
      ...session,
      userId
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Review sync
export async function syncReviewToFirestore(userId: string, review: EveningReview) {
  const path = `users/${userId}/reviews/${review.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'reviews', review.id), {
      ...review,
      userId
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Fetch all user data from Firestore on sign-in
export async function loadUserDataFromFirestore(userId: string) {
  try {
    const userDocRef = doc(db, 'users', userId);
    const userSnap = await getDocFromServer(userDocRef);

    const blocksSnap = await getDocs(collection(db, 'users', userId, 'blocks'));
    const blocks = blocksSnap.docs.map(d => d.data() as ScheduleBlock);

    const sessionsSnap = await getDocs(collection(db, 'users', userId, 'sessions'));
    const sessions = sessionsSnap.docs.map(d => d.data() as FocusSession);

    const reviewsSnap = await getDocs(collection(db, 'users', userId, 'reviews'));
    const reviews = reviewsSnap.docs.map(d => d.data() as EveningReview);

    return {
      preferences: userSnap.exists() ? userSnap.data() as Partial<UserPreferences> : null,
      blocks: blocks.length > 0 ? blocks : null,
      focusSessions: sessions.length > 0 ? sessions : null,
      eveningReviews: reviews.length > 0 ? reviews : null,
    };
  } catch (error) {
    console.warn('Could not load user data from Firestore (may be offline or new user):', error);
    return null;
  }
}

// Bulk sync user schedule and state to Firestore
export async function syncAllToFirestore(
  userId: string,
  preferences: UserPreferences,
  blocks: ScheduleBlock[],
  focusSessions: FocusSession[],
  eveningReviews: EveningReview[]
) {
  if (!userId) return;
  try {
    await syncUserProfile(userId, preferences);

    for (const b of blocks) {
      await syncBlockToFirestore(userId, b);
    }
    for (const s of focusSessions) {
      await syncSessionToFirestore(userId, s);
    }
    for (const r of eveningReviews) {
      await syncReviewToFirestore(userId, r);
    }
  } catch (err) {
    console.warn('Error during cloud sync:', err);
  }
}
