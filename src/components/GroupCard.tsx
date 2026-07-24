import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  Download,
  Printer,
  Search,
  Pencil,
  Camera,
  Check,
  X,
  Users,
} from 'lucide-react';
import { Group, Student } from '../types';
import { GroupAvatarModal, PRESET_AVATAR_BADGES } from './GroupAvatarModal';

interface GroupCardProps {
  group: Group;
  allGroups: Group[];
  studentsMap: Map<string, Student>;
  targetCapacity: number;
  onUpdateGroup: (updatedGroup: Group) => void;
  onToggleLockGroup: (groupId: number) => void;
  onToggleLockStudent: (studentId: string) => void;
  onMoveStudent: (studentId: string, fromGroupId: number, toGroupId: number) => void;
  onExportGroupCSV: (group: Group) => void;
  onPrintGroup: (group: Group) => void;
  onDragStartStudent: (e: React.DragEvent, studentId: string, fromGroupId: number) => void;
  onDropStudent: (e: React.DragEvent, toGroupId: number) => void;
}

export const GroupCard: React.FC<GroupCardProps> = ({
  group,
  allGroups,
  studentsMap,
  targetCapacity,
  onUpdateGroup,
  onToggleLockGroup,
  onToggleLockStudent,
  onMoveStudent,
  onExportGroupCSV,
  onPrintGroup,
  onDragStartStudent,
  onDropStudent,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(group.name);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(15);

  const studentCount = group.studentIds.length;
  const sizeDiff = studentCount - targetCapacity;

  // Filter students inside this group card
  const displayedStudentIds = group.studentIds.filter((sId) => {
    if (!searchTerm.trim()) return true;
    const st = studentsMap.get(sId);
    if (!st) return false;
    const q = searchTerm.toLowerCase();
    return st.name.toLowerCase().includes(q);
  });

  // Reset limit when search term changes for responsiveness
  React.useEffect(() => {
    setDisplayLimit(15);
  }, [searchTerm]);

  const visibleStudentIds = displayedStudentIds.slice(0, displayLimit);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    onDropStudent(e, group.id);
  };

  const handleSaveName = () => {
    const trimmed = editedName.trim();
    if (trimmed) {
      onUpdateGroup({ ...group, name: trimmed });
    } else {
      setEditedName(group.name);
    }
    setIsEditingName(false);
  };

  const handleSaveAvatar = (groupId: number, avatarUrl?: string, avatarPreset?: string) => {
    onUpdateGroup({
      ...group,
      avatarUrl,
      avatarPreset,
    });
  };

  // Render Group Avatar / Profile Photo
  const renderGroupAvatar = () => {
    if (group.avatarUrl) {
      return (
        <div className="relative group/avatar cursor-pointer shrink-0" onClick={() => setIsAvatarModalOpen(true)}>
          <img
            src={group.avatarUrl}
            alt={group.name}
            className="h-9 w-9 rounded-xl object-cover border border-slate-700 shadow-md group-hover/avatar:opacity-80 transition"
          />
          <span className="absolute -bottom-1 -right-1 bg-slate-900 border border-slate-700 text-indigo-400 rounded-full p-0.5 opacity-0 group-hover/avatar:opacity-100 transition">
            <Camera className="h-2.5 w-2.5" />
          </span>
        </div>
      );
    }

    if (group.avatarPreset) {
      const preset = PRESET_AVATAR_BADGES.find((b) => b.id === group.avatarPreset);
      if (preset) {
        const IconComp = preset.icon;
        return (
          <div
            className={`relative group/avatar cursor-pointer shrink-0 h-9 w-9 rounded-xl bg-gradient-to-br ${preset.gradient} flex items-center justify-center text-white shadow-md group-hover/avatar:opacity-80 transition`}
            onClick={() => setIsAvatarModalOpen(true)}
            title="Change Group Profile Photo"
          >
            <IconComp className="h-4 w-4" />
            <span className="absolute -bottom-1 -right-1 bg-slate-900 border border-slate-700 text-indigo-400 rounded-full p-0.5 opacity-0 group-hover/avatar:opacity-100 transition">
              <Camera className="h-2.5 w-2.5" />
            </span>
          </div>
        );
      }
    }

    // Default Avatar Badge
    return (
      <div
        className="relative group/avatar cursor-pointer shrink-0 h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-indigo-400 shadow-sm transition"
        onClick={() => setIsAvatarModalOpen(true)}
        title="Set Group Profile Photo"
      >
        <Users className="h-4 w-4" />
        <span className="absolute -bottom-1 -right-1 bg-slate-900 border border-slate-700 text-indigo-400 rounded-full p-0.5 opacity-0 group-hover/avatar:opacity-100 transition">
          <Camera className="h-2.5 w-2.5" />
        </span>
      </div>
    );
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-slate-900 border rounded-2xl flex flex-col transition-all duration-200 overflow-hidden shadow-sm ${
        isDragOver
          ? 'border-indigo-500 bg-indigo-950/20 ring-2 ring-indigo-500/50 scale-[1.01]'
          : group.isLocked
          ? 'border-indigo-500/40'
          : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      {/* Group Header */}
      <div className="px-3.5 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          
          {/* Profile Photo Avatar */}
          {renderGroupAvatar()}

          {/* Group Name (Editable) */}
          <div className="min-w-0 flex-1">
            {isEditingName ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveName();
                    if (e.key === 'Escape') setIsEditingName(false);
                  }}
                  autoFocus
                  className="w-full bg-slate-900 border border-indigo-500 rounded px-2 py-0.5 text-xs text-white font-bold focus:outline-none"
                />
                <button
                  onClick={handleSaveName}
                  className="p-1 text-emerald-400 hover:bg-slate-800 rounded transition"
                  title="Save Name"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setIsEditingName(false)}
                  className="p-1 text-slate-400 hover:bg-slate-800 rounded transition"
                  title="Cancel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 group/title">
                <h3
                  onClick={() => setIsEditingName(true)}
                  className="font-bold text-sm text-white truncate cursor-pointer hover:text-indigo-300 transition"
                  title="Click to rename group"
                >
                  {group.name}
                </h3>
                <button
                  onClick={() => setIsEditingName(true)}
                  className="p-0.5 text-slate-500 hover:text-indigo-300 opacity-0 group-hover/title:opacity-100 transition"
                  title="Rename Group"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  sizeDiff === 0
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : sizeDiff > 0
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                }`}
                title={`Target capacity: ${targetCapacity}`}
              >
                {studentCount} Students
              </span>
            </div>
          </div>
        </div>

        {/* Group Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={() => setIsAvatarModalOpen(true)}
            title="Change Group Profile Photo"
            className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => onExportGroupCSV(group)}
            title="Download CSV for this group"
            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => onPrintGroup(group)}
            title="Print this group"
            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => onToggleLockGroup(group.id)}
            title={group.isLocked ? 'Unlock Group' : 'Lock Group'}
            className={`p-1.5 rounded-lg transition ${
              group.isLocked
                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {group.isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Internal Search if group has many students */}
      {studentCount > 8 && (
        <div className="px-3 pt-2.5 pb-1">
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search in group..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2 py-1 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {/* Student List */}
      <div className="p-3 flex-1 overflow-y-auto max-h-[380px] space-y-1.5 divide-y divide-slate-800/40">
        {visibleStudentIds.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500 italic">
            {searchTerm ? 'No matching student in group' : 'Drop students here'}
          </div>
        ) : (
          <>
            {visibleStudentIds.map((studentId, idx) => {
              const student = studentsMap.get(studentId);
              if (!student) return null;

              return (
                <div
                  key={student.id}
                  draggable
                  onDragStart={(e) => onDragStartStudent(e, student.id, group.id)}
                  className="pt-1.5 first:pt-0 group flex items-center justify-between gap-2 p-2 hover:bg-slate-800/60 rounded-xl transition cursor-grab active:cursor-grabbing border border-transparent hover:border-slate-800"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="text-slate-500 text-[11px] font-mono w-5 text-right shrink-0">
                      {idx + 1}.
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-200 truncate">
                          {student.name}
                        </span>
                        {student.isLocked && (
                          <Lock className="h-3 w-3 text-indigo-400 shrink-0" title="Locked to group" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Move Dropdown & Lock Control */}
                  <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition">
                    <button
                      onClick={() => onToggleLockStudent(student.id)}
                      title={student.isLocked ? 'Unlock Student' : 'Lock Student to Group'}
                      className={`p-1 rounded transition ${
                        student.isLocked ? 'text-indigo-400 bg-indigo-500/20' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {student.isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    </button>

                    <select
                      value=""
                      onChange={(e) => {
                        const toGroup = Number(e.target.value);
                        if (toGroup) {
                          onMoveStudent(student.id, group.id, toGroup);
                        }
                      }}
                      className="bg-slate-950 border border-slate-800 text-[11px] text-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="" disabled>
                        Move to...
                      </option>
                      {allGroups
                        .filter((g) => g.id !== group.id)
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({g.studentIds.length})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              );
            })}

            {displayedStudentIds.length > displayLimit && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setDisplayLimit((prev) => prev + 25)}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold hover:underline py-1.5 px-3 bg-slate-950/40 rounded-xl border border-slate-800/60 w-full cursor-pointer transition"
                >
                  + Show {displayedStudentIds.length - displayLimit} more students
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Group Profile Photo Modal */}
      <GroupAvatarModal
        group={group}
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        onSaveAvatar={handleSaveAvatar}
      />

    </div>
  );
};
