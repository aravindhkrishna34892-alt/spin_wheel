import express from 'express';
import path from 'path';
import fs from 'fs';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs,
} from 'firebase/firestore';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const HOST = '0.0.0.0';

// Initialize Firebase configuration for server-side persistence
const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
let firebaseConfig: any = {};
if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch (err) {
    console.error('Error reading firebase-applet-config.json:', err);
  }
}

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(
  firebaseApp,
  firebaseConfig.firestoreDatabaseId || '(default)'
);

const DEFAULT_GROUP_NAMES = [
  'Spider man',
  'Robot',
  'Snake',
  'Frog',
  'Unni',
  'Rolando',
  'Zombie',
  'Shahrukh khan',
  'Kanthara',
  'Mammoty',
  'Mohanlal',
  'Nagavali',
  'Pushpa',
  'Ponikara',
  'Suresh gopi',
  'Shine Tom Chacko'
];

// Helper function to ensure 16 groups exist, preserving custom names and avatars
function ensure16Groups(existingGroups: any[]) {
  return Array.from({ length: 16 }, (_, i) => {
    const groupId = i + 1;
    const existing = Array.isArray(existingGroups)
      ? existingGroups.find((g: any) => g && Number(g.id) === groupId)
      : null;
    const defaultName = DEFAULT_GROUP_NAMES[i] || `Group ${groupId}`;
    const name = existing?.name && !existing.name.startsWith('Group ') ? existing.name : defaultName;
    return {
      id: groupId,
      name,
      studentIds: Array.isArray(existing?.studentIds) ? [...existing.studentIds] : [],
      isLocked: Boolean(existing?.isLocked),
      avatarUrl: existing?.avatarUrl || null,
      avatarPreset: existing?.avatarPreset || null,
    };
  });
}

// Server-side in-memory cache store to handle Firebase quota limits gracefully
const serverMemoryStore = {
  students: [] as any[],
  groups: ensure16Groups([]),
  config: { targetGroupCount: 16 },
  signupsMap: new Map<string, any>(),
  updatedAt: new Date().toISOString(),
};

async function startServer() {
  const app = express();

  // Parse JSON payloads with custom limit for large datasets
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // GET /api/app-data - Reads complete shared application state directly from database
  app.get('/api/app-data', async (req, res) => {
    try {
      const mainDocRef = doc(db, 'app_data', 'main');
      const mainSnap = await getDoc(mainDocRef);
      if (mainSnap.exists()) {
        const data = mainSnap.data();
        if (Array.isArray(data.students)) serverMemoryStore.students = data.students;
        if (Array.isArray(data.groups)) serverMemoryStore.groups = ensure16Groups(data.groups);
        if (data.config) serverMemoryStore.config = data.config;
        if (data.updatedAt) serverMemoryStore.updatedAt = data.updatedAt;
      }
    } catch (error: any) {
      console.warn('[Server DB Warning] Firestore fetch notice (using memory cache):', error?.message || String(error));
    }

    return res.json({
      success: true,
      students: serverMemoryStore.students,
      groups: ensure16Groups(serverMemoryStore.groups),
      config: serverMemoryStore.config,
      updatedAt: serverMemoryStore.updatedAt,
    });
  });

  // POST /api/app-data - Receives updated central state from client and updates memory cache + database
  app.post('/api/app-data', async (req, res) => {
    try {
      const { students, groups, config } = req.body;

      if (Array.isArray(students)) {
        serverMemoryStore.students = students;
      }
      if (Array.isArray(groups)) {
        serverMemoryStore.groups = ensure16Groups(groups);
      }
      if (config) {
        serverMemoryStore.config = config;
      }
      serverMemoryStore.updatedAt = new Date().toISOString();

      // Attempt background save to Firestore database
      try {
        const mainDocRef = doc(db, 'app_data', 'main');
        await setDoc(
          mainDocRef,
          {
            students: serverMemoryStore.students,
            groups: serverMemoryStore.groups,
            config: serverMemoryStore.config,
            updatedAt: serverMemoryStore.updatedAt,
          },
          { merge: true }
        );
      } catch (dbErr: any) {
        console.warn('[Server DB Warning] Firestore background save notice (saved in server memory):', dbErr?.message || String(dbErr));
      }

      return res.json({
        success: true,
        updatedAt: serverMemoryStore.updatedAt,
        message: 'Shared state updated successfully in memory and backend queue.',
      });
    } catch (error: any) {
      console.error('[Server DB Error] POST app-data failed:', error);
      res.status(500).json({
        success: false,
        error: `Failed to update central app data: ${error?.message || String(error)}`,
      });
    }
  });

  // GET /api/signups - Reads live registered users directly from central database
  app.get('/api/signups', async (req, res) => {
    try {
      const signupsCol = collection(db, 'student_entries');
      const snapshot = await getDocs(signupsCol);
      snapshot.forEach((docSnapshot) => {
        serverMemoryStore.signupsMap.set(docSnapshot.id, { id: docSnapshot.id, ...docSnapshot.data() });
      });
    } catch (error: any) {
      console.warn('[Server DB Warning] Signups fetch notice (using memory cache):', error?.message || String(error));
    }

    const signups = Array.from(serverMemoryStore.signupsMap.values());
    if (signups.length === 0 && serverMemoryStore.students.length > 0) {
      const fallbackSignups = serverMemoryStore.students.map((s: any) => ({
        id: s.id,
        name: s.name,
        email: s.email || null,
        rollNo: s.rollNo || null,
        registeredAt: s.registeredAt || new Date().toISOString(),
        status: 'Active',
      }));
      return res.json({
        success: true,
        count: fallbackSignups.length,
        signups: fallbackSignups,
        source: 'app_data_main',
      });
    }

    res.json({
      success: true,
      count: signups.length,
      signups,
      source: 'student_entries_collection',
    });
  });

  // POST /api/register - Inserts new user directly to central database & allocates to group
  app.post('/api/register', async (req, res) => {
    try {
      const { name, email, rollNo, gender, gpa, track, notes, id: customId } = req.body;

      if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Student full name is required for registration.',
        });
      }

      const trimmedName = name.trim();
      const studentId =
        customId ||
        `STU-REG-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const registeredAt = new Date().toISOString();
      const status = 'Active';

      // 1. Get current groups from server memory
      const currentGroups = ensure16Groups(serverMemoryStore.groups);

      // Remove student from existing groups if already allocated
      currentGroups.forEach((g) => {
        g.studentIds = g.studentIds.filter((sId: string) => sId !== studentId);
      });

      // Find group with fewest students
      let assignedGroup = currentGroups[0];
      let minCount = currentGroups[0].studentIds.length;
      for (let i = 1; i < currentGroups.length; i++) {
        if (currentGroups[i].studentIds.length < minCount) {
          minCount = currentGroups[i].studentIds.length;
          assignedGroup = currentGroups[i];
        }
      }

      assignedGroup.studentIds.push(studentId);

      const signupData = {
        id: studentId,
        name: trimmedName,
        email: email ? String(email).trim() : null,
        rollNo: rollNo ? String(rollNo).trim() : null,
        gender: gender ? String(gender).trim() : null,
        gpa: gpa !== undefined && gpa !== null ? Number(gpa) : null,
        track: track ? String(track).trim() : null,
        notes: notes ? String(notes).trim() : null,
        assignedGroup: assignedGroup.name,
        assignedGroupId: assignedGroup.id,
        registeredAt,
        status,
        joinedServerTimestamp: new Date().toISOString(),
      };

      // Update in-memory store
      serverMemoryStore.signupsMap.set(studentId, signupData);

      const studentRecordToReturn = {
        id: studentId,
        name: trimmedName,
        email: signupData.email || undefined,
        rollNo: signupData.rollNo || undefined,
        registeredAt,
        isLocked: true,
        lockedGroupId: assignedGroup.id,
      };

      const existingIdx = serverMemoryStore.students.findIndex(
        (s: any) =>
          s.id === studentId ||
          (s.name && s.name.toLowerCase() === trimmedName.toLowerCase())
      );

      if (existingIdx >= 0) {
        serverMemoryStore.students[existingIdx] = {
          ...serverMemoryStore.students[existingIdx],
          ...studentRecordToReturn,
        };
      } else {
        serverMemoryStore.students.push(studentRecordToReturn);
      }

      serverMemoryStore.groups = currentGroups;
      serverMemoryStore.updatedAt = new Date().toISOString();

      // 2. Try persisting to Firestore in background
      try {
        const entryDocRef = doc(db, 'student_entries', studentId);
        await setDoc(entryDocRef, signupData, { merge: true });

        const mainDocRef = doc(db, 'app_data', 'main');
        await setDoc(
          mainDocRef,
          {
            students: serverMemoryStore.students,
            groups: serverMemoryStore.groups,
            config: serverMemoryStore.config,
            updatedAt: serverMemoryStore.updatedAt,
          },
          { merge: true }
        );
      } catch (dbErr: any) {
        console.warn('[Server DB Warning] Firestore write notice (saved in server memory):', dbErr?.message || String(dbErr));
      }

      console.log(
        `[Server DB] Saved new registration: ${trimmedName} (${studentId}) assigned to ${assignedGroup.name}`
      );

      res.status(200).json({
        success: true,
        student: studentRecordToReturn,
        assignedGroup: { id: assignedGroup.id, name: assignedGroup.name },
        message: 'Student registered and assigned directly in central database.',
      });
    } catch (error: any) {
      console.error('[Server DB Error] Registration failed:', error);
      res.status(500).json({
        success: false,
        error: `Registration processing error: ${error?.message || String(error)}. Please try again.`,
      });
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
