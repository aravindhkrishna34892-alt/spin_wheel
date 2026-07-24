import React, { useState } from 'react';
import { X, Search, FileSpreadsheet, Database, RefreshCw, CheckCircle2, UserCheck, ShieldCheck, Download } from 'lucide-react';
import { Group, Student } from '../types';
import { exportToExcel } from '../utils/excelExport';

interface AdminSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  groups: Group[];
  lastUpdated?: string;
}

export const AdminSheetModal: React.FC<AdminSheetModalProps> = ({
  isOpen,
  onClose,
  students,
  groups,
  lastUpdated,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [serverDbSignups, setServerDbSignups] = useState<any[] | null>(null);
  const [isLoadingDb, setIsLoadingDb] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  // Debounce search term to prevent lag while typing with large datasets
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset page when search or group filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedGroupFilter]);

  // Fetch live server database signups on modal open
  React.useEffect(() => {
    if (isOpen) {
      setIsLoadingDb(true);
      fetch('/api/signups')
        .then((res) => res.json())
        .then((data) => {
          if (data && data.success && Array.isArray(data.signups)) {
            setServerDbSignups(data.signups);
          }
        })
        .catch((err) => {
          console.warn('Could not fetch server signups via API:', err);
        })
        .finally(() => {
          setIsLoadingDb(false);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Use serverDbSignups if available, otherwise fallback to prop students
  const activeStudentsList: Student[] = serverDbSignups && serverDbSignups.length > 0
    ? serverDbSignups.map((s) => ({
        id: s.id || `STU-${s.name}`,
        name: s.name,
        email: s.email || undefined,
        rollNo: s.rollNo || undefined,
        gender: s.gender || undefined,
        gpa: s.gpa !== null && s.gpa !== undefined ? Number(s.gpa) : undefined,
        track: s.track || undefined,
        registeredAt: s.registeredAt || s.joinedServerTimestamp || new Date().toISOString(),
      }))
    : students;

  // Map student ID to assigned Group
  const studentGroupMap = new Map<string, { id: number; name: string }>();
  groups.forEach((g) => {
    g.studentIds.forEach((sid) => {
      studentGroupMap.set(sid, { id: g.id, name: g.name });
    });
  });

  // Filter students based on search term & group filter
  const filteredStudents = activeStudentsList.filter((st: any) => {
    const q = debouncedSearchTerm.toLowerCase();
    const matchesSearch =
      st.name.toLowerCase().includes(q) ||
      (st.rollNo && st.rollNo.toLowerCase().includes(q)) ||
      (st.email && st.email.toLowerCase().includes(q)) ||
      st.id.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (selectedGroupFilter === 'all') return true;

    const groupInfo = studentGroupMap.get(st.id) || (
      st.assignedGroupId ? { id: st.assignedGroupId, name: st.assignedGroup || `Group ${st.assignedGroupId}` } : null
    );

    if (selectedGroupFilter === 'unallocated') return !groupInfo;
    return groupInfo?.id.toString() === selectedGroupFilter;
  });

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Admin Database Sheet & Master Roster
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" />
                  Live Database Synced
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Real-time central database records for all joined users ({students.length} total entries)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => exportToExcel(students, groups)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition shadow-md cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Download Excel Sheet (.xlsx)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          
          {/* Search bar */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, roll no, or ID..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Group Filter Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Filter Group:</span>
            <select
              value={selectedGroupFilter}
              onChange={(e) => setSelectedGroupFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Groups ({students.length})</option>
              <option value="unallocated">Unallocated</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id.toString()}>
                  Group {g.id}: {g.name} ({g.studentIds.length})
                </option>
              ))}
            </select>
          </div>

          {lastUpdated && (
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <RefreshCw className="h-3 w-3 text-slate-400" />
              <span>Database Updated: {new Date(lastUpdated).toLocaleTimeString()}</span>
            </div>
          )}
        </div>

        {/* Data Table */}
        <div className="flex-1 overflow-auto p-4 flex flex-col">
          {filteredStudents.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2 flex-1 flex flex-col justify-center">
              <UserCheck className="h-10 w-10 text-slate-600 mx-auto" />
              <p className="font-semibold text-slate-400">No matching student records found</p>
              <p className="text-xs">Adjust search query or group filter above.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3 w-12">#</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Roll / Reg No</th>
                      <th className="px-4 py-3">System ID</th>
                      <th className="px-4 py-3">Assigned Group</th>
                      <th className="px-4 py-3">Registration Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {paginatedStudents.map((s: any, index) => {
                      const overallIndex = (currentPage - 1) * itemsPerPage + index + 1;
                      const groupInfo = studentGroupMap.get(s.id) || (
                        s.assignedGroupId ? { id: s.assignedGroupId, name: s.assignedGroup || `Group ${s.assignedGroupId}` } : null
                      );
                      return (
                        <tr key={s.id} className="hover:bg-slate-900/60 transition">
                          <td className="px-4 py-3 text-slate-500">{overallIndex}</td>
                          <td className="px-4 py-3 font-sans font-semibold text-white">
                            {s.name}
                          </td>
                          <td className="px-4 py-3 text-slate-400">{s.rollNo || 'N/A'}</td>
                          <td className="px-4 py-3 text-slate-500 text-[11px]">{s.id}</td>
                          <td className="px-4 py-3 font-sans">
                            {groupInfo ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                Group {groupInfo.id}: {groupInfo.name}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-slate-800 text-slate-400">
                                Unallocated
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-[11px] font-sans">
                            {s.registeredAt
                              ? new Date(s.registeredAt).toLocaleString()
                              : 'Logged'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 px-1 py-2 border-t border-slate-800/40">
                  <span className="text-xs text-slate-400">
                    Page <strong className="text-white font-mono">{currentPage}</strong> of <strong className="text-white font-mono">{totalPages}</strong> (Filtered: {filteredStudents.length} entries)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg text-xs bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 cursor-pointer font-semibold transition"
                    >
                      Previous
                    </button>
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg text-xs bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 cursor-pointer font-semibold transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Central Database Collection: <code className="text-emerald-300 font-mono">app_data/main</code> & <code className="text-emerald-300 font-mono">student_entries</code></span>
          </div>
          <span>Showing {filteredStudents.length} of {students.length} entries</span>
        </div>

      </div>
    </div>
  );
};
