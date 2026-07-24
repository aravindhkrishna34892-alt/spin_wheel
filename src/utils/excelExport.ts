import * as XLSX from 'xlsx';
import { Group, Student } from '../types';

/**
 * Exports all logged/registered students and group allocations to a complete multi-sheet Excel (.xlsx) file.
 */
export function exportToExcel(students: Student[], groups: Group[]) {
  // Create a map from studentId -> Group info
  const studentGroupMap = new Map<string, { id: number; name: string }>();
  groups.forEach((g) => {
    g.studentIds.forEach((sid) => {
      studentGroupMap.set(sid, { id: g.id, name: g.name });
    });
  });

  // Sheet 1: All Logged Students Master Roster
  const studentRows = students.map((s, idx) => {
    const groupInfo = studentGroupMap.get(s.id);
    return {
      'S.No': idx + 1,
      'Student ID': s.id,
      'Roll / Reg No': s.rollNo || 'N/A',
      'Full Name': s.name,
      'Email Address': s.email || 'N/A',
      'Gender': s.gender || 'Not Specified',
      'GPA': s.gpa !== undefined ? s.gpa : 'N/A',
      'Track / Specialization': s.track || 'Unassigned',
      'Assigned Group ID': groupInfo ? groupInfo.id : 'Unallocated',
      'Assigned Group Name': groupInfo ? groupInfo.name : 'Unallocated',
      'Registration Time': s.registeredAt
        ? new Date(s.registeredAt).toLocaleString()
        : 'N/A',
    };
  });

  const studentSheet = XLSX.utils.json_to_sheet(studentRows);
  // Auto-set column widths
  studentSheet['!cols'] = [
    { wch: 6 },  // S.No
    { wch: 22 }, // Student ID
    { wch: 18 }, // Roll No
    { wch: 26 }, // Full Name
    { wch: 28 }, // Email Address
    { wch: 12 }, // Gender
    { wch: 8 },  // GPA
    { wch: 22 }, // Track
    { wch: 18 }, // Assigned Group ID
    { wch: 22 }, // Assigned Group Name
    { wch: 22 }, // Registration Time
  ];

  // Sheet 2: Group-by-Group Allocations
  const groupAllocationRows: any[] = [];
  groups.forEach((g) => {
    const groupStudents = g.studentIds
      .map((id) => students.find((s) => s.id === id))
      .filter((s): s is Student => s !== undefined);

    if (groupStudents.length === 0) {
      groupAllocationRows.push({
        'Group ID': g.id,
        'Group Name': g.name,
        'Member S.No': '-',
        'Student ID': '-',
        'Roll No': '-',
        'Student Name': '(Empty Group)',
        'Email': '-',
        'Gender': '-',
        'GPA': '-',
        'Track': '-',
      });
    } else {
      groupStudents.forEach((st, mIdx) => {
        groupAllocationRows.push({
          'Group ID': g.id,
          'Group Name': g.name,
          'Member S.No': mIdx + 1,
          'Student ID': st.id,
          'Roll No': st.rollNo || 'N/A',
          'Student Name': st.name,
          'Email': st.email || 'N/A',
          'Gender': st.gender || 'N/A',
          'GPA': st.gpa !== undefined ? st.gpa : 'N/A',
          'Track': st.track || 'N/A',
        });
      });
    }
  });

  const groupSheet = XLSX.utils.json_to_sheet(groupAllocationRows);
  groupSheet['!cols'] = [
    { wch: 10 }, // Group ID
    { wch: 16 }, // Group Name
    { wch: 12 }, // Member S.No
    { wch: 22 }, // Student ID
    { wch: 18 }, // Roll No
    { wch: 24 }, // Student Name
    { wch: 26 }, // Email
    { wch: 10 }, // Gender
    { wch: 8 },  // GPA
    { wch: 20 }, // Track
  ];

  // Sheet 3: Group Statistics Summary
  const statsRows = groups.map((g) => {
    const groupStudents = g.studentIds
      .map((id) => students.find((s) => s.id === id))
      .filter((s): s is Student => s !== undefined);

    const total = groupStudents.length;
    const maleCount = groupStudents.filter((s) => s.gender === 'Male').length;
    const femaleCount = groupStudents.filter((s) => s.gender === 'Female').length;
    const gpaSum = groupStudents.reduce((sum, s) => sum + (s.gpa || 0), 0);
    const avgGpa = total > 0 ? (gpaSum / total).toFixed(2) : '0.00';

    return {
      'Group ID': g.id,
      'Group Name': g.name,
      'Total Members': total,
      'Male Members': maleCount,
      'Female Members': femaleCount,
      'Average GPA': avgGpa,
      'Status': g.isLocked ? 'Locked' : 'Unlocked',
    };
  });

  const statsSheet = XLSX.utils.json_to_sheet(statsRows);
  statsSheet['!cols'] = [
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 12 },
  ];

  // Combine into Workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, studentSheet, 'All Students Log');
  XLSX.utils.book_append_sheet(workbook, groupSheet, '16 Group Allocations');
  XLSX.utils.book_append_sheet(workbook, statsSheet, 'Group Statistics');

  // Trigger Excel file download
  XLSX.writeFile(workbook, `Student_Group_Allocations_${new Date().toISOString().split('T')[0]}.xlsx`);
}

/**
 * Parses an Excel (.xlsx, .xls) or CSV file and converts it into Student objects.
 */
export async function readExcelFile(file: File): Promise<Student[]> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  const students: Student[] = [];

  rawRows.forEach((row, idx) => {
    const keys = Object.keys(row);
    const nameKey = keys.find((k) => /name|student|fullname/i.test(k)) || keys[0];
    const idKey = keys.find((k) => /roll|reg|id|number/i.test(k));
    const emailKey = keys.find((k) => /email|mail/i.test(k));
    const genderKey = keys.find((k) => /gender|sex/i.test(k));
    const gpaKey = keys.find((k) => /gpa|score|grade/i.test(k));
    const trackKey = keys.find((k) => /track|major|dept|department|branch/i.test(k));

    const name = row[nameKey]?.toString().trim();
    if (name && name.toLowerCase() !== 'full name' && name.toLowerCase() !== 'name') {
      const gpaVal = gpaKey ? parseFloat(row[gpaKey]) : NaN;
      students.push({
        id: `STU-XLS-${Date.now()}-${idx}`,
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

  return students;
}
