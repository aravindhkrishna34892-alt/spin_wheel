import React, { useState, useRef } from 'react';
import { Upload, FileText, X, Check, Download, AlertCircle, Sparkles, FileSpreadsheet } from 'lucide-react';
import Papa from 'papaparse';
import { Student } from '../types';
import { SAMPLE_CSV_TEMPLATE } from '../utils/sampleData';
import { readExcelFile } from '../utils/excelExport';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportStudents: (students: Student[], append: boolean) => void;
  onLoadSampleData: (count: number) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportStudents,
  onLoadSampleData,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<Student[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appendMode, setAppendMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle Excel or CSV file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      try {
        const students = await readExcelFile(file);
        if (students.length === 0) {
          setErrorMsg('No valid student records found in Excel spreadsheet.');
        } else {
          setParsedPreview(students);
        }
      } catch (err) {
        setErrorMsg('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
      }
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          try {
            const students: Student[] = [];
            results.data.forEach((row: any, idx: number) => {
              const keys = Object.keys(row);
              const nameKey = keys.find((k) => /name|student|fullname/i.test(k)) || keys[0];
              const idKey = keys.find((k) => /id|roll|reg|number/i.test(k));
              const emailKey = keys.find((k) => /email|mail/i.test(k));
              const genderKey = keys.find((k) => /gender|sex/i.test(k));
              const gpaKey = keys.find((k) => /gpa|score/i.test(k));
              const trackKey = keys.find((k) => /track|major|dept/i.test(k));

              const name = row[nameKey]?.toString().trim();
              if (name) {
                const gpaVal = gpaKey ? parseFloat(row[gpaKey]) : NaN;
                students.push({
                  id: `STU-IMP-${Date.now()}-${idx}`,
                  name,
                  rollNo: idKey ? row[idKey]?.toString().trim() : undefined,
                  email: emailKey ? row[emailKey]?.toString().trim() : undefined,
                  gender: genderKey ? (row[genderKey]?.toString().trim().toLowerCase().startsWith('m') ? 'Male' : row[genderKey]?.toString().trim().toLowerCase().startsWith('f') ? 'Female' : undefined) : undefined,
                  gpa: !isNaN(gpaVal) ? gpaVal : undefined,
                  track: trackKey ? row[trackKey]?.toString().trim() : undefined,
                  registeredAt: new Date().toISOString(),
                });
              }
            });

            if (students.length === 0) {
              setErrorMsg('No valid student records found in CSV file.');
            } else {
              setParsedPreview(students);
            }
          } catch (err) {
            setErrorMsg('Failed to parse CSV file. Please check format.');
          }
        },
        error: (err) => {
          setErrorMsg(`CSV Read Error: ${err.message}`);
        },
      });
    }
  };

  // Handle Text Paste Parsing
  const handleParsePastedText = () => {
    setErrorMsg(null);
    if (!pastedText.trim()) {
      setErrorMsg('Please paste text first.');
      return;
    }

    const lines = pastedText.split('\n').map((l) => l.trim()).filter(Boolean);
    const students: Student[] = [];

    lines.forEach((line, idx) => {
      // Split by comma or tab if available
      let parts = line.split(/[,\t]/).map((p) => p.trim());
      
      let name = '';
      let rollNo: string | undefined = undefined;
      let email: string | undefined = undefined;

      if (parts.length >= 3) {
        name = parts[0];
        rollNo = parts[1];
        email = parts[2];
      } else if (parts.length === 2) {
        name = parts[0];
        if (parts[1].includes('@')) {
          email = parts[1];
        } else {
          rollNo = parts[1];
        }
      } else {
        name = line;
      }

      if (name) {
        students.push({
          id: `STU-PST-${Date.now()}-${idx}`,
          name,
          rollNo,
          email,
        });
      }
    });

    if (students.length === 0) {
      setErrorMsg('No valid names detected.');
    } else {
      setParsedPreview(students);
    }
  };

  const handleConfirmImport = () => {
    if (parsedPreview.length === 0) return;
    onImportStudents(parsedPreview, appendMode);
    setParsedPreview([]);
    setPastedText('');
    onClose();
  };

  const downloadSampleTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_students_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Import Student Roster</h3>
              <p className="text-xs text-slate-400">Add students via CSV/Excel upload or text paste</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs & Quick Action */}
        <div className="px-6 pt-4 flex flex-wrap items-center justify-between gap-3 bg-slate-950/50 border-b border-slate-800">
          <div className="flex gap-2">
            <button
              onClick={() => { setActiveTab('upload'); setErrorMsg(null); }}
              className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition flex items-center gap-2 ${
                activeTab === 'upload'
                  ? 'bg-slate-900 text-indigo-400 border-t-2 border-indigo-500'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              CSV / Excel File
            </button>
            <button
              onClick={() => { setActiveTab('paste'); setErrorMsg(null); }}
              className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition flex items-center gap-2 ${
                activeTab === 'paste'
                  ? 'bg-slate-900 text-indigo-400 border-t-2 border-indigo-500'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Paste Text / Names
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              onClick={() => {
                onLoadSampleData(500);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load 500 Sample Students
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'upload' ? (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-indigo-500/50 bg-slate-950/40 hover:bg-slate-950/80 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 group"
              >
                <div className="h-12 w-12 rounded-full bg-slate-800 group-hover:bg-indigo-500/20 text-slate-400 group-hover:text-indigo-400 flex items-center justify-center transition">
                  <Upload className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">
                    Click to browse or drop CSV / Excel file here
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supports headers: Name, ID/Roll Number, Email
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,.txt,.tsv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <span>Need a template?</span>
                <button
                  onClick={downloadSampleTemplate}
                  className="text-indigo-400 hover:underline flex items-center gap-1 font-medium"
                >
                  <Download className="h-3 w-3" />
                  Download Sample CSV Template
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-300">
                Paste names (one per line, or comma/tab separated: Name, ID, Email)
              </label>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`Alex Smith, 2026-CS-001, alex@uni.edu\nJordan Johnson, 2026-CS-002, jordan@uni.edu\nTaylor Williams\nMorgan Brown`}
                rows={6}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500/50 placeholder:text-slate-600 resize-none"
              />
              <button
                onClick={handleParsePastedText}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition border border-slate-700 cursor-pointer"
              >
                Parse Pasted Names
              </button>
            </div>
          )}

          {/* Parsed Preview Table */}
          {parsedPreview.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Check className="h-4 w-4" />
                  Parsed {parsedPreview.length} Students Ready to Import
                </span>

                <div className="flex items-center gap-2 text-xs">
                  <label className="text-slate-400 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appendMode}
                      onChange={(e) => setAppendMode(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Append to existing list</span>
                  </label>
                </div>
              </div>

              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 sticky top-0 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">ID / Roll No</th>
                      <th className="px-3 py-2">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {parsedPreview.slice(0, 100).map((st, i) => (
                      <tr key={st.id} className="hover:bg-slate-900/50">
                        <td className="px-3 py-1.5 text-slate-500">{i + 1}</td>
                        <td className="px-3 py-1.5 font-medium text-white">{st.name}</td>
                        <td className="px-3 py-1.5 text-slate-400 font-mono">{st.rollNo || '-'}</td>
                        <td className="px-3 py-1.5 text-slate-400">{st.email || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedPreview.length > 100 && (
                  <div className="p-2 text-center text-xs text-slate-500 bg-slate-900">
                    + {parsedPreview.length - 100} more students...
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={parsedPreview.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition cursor-pointer flex items-center gap-2"
          >
            <Check className="h-4 w-4" />
            Import {parsedPreview.length} Students
          </button>
        </div>

      </div>
    </div>
  );
};
