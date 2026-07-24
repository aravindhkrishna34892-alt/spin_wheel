import { Student } from '../types';

const FIRST_NAMES = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Sam', 'Chris', 'Pat', 'Riley', 'Avery', 'Dakota',
  'Cameron', 'Skyler', 'Peyton', 'Quinn', 'Reese', 'Rowan', 'Hayden', 'Emerson', 'Finley', 'Sage',
  'Liam', 'Noah', 'Oliver', 'James', 'Elijah', 'William', 'Henry', 'Lucas', 'Benjamin', 'Theodore',
  'Emma', 'Olivia', 'Ava', 'Sophia', 'Isabella', 'Mia', 'Evelyn', 'Harper', 'Camila', 'Gianna',
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Dev', 'Diya', 'Arjun', 'Sanya', 'Kabir', 'Isha',
  'Wei', 'Ming', 'Xiu', 'Chen', 'Hao', 'Ying', 'Jie', 'Ling', 'Tao', 'Mei',
  'Mateo', 'Sofia', 'Santiago', 'Camila', 'Leonardo', 'Valentina', 'Sebastian', 'Isabella', 'Gael', 'Valeria'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Sharma', 'Verma', 'Patel', 'Rao', 'Kumar', 'Singh', 'Gupta', 'Mehta', 'Joshi', 'Nair',
  'Zhang', 'Wang', 'Li', 'Zhao', 'Liu', 'Chen', 'Yang', 'Huang', 'Wu', 'Xu'
];

const DEPARTMENTS = ['CS', 'EE', 'ME', 'CE', 'BIO', 'DS', 'AI', 'MATH'];

export function generateSampleStudents(count: number = 500): Student[] {
  const students: Student[] = [];
  const usedIds = new Set<string>();

  for (let i = 1; i <= count; i++) {
    const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const name = `${fn} ${ln}`;

    const dept = DEPARTMENTS[Math.floor(Math.random() * DEPARTMENTS.length)];
    const padNum = String(i).padStart(3, '0');
    const rollNo = `2026-${dept}-${padNum}`;
    
    // Ensure unique ID
    let studentId = `STU-${padNum}`;
    while (usedIds.has(studentId)) {
      studentId = `STU-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    usedIds.add(studentId);

    const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@university.edu`;

    students.push({
      id: studentId,
      name,
      rollNo,
      email,
    });
  }

  return students;
}

export const SAMPLE_CSV_TEMPLATE = `Name,ID,Email
Alex Smith,2026-CS-001,alex.smith@university.edu
Jordan Johnson,2026-CS-002,jordan.johnson@university.edu
Taylor Williams,2026-EE-003,taylor.williams@university.edu
Morgan Brown,2026-ME-004,morgan.brown@university.edu
Sam Jones,2026-DS-005,sam.jones@university.edu`;
