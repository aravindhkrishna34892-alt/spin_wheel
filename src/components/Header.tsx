import React, { useState } from 'react';
import { Users, Download, Printer, Trash2, Sparkles, FileText, UserCheck, Eye, EyeOff, Lock, Unlock, ChevronDown, FileSpreadsheet, Database } from 'lucide-react';
import { GroupStats, GroupingConfig } from '../types';

interface HeaderProps {
  stats: GroupStats;
  totalStudents: number;
  config: GroupingConfig;
  onChangeConfig: (config: GroupingConfig) => void;
  onLoadSampleData: (count?: number) => void;
  onClearAll: () => void;
  onExportAllCSV: () => void;
  onExportAllExcel: () => void;
  onExportAllJSON: () => void;
  onPrint: () => void;
  onOpenImport: () => void;
  onOpenAdminSheet: () => void;
  onSwitchToStudentView: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  stats,
  totalStudents,
  config,
  onChangeConfig,
  onLoadSampleData,
  onClearAll,
  onExportAllCSV,
  onExportAllExcel,
  onExportAllJSON,
  onPrint,
  onOpenImport,
  onOpenAdminSheet,
  onSwitchToStudentView,
}) => {

  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const [customStudentCount, setCustomStudentCount] = useState<string>('200');

  const handleCustomDemoLoad = (count: number) => {
    onLoadSampleData(count);
    setShowDemoMenu(false);
  };

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* App Branding */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">Admin Dashboard</h1>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Admin Mode
                </span>
              </div>
              <p className="text-xs text-slate-400">Manage {config.targetGroupCount || 16}-group allocation & student registration</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Student View Toggle */}
            <button
              onClick={onSwitchToStudentView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition cursor-pointer"
              title="Preview or switch to the student registration portal"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Student Registration View</span>
            </button>

            <div className="h-4 w-[1px] bg-slate-800 mx-0.5 hidden sm:block" />

            {/* Registration Open/Closed Toggle */}
            <button
              onClick={() =>
                onChangeConfig({ ...config, isRegistrationOpen: !config.isRegistrationOpen })
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                config.isRegistrationOpen
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
              }`}
              title="Allow or block student self-registration"
            >
              {config.isRegistrationOpen ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>Reg: {config.isRegistrationOpen ? 'Open' : 'Closed'}</span>
            </button>

            {/* Publish Results Toggle */}
            <button
              onClick={() =>
                onChangeConfig({ ...config, showResultsToStudents: !config.showResultsToStudents })
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                config.showResultsToStudents
                  ? 'bg-purple-500/10 text-purple-300 border-purple-500/30 hover:bg-purple-500/20'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
              title="Control whether students can search & see their assigned group"
            >
              {config.showResultsToStudents ? <Eye className="h-3.5 w-3.5 text-purple-400" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>Results: {config.showResultsToStudents ? 'Published' : 'Hidden'}</span>
            </button>

            <div className="h-4 w-[1px] bg-slate-800 mx-0.5 hidden sm:block" />

            <button
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
              title="Add or import student list"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-400" />
              <span>Import List</span>
            </button>

            {/* Variable Demo Student Generator Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDemoMenu(!showDemoMenu)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                title="Load sample students with custom count"
              >
                <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                <span>Demo Students</span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              {showDemoMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 p-2 space-y-1.5 animate-in fade-in slide-in-from-top-1">
                  <div className="px-2 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Generate Sample Roster
                  </div>
                  
                  <div className="grid grid-cols-3 gap-1">
                    {[50, 100, 250, 500, 800, 1000].map((num) => (
                      <button
                        key={num}
                        onClick={() => handleCustomDemoLoad(num)}
                        className="px-2 py-1 bg-slate-950 hover:bg-indigo-600 hover:text-white border border-slate-800 rounded-lg text-xs font-bold text-slate-300 transition"
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1 border-t border-slate-800">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const num = parseInt(customStudentCount, 10);
                        if (!isNaN(num) && num > 0) {
                          handleCustomDemoLoad(num);
                        }
                      }}
                      className="flex gap-1"
                    >
                      <input
                        type="number"
                        min={1}
                        value={customStudentCount}
                        onChange={(e) => setCustomStudentCount(e.target.value)}
                        placeholder="Custom..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-mono"
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition shrink-0"
                      >
                        Load
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>

            {totalStudents > 0 && (
              <>
                <button
                  onClick={onOpenAdminSheet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition cursor-pointer"
                  title="View Database Admin Sheet & Master Roster"
                >
                  <Database className="h-3.5 w-3.5 text-indigo-200" />
                  <span>Admin Database Sheet</span>
                </button>

                <button
                  onClick={onExportAllExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition cursor-pointer"
                  title="Export complete student log and 16 group allocations to Excel (.xlsx)"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Export Excel (.xlsx)</span>
                </button>

                <button
                  onClick={onExportAllCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                  title="Export all groups as CSV"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                  <span>CSV</span>
                </button>

                <button
                  onClick={onPrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                  title="Print group lists or save as PDF"
                >
                  <Printer className="h-3.5 w-3.5 text-blue-400" />
                  <span>Print</span>
                </button>

                <button
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition cursor-pointer"
                  title="Clear student roster"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
