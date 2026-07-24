/**
 * Mulberry32 seedable pseudo-random number generator
 */
export function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return hash >>> 0; // Ensure unsigned
}

export function createPRNG(seed: string | number): () => number {
  let a = typeof seed === 'string' ? stringToSeed(seed) : seed;
  if (a === 0) a = 0x6d2b79f5; // default fallback if 0

  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 85), t | 7);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle using provided random number generator function
 */
export function shuffleArray<T>(array: T[], randomFn: () => number = Math.random): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Generate a random readable seed string
 */
export function generateRandomSeed(): string {
  const adjectives = ['Alpha', 'Nova', 'Apex', 'Zenith', 'Echo', 'Orbit', 'Vortex', 'Solar', 'Quantum', 'Pulse'];
  const nouns = ['Grid', 'Matrix', 'Cluster', 'Sector', 'Nexus', 'Wave', 'Core', 'Forge', 'Spark', 'Beacon'];
  const num = Math.floor(1000 + Math.random() * 9000);
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `${adj}-${noun}-${num}`;
}
