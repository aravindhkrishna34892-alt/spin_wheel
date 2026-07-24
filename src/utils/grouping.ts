import { Group, GroupStats, GroupingConfig, Student } from '../types';
import { createPRNG, shuffleArray } from './random';

/**
 * Calculates target capacity for each group (1 to groupCount)
 * Distributes remainder evenly to the first 'remainder' groups.
 */
export function calculateTargetGroupCapacities(
  totalStudents: number,
  groupCount: number = 16
): number[] {
  if (groupCount <= 0) return [];
  const baseSize = Math.floor(totalStudents / groupCount);
  const remainder = totalStudents % groupCount;

  const capacities: number[] = [];
  for (let i = 0; i < groupCount; i++) {
    capacities.push(baseSize + (i < remainder ? 1 : 0));
  }
  return capacities;
}

const DEFAULT_GROUP_NAMES = [
  'Spider man',
  'Robot',
  'Snake',
  'Frog',
  'Unni',
  'Rolando',
  'Zombie',
  'Shahrukh khan',
  'Kanthara',
  'Mammoty',
  'Mohanlal',
  'Nagavali',
  'Pushpa',
  'Ponikara',
  'Suresh gopi',
  'Shine Tom Chacko'
];

/**
 * Distribute students into groups.
 * Respects locked students and seed reproducibility.
 */
export function divideStudentsIntoGroups(
  students: Student[],
  config: GroupingConfig,
  existingGroups: Group[] = []
 ): Group[] {
   const groupCount = config.targetGroupCount || 16;
   const prng = config.useSeed ? createPRNG(config.seed) : Math.random;
 
   // Initialize group containers
   const groups: Group[] = Array.from({ length: groupCount }, (_, index) => {
     const groupId = index + 1;
     const existing = existingGroups.find((g) => g.id === groupId);
     const defaultName = DEFAULT_GROUP_NAMES[index] || `Group ${groupId}`;
     const name = existing?.name && !existing.name.startsWith('Group ') ? existing.name : defaultName;
     return {
       id: groupId,
       name,
       studentIds: [],
       isLocked: existing?.isLocked || false,
       avatarUrl: existing?.avatarUrl,
       avatarPreset: existing?.avatarPreset,
     };
   });

  const assignedStudentIds = new Set<string>();

  // 1. First, preserve locked groups if locked
  if (config.preserveLockedAssignments) {
    groups.forEach((group) => {
      if (group.isLocked) {
        const existing = existingGroups.find((g) => g.id === group.id);
        if (existing) {
          existing.studentIds.forEach((sId) => {
            // Check student still exists
            if (students.some((s) => s.id === sId)) {
              group.studentIds.push(sId);
              assignedStudentIds.add(sId);
            }
          });
        }
      }
    });
  }

  // 2. Preserve individually locked students to specific groups
  students.forEach((student) => {
    if (assignedStudentIds.has(student.id)) return;

    if (student.isLocked && student.lockedGroupId && student.lockedGroupId >= 1 && student.lockedGroupId <= groupCount) {
      const targetGroup = groups.find((g) => g.id === student.lockedGroupId);
      if (targetGroup) {
        targetGroup.studentIds.push(student.id);
        assignedStudentIds.add(student.id);
      }
    }
  });

  // 3. Collect remaining unlocked students in registration/arrival order
  const unassignedStudents = students.filter((s) => !assignedStudentIds.has(s.id));

  // 4. Check distribution strategy: FCFS (First Come First Serve) vs Random
  const isFCFS = config.distributionStrategy === 'fcfs';

  // If random mode, shuffle unassigned students using PRNG
  const orderedUnassigned = isFCFS
    ? unassignedStudents
    : shuffleArray(unassignedStudents, prng);

  // 5. Calculate ideal capacities for groups considering total students
  const idealCapacities = calculateTargetGroupCapacities(students.length, groupCount);

  // 6. Fill groups in FCFS sequential order or headroom-balanced random order
  orderedUnassigned.forEach((student, seqIdx) => {
    let bestGroupIdx = -1;

    if (isFCFS) {
      // First Come First Serve round-robin target index
      const preferredIdx = seqIdx % groupCount;

      // Check if preferred group is open and has headroom
      const prefGroup = groups[preferredIdx];
      const isPrefLocked = config.preserveLockedAssignments && prefGroup.isLocked;

      if (!isPrefLocked) {
        bestGroupIdx = preferredIdx;
      } else {
        // Find next open group in round-robin order with lowest count
        let minCount = Infinity;
        for (let step = 0; step < groupCount; step++) {
          const candidateIdx = (preferredIdx + step) % groupCount;
          const candidateGroup = groups[candidateIdx];
          const isCandLocked = config.preserveLockedAssignments && candidateGroup.isLocked;
          if (!isCandLocked && candidateGroup.studentIds.length < minCount) {
            minCount = candidateGroup.studentIds.length;
            bestGroupIdx = candidateIdx;
          }
        }
      }
    } else {
      // Random/headroom mode: Find all groups with biggest remaining capacity headroom
      let maxHeadroom = -Infinity;
      let candidateIndices: number[] = [];

      for (let i = 0; i < groupCount; i++) {
        const grp = groups[i];
        if (config.preserveLockedAssignments && grp.isLocked && existingGroups.some((e) => e.id === grp.id)) {
          continue;
        }

        const currentCount = grp.studentIds.length;
        const targetCap = idealCapacities[i];
        const headroom = targetCap - currentCount;

        if (headroom > maxHeadroom) {
          maxHeadroom = headroom;
          candidateIndices = [i];
        } else if (headroom === maxHeadroom) {
          candidateIndices.push(i);
        }
      }

      if (candidateIndices.length > 0) {
        // Pick randomly among tied candidate groups
        const randChoice = Math.floor(prng() * candidateIndices.length);
        bestGroupIdx = candidateIndices[randChoice];
      }
    }

    // Fallback if no group selected
    if (bestGroupIdx === -1) {
      let minCount = Infinity;
      bestGroupIdx = 0;
      for (let i = 0; i < groupCount; i++) {
        if (groups[i].studentIds.length < minCount) {
          minCount = groups[i].studentIds.length;
          bestGroupIdx = i;
        }
      }
    }

    groups[bestGroupIdx].studentIds.push(student.id);
  });

  return groups;
}

/**
 * Calculate distribution metrics & statistics
 */
export function getGroupStats(groups: Group[], totalStudentsCount: number): GroupStats {
  if (groups.length === 0) {
    return {
      totalStudents: totalStudentsCount,
      totalGroups: 0,
      minGroupSize: 0,
      maxGroupSize: 0,
      isPerfectlyBalanced: true,
      sizeDistribution: {},
    };
  }

  const sizes = groups.map((g) => g.studentIds.length);
  const minGroupSize = Math.min(...sizes);
  const maxGroupSize = Math.max(...sizes);
  const totalAssigned = sizes.reduce((a, b) => a + b, 0);

  const sizeDistribution: Record<number, number> = {};
  sizes.forEach((sz) => {
    sizeDistribution[sz] = (sizeDistribution[sz] || 0) + 1;
  });

  // Balanced if size difference between max and min is <= 1
  const isPerfectlyBalanced = maxGroupSize - minGroupSize <= 1;

  return {
    totalStudents: totalAssigned,
    totalGroups: groups.length,
    minGroupSize,
    maxGroupSize,
    isPerfectlyBalanced,
    sizeDistribution,
  };
}
