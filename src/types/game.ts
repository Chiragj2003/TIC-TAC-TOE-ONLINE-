export type Player = 'X' | 'O';

export type CellValue = Player | null;

export type BoardState = CellValue[]; // 9 cells

export type WinningLine = [number, number, number] | null;

export type GameStatus = 'waiting' | 'in_progress' | 'won' | 'draw';

export type GameMode = 'ai' | 'friend';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface MatchRecord {
  id: string;
  mode: GameMode;
  opponentName: string;
  playerSymbol: Player;
  result: 'win' | 'loss' | 'draw';
  timestamp: number;
  difficulty?: AIDifficulty;
}

export interface PlayerStats {
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  history: MatchRecord[];
}

export interface RoomPlayer {
  id: string;
  name: string;
  symbol: Player;
  connected: boolean;
}

export interface RoomState {
  code: string;
  board: BoardState;
  turn: Player;
  status: GameStatus;
  winner: Player | null;
  winningLine: WinningLine;
  players: {
    X?: RoomPlayer;
    O?: RoomPlayer;
  };
  rematchRequestedBy: string | null; // ID of player requesting rematch
  rematchAcceptedBy: string | null;  // ID of player accepting rematch
  createdAt: number;
  lastActivity: number;
}

export interface UserProfile {
  name: string;
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  avatarSeed: string;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  text: string;
  duration?: number;
}
