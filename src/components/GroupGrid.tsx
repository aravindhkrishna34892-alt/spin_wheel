import React, { useState } from 'react';
import { LayoutGrid, Table as TableIcon, Search, SlidersHorizontal, Lock, ArrowRightLeft } from 'lucide-react';
import { Group, Student, ViewMode } from '../types';
import { GroupCard } from './GroupCard';

interface GroupGridProps {
  groups: Group[];
  studentsMap: Map<string, Student>;
  targetCapacities: number[];
  onUpdateGroup: (updatedGroup: Group) => void;
  onToggleLockGroup: (groupId: number) => void;
  onToggleLockStudent: (studentId: string) => void;
  onMoveStudent: (studentId: string, fromGroupId: number, toGroupId: number) => void;
  onExportGroupCSV: (group: Group) => void;
  onPrintGroup: (group: Group) => void;
}

export const GroupGrid: React.FC<GroupGridProps> = ({
  groups,
  studentsMap,
  targetCapacities,
  onUpdateGroup,
  onToggleLockGroup,
  onToggleLockStudent,
  onMoveStudent,
  onExportGroupCSV,
  onPrintGroup,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<number | 'all'>('all');
  const [draggedStudentInfo, setDraggedStudentInfo] = useState<{
    studentId: string;
    fromGroupId: number;
  } | null>(null);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, studentId: string, fromGroupId: number) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ studentId, fromGroupId }));
    setDraggedStudentInfo({ studentId, fromGroupId });
  };

  const handleDrop = (e: React.DragEvent, toGroupId: number) => {
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (dataStr) {
        const { studentId, fromGroupId } = JSON.parse(dataStr);
        if (studentId && fromGroupId && fromGroupId !== toGroupId) {
          onMoveStudent(studentId, fromGroupId, toGroupId);
        }
      }
    } catch (err) {
      // fallback
      if (draggedStudentInfo && draggedStudentInfo.fromGroupId !== toGroupId) {
        onMoveStudent(draggedStudentInfo.studentId, draggedStudentInfo.fromGroupId, toGroupId);
      }
    }
    setDraggedStudentInfo(null);
  };

  // Filter groups if group filter selected
  const visibleGroups = groups.filter((g) => {
    if (selectedGroupFilter !== 'all' && g.id !== selectedGroupFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      
      {/* Search & Layout View Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-sm">
        
        {/* Global Student Search */}
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Find student by name, ID or email..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Filters and View Switcher */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          
          {/* Group Filter Dropdown */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <select
              value={selectedGroupFilter}
              onChange={(e) =>
                setSelectedGroupFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">Show All {groups.length} Groups</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.studentIds.length})
                </option>
              ))}
            </select>
          </div>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Grid</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Compact Matrix Table View"
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Table</span>
            </button>
          </div>

        </div>

      </div>

      {/* Global Search Results Drawer if global search active */}
      {globalSearch.trim() && (
        <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-2xl p-4 text-xs">
          <h4 className="font-bold text-indigo-300 mb-2">
            Search Matches across all groups for "{globalSearch}":
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {groups.flatMap((g) =>
              g.studentIds
                .map((sId) => studentsMap.get(sId))
                .filter((st): st is Student => {
                  if (!st) return false;
                  const q = globalSearch.toLowerCase();
                  return (
                    st.name.toLowerCase().includes(q) ||
                    (st.rollNo && st.rollNo.toLowerCase().includes(q)) ||
                    (st.email && st.email.toLowerCase().includes(q))
                  );
                })
                .map((st) => (
                  <div
                    key={st.id}
                    className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-white">{st.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{st.rollNo || st.email}</div>
                    </div>
                    <span className="px-2 py-1 rounded-md bg-indigo-600/30 text-indigo-300 font-bold border border-indigo-500/30">
                      {g.name}
                    </span>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* View Mode Rendering */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleGroups.map((group, idx) => (
            <GroupCard
              key={group.id}
              group={group}
              allGroups={groups}
              studentsMap={studentsMap}
              targetCapacity={targetCapacities[group.id - 1] || 31}
              onUpdateGroup={onUpdateGroup}
              onToggleLockGroup={onToggleLockGroup}
              onToggleLockStudent={onToggleLockStudent}
              onMoveStudent={onMoveStudent}
              onExportGroupCSV={onExportGroupCSV}
              onPrintGroup={onPrintGroup}
              onDragStartStudent={handleDragStart}
              onDropStudent={handleDrop}
            />
          ))}
        </div>
      ) : (
        /* Matrix / Compact Table View */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Lock</th>
                  <th className="px-4 py-3">Student Roster Preview</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {visibleGroups.map((group) => (
                  <tr key={group.id} className="hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-bold text-white">{group.name}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-emerald-400">
                      {group.studentIds.length} students
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onToggleLockGroup(group.id)}
                        className={`p-1 rounded transition ${
                          group.isLocked ? 'text-indigo-400 bg-indigo-500/20' : 'text-slate-500'
                        }`}
                      >
                        {group.isLocked ? <Lock className="h-4 w-4" /> : 'Unlocked'}
                      </button>
                    </td>
                    <td className="px-4 py-3 max-w-xl truncate text-slate-400">
                      {group.studentIds
                        .map((id) => studentsMap.get(id)?.name)
                        .filter(Boolean)
                        .join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onExportGroupCSV(group)}
                        className="text-xs font-medium text-emerald-400 hover:underline mr-3"
                      >
                        CSV
                      </button>
                      <button
                        onClick={() => onPrintGroup(group)}
                        className="text-xs font-medium text-blue-400 hover:underline"
                      >
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
