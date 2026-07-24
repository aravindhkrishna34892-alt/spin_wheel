import React, { useState } from 'react';
import { Layers, Lock, UserPlus, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GroupingConfig } from '../types';

interface GeneratorControlsProps {
  config: GroupingConfig;
  onChangeConfig: (newConfig: GroupingConfig) => void;
  onGenerate: () => void;
  totalStudents: number;
  hasExistingGroups: boolean;
  onAddStudent: (name: string) => void;
  onSetTotalStudents: (count: number) => void;
}

export const GeneratorControls: React.FC<GeneratorControlsProps> = ({
  config,
  onChangeConfig,
  onGenerate,
  totalStudents,
  hasExistingGroups,
  onAddStudent,
  onSetTotalStudents,
}) => {
  const [newStudentName, setNewStudentName] = useState('');
  const [isAddingStudent, setIsAddingStudent] = useState(false);

  const handleGenerateClick = () => {
    onGenerate();
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#6366f1', '#a855f7', '#10b981'],
      });
    } catch (e) {
      // ignore
    }
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStudentName.trim()) {
      onAddStudent(newStudentName.trim());
      setNewStudentName('');
      setIsAddingStudent(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
      
      {/* Top Row: Primary Group Action & Quick Add Student */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Left: Primary Action Button */}
        <div className="flex items-center gap-3">
          <button
            disabled={totalStudents === 0}
            onClick={handleGenerateClick}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:pointer-events-none text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition transform active:scale-95 cursor-pointer flex items-center gap-2.5 shrink-0"
          >
            <Layers className="h-4 w-4" />
            <span>{hasExistingGroups ? `Recalculate ${config.targetGroupCount || 16} Groups` : `Organize ${config.targetGroupCount || 16} Groups`}</span>
          </button>

          {/* Quick Add Student Button */}
          {isAddingStudent ? (
            <form onSubmit={handleAddStudentSubmit} className="flex items-center gap-1.5 bg-slate-950 border border-indigo-500/50 rounded-xl p-1">
              <input
                type="text"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Enter student name..."
                className="bg-transparent text-xs text-white px-2.5 py-1 focus:outline-none w-44 font-medium"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition shrink-0"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setIsAddingStudent(false)}
                className="px-2 py-1 text-slate-400 hover:text-white text-xs transition"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsAddingStudent(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 transition cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 text-indigo-400" />
              <span>+ Add Student</span>
            </button>
          )}
        </div>

        {/* Right: Total Students Count & Group Count Adjuster */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Dynamic Variable Total Students Counter (Increases as students log in) */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs shadow-inner">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-slate-400 font-medium">Logged-In Students:</span>
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-0.5">
              <span className="font-extrabold text-sm text-emerald-300 font-mono tracking-tight animate-fade-in">
                {totalStudents}
              </span>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                students
              </span>
            </div>
          </div>

          {/* Number of Groups Display (Fixed Constant: 16) */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs">
            <span className="text-slate-400 font-medium">Number of Groups:</span>
            <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/30 rounded-lg px-2.5 py-0.5">
              <span className="font-extrabold text-sm text-indigo-300 font-mono tracking-tight">
                16
              </span>
              <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider">
                Constant
              </span>
            </div>
          </div>

          {/* Preserve Locks Toggle */}
          <label className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={config.preserveLockedAssignments}
              onChange={(e) =>
                onChangeConfig({ ...config, preserveLockedAssignments: e.target.checked })
              }
              className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
            />
            <Lock className="h-3.5 w-3.5 text-indigo-400" />
            <span>Keep Locks</span>
          </label>

        </div>

      </div>

    </div>
  );
};
