import { MatchRecord, PlayerStats, UserProfile } from '../types/game';

const STORAGE_KEYS = {
  USER_PROFILE: 'ttt_user_profile',
  STATS: 'ttt_stats',
  SESSION_PLAYER_ID: 'ttt_session_player_id',
  ACTIVE_ROOM: 'ttt_active_room',
};

// Generate a random stable session ID for player reconnection
export function getOrCreatePlayerId(): string {
  let id = localStorage.getItem(STORAGE_KEYS.SESSION_PLAYER_ID);
  if (!id) {
    id = 'p_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    localStorage.setItem(STORAGE_KEYS.SESSION_PLAYER_ID, id);
  }
  return id;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  theme: 'dark',
  soundEnabled: true,
  avatarSeed: 'gamer1',
};

export const DEFAULT_STATS: PlayerStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  totalGames: 0,
  history: [],
};

// Validate name: non-empty, trim, max 20 chars
export function validatePlayerName(name: string): { valid: boolean; error?: string; cleaned: string } {
  const cleaned = name.trim();
  if (!cleaned) {
    return { valid: false, error: 'Name cannot be empty', cleaned: '' };
  }
  if (cleaned.length > 20) {
    return { valid: false, error: 'Name cannot exceed 20 characters', cleaned: cleaned.substring(0, 20) };
  }
  return { valid: true, cleaned };
}

// User Profile
export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PROFILE, ...parsed };
    }
  } catch {}
  return DEFAULT_PROFILE;
}

export function saveUserProfile(profile: Partial<UserProfile>): UserProfile {
  const current = loadUserProfile();
  const updated = { ...current, ...profile };
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(updated));
  } catch {}
  return updated;
}

// Stats
export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATS, ...parsed };
    }
  } catch {}
  return DEFAULT_STATS;
}

export function recordMatchResult(record: Omit<MatchRecord, 'id' | 'timestamp'>): PlayerStats {
  const stats = loadPlayerStats();
  const newRecord: MatchRecord = {
    ...record,
    id: 'm_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
    timestamp: Date.now(),
  };

  stats.totalGames += 1;
  if (record.result === 'win') stats.wins += 1;
  else if (record.result === 'loss') stats.losses += 1;
  else stats.draws += 1;

  // Keep latest 20 matches
  stats.history = [newRecord, ...stats.history].slice(0, 20);

  try {
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  } catch {}

  return stats;
}

export function resetPlayerStats(): PlayerStats {
  const fresh = { ...DEFAULT_STATS, history: [] };
  try {
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(fresh));
  } catch {}
  return fresh;
}

export function calculateWinPercentage(stats: PlayerStats): number {
  if (stats.totalGames === 0) return 0;
  return Math.round((stats.wins / stats.totalGames) * 100);
}
