export interface User {
  id: string;
  name: string;
  department?: string;
}

export interface DrawRound {
  id: string;
  timestamp: number;
  winners: User[];
  batchSize: number;
}

export interface Cycle {
  id: string;
  name: string;
  startDate: number;
  endDate?: number;
  rounds: DrawRound[];
  participantsSnapshot: User[]; // The list of users at the start of the cycle
  isComplete: boolean;
}

export interface AppSettings {
  batchSize: number; // Default draw count
  winnerExclusionRule: 'global' | 'cycle'; // 'global' = once won, never again; 'cycle' = reset every cycle
  themeColor: string; // Hex color code
}

export interface AppState {
  currentUsers: User[]; // The master list
  currentCycle: Cycle | null; // The active game
  history: Cycle[]; // Past completed games
  settings: AppSettings;
}

export const DEFAULT_BATCH_SIZE = 20;
export const TOTAL_TARGET = 100;