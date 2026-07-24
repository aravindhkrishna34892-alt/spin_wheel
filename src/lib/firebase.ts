import { initializeApp } from 'firebase/app';
import { getFirestore, doc, onSnapshot, setDoc, setLogLevel } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Group, GroupingConfig, Student } from '../types';

// Silence Firestore internal log messages when quota limits are reached
try {
  setLogLevel('silent');
} catch {
  // Ignore if unsupported
}

const app = initializeApp(firebaseConfig);

// Connect to the specific database instance provisioned for this applet
export const db = getFirestore(
  app,
  firebaseConfig.firestoreDatabaseId || '(default)'
);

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
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {},
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return new Error(JSON.stringify(errInfo));
}

export interface SharedAppData {
  students: Student[];
  groups: Group[];
  config: GroupingConfig;
  updatedAt?: string;
}

const MAIN_DOC_PATH = 'app_data/main';

let isQuotaExhausted = false;
let lastWrittenJSON = '';
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function isQuotaError(err: any): boolean {
  if (!err) return false;
  const msg = String(err?.message || err?.code || err).toLowerCase();
  return (
    err?.code === 'resource-exhausted' ||
    msg.includes('quota') ||
    msg.includes('exhausted') ||
    msg.includes('limit exceeded')
  );
}

/**
 * Subscribe to real-time changes from the central single data storage.
 * Calls `onData` whenever any user updates students, groups, or configuration.
 */
export function subscribeToSharedData(
  onData: (data: SharedAppData) => void,
  onError?: (err: Error) => void
) {
  if (isQuotaExhausted) {
    return () => {};
  }

  const docRef = doc(db, 'app_data', 'main');

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as SharedAppData;
        onData(data);
      }
    },
    (err: any) => {
      if (isQuotaError(err)) {
        isQuotaExhausted = true;
        console.warn('Firestore daily quota limit reached. Operating in server/local memory mode.');
        return;
      }
      const formattedErr = handleFirestoreError(err, OperationType.GET, MAIN_DOC_PATH);
      if (onError) onError(formattedErr);
    }
  );
}

/**
 * Save updated students, groups, and config immediately to Firestore database and Server memory store without debounce delay.
 * Ensures instant real-time entry sync for admin when a new student joins.
 */
export async function updateSharedDataImmediate(data: {
  students: Student[];
  groups: Group[];
  config: GroupingConfig;
}) {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  try {
    if (!data.config) return;

    const sanitizedData = JSON.parse(
      JSON.stringify({
        students: data.students || [],
        groups: data.groups || [],
        config: data.config || {},
        updatedAt: new Date().toISOString(),
      })
    ) as SharedAppData;

    const dataComparisonKey = JSON.stringify({
      s: sanitizedData.students,
      g: sanitizedData.groups,
      c: sanitizedData.config,
    });

    lastWrittenJSON = dataComparisonKey;

    // 1. Send state directly to central server memory store via REST API
    try {
      await fetch('/api/app-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData),
      });
    } catch (apiErr) {
      console.warn('Server API POST sync warning:', apiErr);
    }

    // 2. Also try writing directly to Firestore if quota is not exhausted
    if (!isQuotaExhausted) {
      try {
        const docRef = doc(db, 'app_data', 'main');
        await setDoc(docRef, sanitizedData, { merge: true });
      } catch (error: any) {
        if (isQuotaError(error)) {
          isQuotaExhausted = true;
          console.warn('Firestore write quota reached. Operating in server/local memory mode.');
          return;
        }
        handleFirestoreError(error, OperationType.WRITE, MAIN_DOC_PATH);
      }
    }
  } catch (err: any) {
    console.warn('Sync failed:', err);
  }
}

/**
 * Save updated students, groups, and config to the central database and server with debouncing.
 */
export async function updateSharedData(data: {
  students: Student[];
  groups: Group[];
  config: GroupingConfig;
}) {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(async () => {
    await updateSharedDataImmediate(data);
  }, 500);
}

/**
 * Direct entry log helper for individual student registrations in Firestore database under `student_entries` collection.
 */
export async function recordStudentJoinInDatabase(student: Student, groupName?: string) {
  if (isQuotaExhausted) return;
  try {
    const docRef = doc(db, 'student_entries', student.id);
    const entryData = JSON.parse(
      JSON.stringify({
        studentId: student.id,
        name: student.name,
        rollNo: student.rollNo || null,
        email: student.email || null,
        gender: student.gender || null,
        gpa: student.gpa !== undefined ? student.gpa : null,
        track: student.track || null,
        assignedGroup: groupName || null,
        registeredAt: student.registeredAt || new Date().toISOString(),
      })
    );
    await setDoc(docRef, entryData, { merge: true });
  } catch (err: any) {
    if (err?.code === 'resource-exhausted' || String(err?.message || err).includes('Quota limit exceeded')) {
      isQuotaExhausted = true;
      return;
    }
    console.warn('Individual student database record logged gracefully:', err);
  }
}


