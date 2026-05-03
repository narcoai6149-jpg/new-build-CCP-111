import { 
  collection, 
  doc,
  setDoc,
  getDoc,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  type DocumentData
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

let isQuotaExceeded = false;
try {
  isQuotaExceeded = localStorage.getItem('ccp_firestore_quota_exceeded') === 'true';
} catch (e) {
  // Ignore
}

let quotaResetTimeout: any = null;

export const isCloudEnabled = () => !isQuotaExceeded;

const handleFirestoreError = (error: any, operationType: FirestoreErrorInfo['operationType'], path: string | null) => {
  const user = auth.currentUser;

  // Handle Quota Exceeded (Resource Exhausted)
  if (error.message?.includes('Quota exceeded') || 
      error.code === 'resource-exhausted' || 
      error.message?.includes('resource-exhausted') ||
      error.code === '8' || 
      String(error).includes('exhausted')) {
    if (!isQuotaExceeded) {
      console.error("🔥 FIRESTORE QUOTA EXCEEDED. Switching to LOCAL-ONLY mode for health of the system.");
      isQuotaExceeded = true;
      try {
        localStorage.setItem('ccp_firestore_quota_exceeded', 'true');
      } catch (e) {}
      
      // Reset after 4 hours (burst recovery or daily reset)
      if (quotaResetTimeout) clearTimeout(quotaResetTimeout);
      quotaResetTimeout = setTimeout(() => { 
        isQuotaExceeded = false; 
        try { localStorage.removeItem('ccp_firestore_quota_exceeded'); } catch (e) {}
      }, 14400000);
    }
  }

  const errorInfo: FirestoreErrorInfo = {
    error: error.message || String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid || 'anonymous',
      email: user?.email || '',
      emailVerified: user?.emailVerified || false,
      isAnonymous: user?.isAnonymous || true,
      providerInfo: user?.providerData.map(p => ({
        providerId: p.providerId,
        displayName: p.displayName || '',
        email: p.email || '',
      })) || [],
    }
  };
  
  if (error.code === 'permission-denied' || error.code === 'already-exists') {
    throw new Error(JSON.stringify(errorInfo));
  }
  throw error;
};

// Backtest Results
export const saveBacktestResult = async (result: any) => {
  if (!isCloudEnabled()) return null;
  try {
    const docRef = await addDoc(collection(db, 'backtests'), {
      ...result,
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
      userId: auth.currentUser?.uid
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, 'create', 'backtests');
  }
};

export const getBacktestHistory = async (count = 10) => {
  try {
    const q = query(collection(db, 'backtests'), orderBy('createdAt', 'desc'), limit(count));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    handleFirestoreError(error, 'list', 'backtests');
  }
};

// Signal Logs
export const logMarketSignal = async (signal: any) => {
  if (!isCloudEnabled()) return null;
  try {
    // Check if we already logged this exact signal recently to avoid duplicates/errors
    const docRef = await addDoc(collection(db, 'signals'), {
      ...signal,
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
      userId: auth.currentUser?.uid
    });
    return docRef.id;
  } catch (error: any) {
    if (error.code === 'already-exists') {
      console.warn("Signal already exists, ignoring duplicate write.");
      return;
    }
    handleFirestoreError(error, 'create', 'signals');
  }
};

export const getSignalLogs = async (count = 50) => {
  try {
    const q = query(collection(db, 'signals'), orderBy('createdAt', 'desc'), limit(count));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    handleFirestoreError(error, 'list', 'signals');
  }
};

// Hourly Logs
export const saveHourlyLog = async (log: any) => {
  if (!isCloudEnabled()) return null;
  try {
    const docRef = await addDoc(collection(db, 'hourly_logs'), {
      ...log,
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
      userId: auth.currentUser?.uid
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, 'create', 'hourly_logs');
  }
};

// User Profile & Settings Sync
export const saveUserSettings = async (settings: { 
  lockedPivots?: any; 
  stressState?: any; 
  sevenTypeAlarm?: any; 
  warriorStatuses?: any;
}) => {
  const user = auth.currentUser;
  if (!user || !isCloudEnabled()) return;

  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      ...settings,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, 'write', `users/${user.uid}`);
  }
};

export const getUserSettings = async () => {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    const userRef = doc(db, 'users', user.uid);
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, 'get', `users/${user.uid}`);
  }
};
