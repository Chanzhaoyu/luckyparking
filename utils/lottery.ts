import { User, DrawRound, Cycle } from '../types';

export const generateId = () => Math.random().toString(36).substring(2, 9);

export const generateMockUsers = (count: number): User[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `user-${i + 1}`,
    name: `员工 ${String(i + 1).padStart(3, '0')}`,
    department: `部门 ${Math.floor(i / 20) + 1}`
  }));
};

/**
 * Returns users who have NOT won yet based on the exclusion rule.
 * 
 * @param allUsers The master list of currently active users
 * @param cycles All cycles (history + current)
 * @param currentCycleId The ID of the current cycle
 * @param rule 'global' (exclude all past winners) or 'cycle' (exclude only current cycle winners)
 */
export const getRemainingUsers = (
  allUsers: User[], 
  cycles: Cycle[], 
  currentCycleId: string | null,
  rule: 'global' | 'cycle'
): User[] => {
  
  const winnerIds = new Set<string>();

  if (rule === 'global') {
    // Collect winners from ALL cycles
    cycles.forEach(c => {
        c.rounds.forEach(r => {
            r.winners.forEach(w => winnerIds.add(w.id));
        });
    });
  } else {
    // Only collect winners from the CURRENT cycle
    if (currentCycleId) {
        const currentCycle = cycles.find(c => c.id === currentCycleId);
        if (currentCycle) {
            currentCycle.rounds.forEach(r => {
                r.winners.forEach(w => winnerIds.add(w.id));
            });
        }
    }
  }

  return allUsers.filter(u => !winnerIds.has(u.id));
};

export const drawUsers = (pool: User[], count: number): User[] => {
  // Fisher-Yates shuffle copy
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
};