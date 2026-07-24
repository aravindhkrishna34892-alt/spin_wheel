import Papa from 'papaparse';
import { Group, Student } from '../types';

export function exportGroupsToCSV(groups: Group[], studentsMap: Map<string, Student>, filename = 'student_groups.csv') {
  const data: Array<{
    'Group Number': number;
    'Group Name': string;
    'Student Name': string;
    'Roll / ID': string;
    'Email': string;
    'Status': string;
  }> = [];

  groups.forEach((group) => {
    group.studentIds.forEach((studentId) => {
      const student = studentsMap.get(studentId);
      if (student) {
        data.push({
          'Group Number': group.id,
          'Group Name': group.name,
          'Student Name': student.name,
          'Roll / ID': student.rollNo || '',
          'Email': student.email || '',
          'Status': student.isLocked ? 'Locked' : 'Unlocked',
        });
      }
    });
  });

  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSingleGroupCSV(group: Group, studentsMap: Map<string, Student>) {
  exportGroupsToCSV([group], studentsMap, `${group.name.toLowerCase().replace(/\s+/g, '_')}_members.csv`);
}

export function exportGroupsToJSON(groups: Group[], studentsMap: Map<string, Student>, filename = 'student_groups.json') {
  const result = groups.map((g) => ({
    groupId: g.id,
    groupName: g.name,
    studentCount: g.studentIds.length,
    students: g.studentIds
      .map((id) => studentsMap.get(id))
      .filter((s): s is Student => Boolean(s))
      .map((s) => ({
        id: s.id,
        name: s.name,
        rollNo: s.rollNo || '',
        email: s.email || '',
        isLocked: s.isLocked || false,
      })),
  }));

  const jsonStr = JSON.stringify(result, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerPrintView() {
  window.print();
}
