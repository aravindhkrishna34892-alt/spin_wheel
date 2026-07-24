import React, { useState } from 'react';
import { UserPlus, Users, ShieldAlert, Sparkles, Lock } from 'lucide-react';
import { Group, Student } from '../types';
import { SpinWheel } from './SpinWheel';

interface StudentRegistrationViewProps {
  onRegisterStudent: (student: Student) => Student;
  registeredStudents: Student[];
  groups: Group[];
  isRegistrationOpen: boolean;
  showResultsToStudents?: boolean;
  targetGroupCount?: number;
  onSwitchToAdmin: () => void;
}

export const StudentRegistrationView: React.FC<StudentRegistrationViewProps> = ({
  onRegisterStudent,
  registeredStudents,
  groups,
  isRegistrationOpen,
  targetGroupCount = 16,
  onSwitchToAdmin,
}) => {
  // Form State
  const [name, setName] = useState('');
  const [submittedStudent, setSubmittedStudent] = useState<Student | null>(() => {
    try {
      const saved = localStorage.getItem('my_registered_student_v1');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync submitted student state when real-time central database updates
  React.useEffect(() => {
    if (submittedStudent) {
      const latest = registeredStudents.find(
        (s) => s.id === submittedStudent.id || s.name.toLowerCase() === submittedStudent.name.toLowerCase()
      );
      if (latest && JSON.stringify(latest) !== JSON.stringify(submittedStudent)) {
        setSubmittedStudent(latest);
      }
    }
  }, [registeredStudents, submittedStudent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Please enter your name.');
      return;
    }

    // Check duplicate name optional check
    const existing = registeredStudents.find(
      (s) => s.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (existing) {
      // If student is already registered, set them as submittedStudent to show their permanent locked group
      setSubmittedStudent(existing);
      try {
        localStorage.setItem('my_registered_student_v1', JSON.stringify(existing));
      } catch (e) {
        // Ignore
      }
      return;
    }

    setIsSubmitting(true);

    const studentId = `STU-REG-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();

    // 1. FIRST: Save data locally immediately (React State + LocalStorage)
    const localNewStudent: Student = {
      id: studentId,
      name: trimmedName,
      registeredAt: nowIso,
    };

    const lockedStudent = onRegisterStudent(localNewStudent);
    const finalStudent = lockedStudent || localNewStudent;

    setSubmittedStudent(finalStudent);
    try {
      localStorage.setItem('my_registered_student_v1', JSON.stringify(finalStudent));
    } catch (e) {
      // Ignore storage errors
    }
    setName('');

    // 2. AT THE SAME TIME: Send data to central database via server API
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: studentId,
          name: trimmedName,
          registeredAt: nowIso,
          status: 'Active',
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result || !result.success) {
        console.warn('Database sync response issue:', result?.error);
      } else if (result.student) {
        // Update submitted student with server response if needed
        const serverStudent = {
          ...finalStudent,
          ...result.student,
        };
        setSubmittedStudent(serverStudent);
        try {
          localStorage.setItem('my_registered_student_v1', JSON.stringify(serverStudent));
        } catch (e) {
          // Ignore
        }
      }
    } catch (err: any) {
      console.error('Server DB async sync error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Top Navigation Bar */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Student Registration</h1>
              <p className="text-xs text-slate-400">{targetGroupCount}-Group Division Portal</p>
            </div>
          </div>

          {/* Admin Login Button */}
          <button
            onClick={onSwitchToAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer shadow-sm hover:border-amber-500/50"
          >
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            <span>Admin Login</span>
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-b border-slate-800/80 py-10 px-4 text-center">
        <div className="max-w-xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Official Student Group Allocation</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Register Your Name
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Enter your full name below for immediate random spin wheel group allocation into {targetGroupCount} groups.
          </p>

          {/* Registration Status Pill with Live Incremental Student Counter */}
          <div className="pt-2 flex justify-center items-center gap-2">
            {isRegistrationOpen ? (
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-semibold shadow-inner">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>Registration Open</span>
                <span className="h-3 w-[1px] bg-emerald-500/30" />
                <span className="font-mono font-bold text-white bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-500/30">
                  {registeredStudents.length} Students Logged In
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs font-semibold">
                <Lock className="h-3.5 w-3.5" />
                Registration Closed ({registeredStudents.length} Logged In)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-md w-full mx-auto px-4 py-8 flex-1 space-y-6">
        
        {/* Interactive Spin Wheel upon submission */}
        {submittedStudent && (() => {
          const assignedGroup = groups.find((g) => g.studentIds.includes(submittedStudent.id)) || groups[0] || {
            id: 'fallback-group',
            name: 'Group 1',
            studentIds: [submittedStudent.id],
          };

          return (
            <SpinWheel
              studentName={submittedStudent.name}
              chosenGroup={assignedGroup}
              groups={groups.length > 0 ? groups : [assignedGroup]}
            />
          );
        })()}

        {!isRegistrationOpen && !submittedStudent && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 text-slate-400">
            <Lock className="h-10 w-10 text-amber-400 mx-auto" />
            <p className="font-bold text-slate-200 text-base">Registration Currently Closed</p>
            <p className="text-xs">The admin has locked student self-registration. Please contact your instructor for adjustments.</p>
          </div>
        )}

        {isRegistrationOpen && !submittedStudent && (
          <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
            
            {errorMessage && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Only Name Field */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                autoFocus
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving to Central Database...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Submit Registration</span>
                </>
              )}
            </button>

          </form>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-600">
        Student Group Allocation System &bull; {targetGroupCount} Equal Groups
      </footer>

    </div>
  );
};
