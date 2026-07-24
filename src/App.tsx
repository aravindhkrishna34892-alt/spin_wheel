import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Group, GroupingConfig, Student, UserRole } from './types';
import { divideStudentsIntoGroups, getGroupStats, calculateTargetGroupCapacities } from './utils/grouping';
import { generateSampleStudents } from './utils/sampleData';
import { exportGroupsToCSV, exportGroupsToJSON, exportSingleGroupCSV, triggerPrintView } from './utils/export';
import { exportToExcel } from './utils/excelExport';
import { generateRandomSeed } from './utils/random';
import { subscribeToSharedData, updateSharedData, updateSharedDataImmediate, recordStudentJoinInDatabase } from './lib/firebase';

import { Header } from './components/Header';
import { StatsBanner } from './components/StatsBanner';
import { GeneratorControls } from './components/GeneratorControls';
import { GroupGrid } from './components/GroupGrid';
import { ImportModal } from './components/ImportModal';
import { PrintView } from './components/PrintView';
import { StudentRegistrationView } from './components/StudentRegistrationView';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminSheetModal } from './components/AdminSheetModal';
import { Users, Sparkles, Upload, ArrowLeft, Lock, LogOut } from 'lucide-react';


const LOCAL_STORAGE_KEY_STUDENTS = 'student_divider_students_v1';
const LOCAL_STORAGE_KEY_GROUPS = 'student_divider_groups_v1';
const LOCAL_STORAGE_KEY_CONFIG = 'student_divider_config_v1';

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

export default function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('student');

  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_STUDENTS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [groups, setGroups] = useState<Group[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_GROUPS);
      const parsed = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed) && parsed.length === 16) {
        return parsed.map((g: any, i: number) => {
          const defaultName = DEFAULT_GROUP_NAMES[i] || `Group ${g.id}`;
          const name = g.name && !g.name.startsWith('Group ') ? g.name : defaultName;
          return { ...g, name };
        });
      }
    } catch {
      // ignore
    }
    return Array.from({ length: 16 }, (_, i) => ({
      id: i + 1,
      name: DEFAULT_GROUP_NAMES[i] || `Group ${i + 1}`,
      studentIds: [],
      isLocked: false,
    }));
  });

  const [config, setConfig] = useState<GroupingConfig>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...parsed, targetGroupCount: 16 };
      }
    } catch {}
    return {
      targetGroupCount: 16,
      seed: generateRandomSeed(),
      useSeed: false,
      preserveLockedAssignments: true,
      isRegistrationOpen: true,
      showResultsToStudents: true,
      distributionStrategy: 'random',
    };
  });

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [singlePrintGroup, setSinglePrintGroup] = useState<Group | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isAdminSheetOpen, setIsAdminSheetOpen] = useState(false);


  // Map for O(1) student lookup
  const studentsMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  // Target capacities for each of the groups
  const targetCapacities = useMemo(() => {
    return calculateTargetGroupCapacities(students.length, config.targetGroupCount);
  }, [students.length, config.targetGroupCount]);

  // Group statistics
  const stats = useMemo(() => {
    return getGroupStats(groups, students.length);
  }, [groups, students.length]);

  const lastDataSignature = useRef<string>('');
  const hasLoadedFromDatabase = useRef<boolean>(false);

  // Subscribe to central single Firestore database for real-time synchronization across all users
  useEffect(() => {
    // 1. Definition for fetching central shared state from REST API
    const syncFromApi = () => {
      fetch('/api/app-data')
        .then((res) => res.json())
        .then((res) => {
          if (res && res.success && res.students && res.groups && res.groups.length === 16) {
            const remoteSig = JSON.stringify({
              s: res.students,
              g: res.groups,
              c: res.config,
            });

            if (remoteSig !== lastDataSignature.current) {
              lastDataSignature.current = remoteSig;
              hasLoadedFromDatabase.current = true;
              setStudents(res.students);
              setGroups(res.groups);
              if (res.config && Object.keys(res.config).length > 0) {
                setConfig(res.config);
              }
            }
          }
        })
        .catch((e) => console.warn('API sync fetch warning:', e));
    };

    // Trigger immediate load
    syncFromApi();

    // 2. Real-time Firestore streaming listener
    const unsubscribe = subscribeToSharedData((remoteData) => {
      if (remoteData && remoteData.students && remoteData.groups && remoteData.groups.length === 16) {
        const remoteSig = JSON.stringify({
          s: remoteData.students,
          g: remoteData.groups,
          c: remoteData.config,
        });

        if (remoteSig !== lastDataSignature.current) {
          lastDataSignature.current = remoteSig;
          hasLoadedFromDatabase.current = true;
          setStudents(remoteData.students);
          setGroups(remoteData.groups);
          if (remoteData.config && Object.keys(remoteData.config).length > 0) {
            setConfig(remoteData.config);
          }
        }
      }
    });

    // 3. Robust polling fallback to sync across devices when Firestore quota limit is exceeded
    const pollInterval = setInterval(syncFromApi, 4000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, []);

  // Sync state changes to single Firestore cloud storage whenever updated locally
  useEffect(() => {
    // Backup to local storage for quick offline availability
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_STUDENTS, JSON.stringify(students));
      localStorage.setItem(LOCAL_STORAGE_KEY_GROUPS, JSON.stringify(groups));
      localStorage.setItem(LOCAL_STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }

    // CRITICAL: Prevent local un-synced storage from overwriting remote database on startup
    if (!hasLoadedFromDatabase.current) {
      return;
    }

    const localSig = JSON.stringify({
      s: students,
      g: groups,
      c: config,
    });

    if (localSig !== lastDataSignature.current) {
      lastDataSignature.current = localSig;
      updateSharedData({ students, groups, config });
    }
  }, [students, groups, config]);

  // Handler: Student Registration from student view
  const handleStudentRegistration = (newStudent: Student): Student => {
    // 1. Determine group assignment using headroom-balanced random strategy
    const randomConfig = { ...config, distributionStrategy: 'random' as const, useSeed: false };
    const tempStudents = [...students, newStudent];
    const initialGroups = divideStudentsIntoGroups(tempStudents, randomConfig, groups);

    // 2. Find the group assigned to newStudent
    const assignedGroup = initialGroups.find((g) => g.studentIds.includes(newStudent.id));
    const assignedGroupId = assignedGroup ? assignedGroup.id : 1;

    // 3. Mark student as permanently locked to this group with registration timestamp
    const lockedStudent: Student = {
      ...newStudent,
      registeredAt: newStudent.registeredAt || new Date().toISOString(),
      isLocked: true,
      lockedGroupId: assignedGroupId,
    };

    // 4. Update student list and group structures with locked student
    const updatedStudents = [...students, lockedStudent];
    const updatedGroups = divideStudentsIntoGroups(updatedStudents, config, groups);

    setStudents(updatedStudents);
    setGroups(updatedGroups);

    // Instantly commit student join entry to central database and student_entries log
    recordStudentJoinInDatabase(lockedStudent, assignedGroup?.name);
    updateSharedDataImmediate({ students: updatedStudents, groups: updatedGroups, config });

    return lockedStudent;
  };

  // Handler: Load sample students
  const handleLoadSampleData = (count: number = 500) => {
    const newSample = generateSampleStudents(count);
    const newSeed = generateRandomSeed();
    const updatedConfig = { ...config, seed: newSeed };

    const initialGroups = divideStudentsIntoGroups(newSample, updatedConfig, []);

    setStudents(newSample);
    setConfig(updatedConfig);
    setGroups(initialGroups);

    updateSharedDataImmediate({ students: newSample, groups: initialGroups, config: updatedConfig });
  };

  // Handler: Update Group details (name, avatar, profile photo)
  const handleUpdateGroup = (updatedGroup: Group) => {
    setGroups((prev) => prev.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)));
  };

  // Handler: Add individual student by name
  const handleAddStudent = (name: string) => {
    const newStudent: Student = {
      id: `STU-MANUAL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      registeredAt: new Date().toISOString(),
    };
    const updatedStudents = [...students, newStudent];
    const updatedGroups = divideStudentsIntoGroups(updatedStudents, config, groups);

    setStudents(updatedStudents);
    setGroups(updatedGroups);

    recordStudentJoinInDatabase(newStudent);
    updateSharedDataImmediate({ students: updatedStudents, groups: updatedGroups, config });
  };

  // Handler: Dynamically set total students count
  const handleSetTotalStudents = (targetCount: number) => {
    if (targetCount <= 0) return;

    if (targetCount < students.length) {
      const sliced = students.slice(0, targetCount);
      setStudents(sliced);
      const updatedGroups = divideStudentsIntoGroups(sliced, config, groups);
      setGroups(updatedGroups);
    } else if (targetCount > students.length) {
      const extraNeeded = targetCount - students.length;
      const sampleExtras = generateSampleStudents(extraNeeded);
      // Ensure unique IDs
      const formattedExtras = sampleExtras.map((s, idx) => ({
        ...s,
        id: `STU-AUTO-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
      }));
      const combined = [...students, ...formattedExtras];
      setStudents(combined);
      const updatedGroups = divideStudentsIntoGroups(combined, config, groups);
      setGroups(updatedGroups);
    }
  };

  // Handler: Divide / Re-shuffle
  const handleGenerateGroups = () => {
    if (students.length === 0) return;
    const newGroups = divideStudentsIntoGroups(students, config, groups);
    setGroups(newGroups);
  };

  // Handler: Import Students
  const handleImportStudents = (newStudents: Student[], append: boolean) => {
    let combinedStudents: Student[];
    if (append) {
      combinedStudents = [...students, ...newStudents];
    } else {
      combinedStudents = newStudents;
    }

    setStudents(combinedStudents);

    // Auto generate 16 groups for imported list
    const newGroups = divideStudentsIntoGroups(combinedStudents, config, append ? groups : []);
    setGroups(newGroups);
  };

  // Handler: Toggle Group Lock
  const handleToggleLockGroup = (groupId: number) => {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, isLocked: !g.isLocked } : g))
    );
  };

  // Handler: Toggle Student Lock
  const handleToggleLockStudent = (studentId: string) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id === studentId) {
          const isNowLocked = !s.isLocked;
          // Find which group student currently belongs to
          const curGroup = groups.find((g) => g.studentIds.includes(studentId));
          return {
            ...s,
            isLocked: isNowLocked,
            lockedGroupId: isNowLocked ? curGroup?.id || null : null,
          };
        }
        return s;
      })
    );
  };

  // Handler: Manual Move Student between groups
  const handleMoveStudent = (studentId: string, fromGroupId: number, toGroupId: number) => {
    if (fromGroupId === toGroupId) return;

    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === fromGroupId) {
          return {
            ...g,
            studentIds: g.studentIds.filter((id) => id !== studentId),
          };
        }
        if (g.id === toGroupId) {
          return {
            ...g,
            studentIds: [...g.studentIds, studentId],
          };
        }
        return g;
      })
    );
  };

  // Handler: Clear All Student Data (preserves the 16 groups)
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all student data? The 16 groups will be kept.')) {
      setStudents([]);
      setGroups((prevGroups) => {
        if (prevGroups && prevGroups.length === 16) {
          return prevGroups.map((g) => ({ ...g, studentIds: [] }));
        }
        return Array.from({ length: 16 }, (_, i) => ({
          id: i + 1,
          name: `Group ${i + 1}`,
          studentIds: [],
          isLocked: false,
        }));
      });
    }
  };

  // Export & Print Handlers
  const handleExportAllCSV = () => exportGroupsToCSV(groups, studentsMap);
  const handleExportAllExcel = () => exportToExcel(students, groups);
  const handleExportAllJSON = () => exportGroupsToJSON(groups, studentsMap);
  
  const handlePrint = () => {
    setSinglePrintGroup(null);
    setTimeout(() => triggerPrintView(), 100);
  };

  const handlePrintGroup = (group: Group) => {
    setSinglePrintGroup(group);
    setTimeout(() => triggerPrintView(), 100);
  };

  const handleLogout = () => {
    setIsAdminLoggedIn(false);
    setCurrentRole('student');
  };

  // Render Student Registration View by default or if not logged in as Admin
  if (currentRole === 'student' || !isAdminLoggedIn) {
    return (
      <>
        <StudentRegistrationView
          onRegisterStudent={handleStudentRegistration}
          registeredStudents={students}
          groups={groups}
          isRegistrationOpen={config.isRegistrationOpen ?? true}
          showResultsToStudents={config.showResultsToStudents ?? true}
          targetGroupCount={config.targetGroupCount}
          onSwitchToAdmin={() => setIsAdminLoginOpen(true)}
        />

        <AdminLoginModal
          isOpen={isAdminLoginOpen}
          onClose={() => setIsAdminLoginOpen(false)}
          onLoginSuccess={() => {
            setIsAdminLoggedIn(true);
            setIsAdminLoginOpen(false);
            setCurrentRole('admin');
          }}
        />
      </>
    );
  }

  // Render Full Admin Portal Dashboard when authenticated
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Screen Header */}
      <div className="no-print">
        <Header
          stats={stats}
          totalStudents={students.length}
          config={config}
          onChangeConfig={setConfig}
          onLoadSampleData={handleLoadSampleData}
          onClearAll={handleClearAll}
          onExportAllCSV={handleExportAllCSV}
          onExportAllExcel={handleExportAllExcel}
          onExportAllJSON={handleExportAllJSON}
          onPrint={handlePrint}
          onOpenImport={() => setIsImportOpen(true)}
          onOpenAdminSheet={() => setIsAdminSheetOpen(true)}
          onSwitchToStudentView={handleLogout}
        />
      </div>

      {/* Main Body Container */}
      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Top Status & Admin Control Bar */}
        <div className="flex items-center justify-between bg-indigo-950/40 border border-indigo-500/30 rounded-2xl px-5 py-3 text-xs text-indigo-200 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-bold text-white text-sm">Administrator Session Active</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono font-bold">
              {students.length} Students Registered
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentRole('student')}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-300 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Student View</span>
            </button>
            <span className="text-slate-700">|</span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* If no students exist, show notification notice banner */}
        {students.length === 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center max-w-2xl mx-auto space-y-4 shadow-xl">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto shadow-inner">
              <Users className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">16 Groups Active — Student Roster Empty</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                All student data has been cleared while preserving the 16 group containers. Students can register from the student view, or you can import a roster or load sample students below.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                onClick={() => handleLoadSampleData(500)}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="h-4 w-4" />
                <span>Load 500 Sample Students</span>
              </button>

              <button
                onClick={() => setIsImportOpen(true)}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Upload className="h-4 w-4 text-indigo-400" />
                <span>Import CSV / Paste List</span>
              </button>
            </div>
          </div>
        )}

        {/* Top Math Distribution Banner */}
        <StatsBanner
          stats={stats}
          studentCount={students.length}
          seed={config.seed}
          useSeed={config.useSeed}
        />

        {/* Admin Generator Controls */}
        <GeneratorControls
          config={{ ...config, targetGroupCount: 16 }}
          onChangeConfig={(newCfg) => setConfig({ ...newCfg, targetGroupCount: 16 })}
          onGenerate={handleGenerateGroups}
          totalStudents={students.length}
          hasExistingGroups={groups.length > 0}
          onAddStudent={handleAddStudent}
          onSetTotalStudents={handleSetTotalStudents}
        />

        {/* 16 Group Cards Grid */}
        <GroupGrid
          groups={groups.length === 16 ? groups : Array.from({ length: 16 }, (_, i) => ({
            id: i + 1,
            name: groups[i]?.name || `Group ${i + 1}`,
            studentIds: groups[i]?.studentIds || [],
            isLocked: groups[i]?.isLocked || false,
          }))}
          studentsMap={studentsMap}
          targetCapacities={targetCapacities}
          onUpdateGroup={handleUpdateGroup}
          onToggleLockGroup={handleToggleLockGroup}
          onToggleLockStudent={handleToggleLockStudent}
          onMoveStudent={handleMoveStudent}
          onExportGroupCSV={exportSingleGroupCSV}
          onPrintGroup={handlePrintGroup}
        />

      </main>

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportStudents={handleImportStudents}
        onLoadSampleData={handleLoadSampleData}
      />

      {/* Admin Database Sheet & Master Roster Modal */}
      <AdminSheetModal
        isOpen={isAdminSheetOpen}
        onClose={() => setIsAdminSheetOpen(false)}
        students={students}
        groups={groups}
      />

      {/* Print View Component (Hidden on screen, rendered on window.print()) */}
      <PrintView
        groups={groups}
        studentsMap={studentsMap}
        singleGroupToPrint={singlePrintGroup}
      />

      {/* Footer */}
      <footer className="no-print border-t border-slate-900 bg-slate-950/80 py-4 text-center text-xs text-slate-600 mt-auto">
        Student Group Divider &bull; Admin Management Portal
      </footer>

    </div>
  );
}

