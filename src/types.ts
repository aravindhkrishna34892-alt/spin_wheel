export interface Student {
  id: string;
  name: string;
  rollNo?: string;
  email?: string;
  gender?: 'Male' | 'Female' | string;
  gpa?: number;
  track?: string;
  registeredAt?: string;
  notes?: string;
  isLocked?: boolean;
  lockedGroupId?: number | null; // Group ID (1 to 16) if explicitly locked to a group
}

export interface Group {
  id: number; // 1 to N
  name: string;
  studentIds: string[];
  isLocked?: boolean; // Lock entire group from auto-reshuffling
  avatarUrl?: string; // Custom image URL for group profile photo
  avatarPreset?: string; // Preset icon badge / style key
}

export interface GroupingConfig {
  targetGroupCount: number; // default 16
  seed: string;
  useSeed: boolean;
  preserveLockedAssignments: boolean;
  isRegistrationOpen: boolean;
  showResultsToStudents: boolean;
  distributionStrategy?: 'fcfs' | 'random'; // First Come First Serve (default) or Random
}

export type UserRole = 'student' | 'admin';

export interface GroupStats {
  totalStudents: number;
  totalGroups: number;
  minGroupSize: number;
  maxGroupSize: number;
  isPerfectlyBalanced: boolean;
  sizeDistribution: Record<number, number>; // size -> count of groups with this size
}

export type ViewMode = 'grid' | 'table' | 'single';
