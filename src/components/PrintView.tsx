import React from 'react';
import { Group, Student } from '../types';

interface PrintViewProps {
  groups: Group[];
  studentsMap: Map<string, Student>;
  singleGroupToPrint?: Group | null;
}

export const PrintView: React.FC<PrintViewProps> = ({
  groups,
  studentsMap,
  singleGroupToPrint,
}) => {
  const groupsToRender = singleGroupToPrint ? [singleGroupToPrint] : groups;

  return (
    <div className="print-only hidden print:block p-8 bg-white text-slate-900 font-sans text-xs">
      
      {/* Printable Document Title */}
      <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-wide">Student Group Allocations</h1>
          <p className="text-slate-600 text-xs mt-1">
            Generated on {new Date().toLocaleDateString()} &bull; Total Groups: {groupsToRender.length}
          </p>
        </div>
        <div className="text-right text-slate-500 text-[10px]">
          Student Group Divider Application
        </div>
      </div>

      {/* Grid of Groups for Print */}
      <div className="grid grid-cols-2 gap-6">
        {groupsToRender.map((group) => (
          <div
            key={group.id}
            className="border border-slate-300 rounded-lg p-4 break-inside-avoid bg-slate-50/50"
          >
            <div className="flex justify-between items-center border-b border-slate-300 pb-2 mb-3">
              <h2 className="text-base font-bold text-slate-900">{group.name}</h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                {group.studentIds.length} Students
              </span>
            </div>

            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600">
                  <th className="py-1 px-1 w-6">#</th>
                  <th className="py-1 px-1">Name</th>
                  <th className="py-1 px-1">ID / Roll No</th>
                </tr>
              </thead>
              <tbody>
                {group.studentIds.map((sId, index) => {
                  const student = studentsMap.get(sId);
                  if (!student) return null;
                  return (
                    <tr key={sId} className="border-b border-slate-200/60">
                      <td className="py-1 px-1 text-slate-500 font-mono">{index + 1}</td>
                      <td className="py-1 px-1 font-medium text-slate-900">{student.name}</td>
                      <td className="py-1 px-1 text-slate-600 font-mono">{student.rollNo || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>

    </div>
  );
};
