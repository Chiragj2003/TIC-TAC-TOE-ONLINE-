import { BoardState, Player, WinningLine, AIDifficulty } from '../types/game';

export const WINNING_COMBINATIONS: [number, number, number][] = [
  [0, 1, 2], // Row 1
  [3, 4, 5], // Row 2
  [6, 7, 8], // Row 3
  [0, 3, 6], // Col 1
  [1, 4, 7], // Col 2
  [2, 5, 8], // Col 3
  [0, 4, 8], // Diagonal 1
  [2, 4, 6], // Diagonal 2
];

export interface GameCheckResult {
  winner: Player | null;
  winningLine: WinningLine;
  isDraw: boolean;
}

/**
 * Checks the board for a winner or a draw
 */
export function checkWinner(board: BoardState): GameCheckResult {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return {
        winner: board[a] as Player,
        winningLine: combo,
        isDraw: false,
      };
    }
  }

  const isFull = board.every((cell) => cell !== null);
  return {
    winner: null,
    winningLine: null,
    isDraw: isFull,
  };
}

/**
 * Returns all available indices on the board
 */
export function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  board.forEach((cell, idx) => {
    if (cell === null) moves.push(idx);
  });
  return moves;
}

/**
 * Unbeatable Minimax Algorithm for Hard AI
 * AI is 'O' (maximizing), Player is 'X' (minimizing)
 */
function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  alpha: number = -Infinity,
  beta: number = Infinity
): { score: number; move?: number } {
  const result = checkWinner(board);

  // Terminal states
  if (result.winner === 'O') {
    return { score: 10 - depth }; // Favor faster wins
  }
  if (result.winner === 'X') {
    return { score: depth - 10 }; // Favor slower losses
  }
  if (result.isDraw) {
    return { score: 0 };
  }

  const availableMoves = getAvailableMoves(board);

  if (isMaximizing) {
    let maxScore = -Infinity;
    let bestMove = availableMoves[0];

    for (const move of availableMoves) {
      board[move] = 'O';
      const evalResult = minimax(board, depth + 1, false, alpha, beta);
      board[move] = null; // Backtrack

      if (evalResult.score > maxScore) {
        maxScore = evalResult.score;
        bestMove = move;
      }
      alpha = Math.max(alpha, evalResult.score);
      if (beta <= alpha) break; // Alpha-beta pruning
    }

    return { score: maxScore, move: bestMove };
  } else {
    let minScore = Infinity;
    let bestMove = availableMoves[0];

    for (const move of availableMoves) {
      board[move] = 'X';
      const evalResult = minimax(board, depth + 1, true, alpha, beta);
      board[move] = null; // Backtrack

      if (evalResult.score < minScore) {
        minScore = evalResult.score;
        bestMove = move;
      }
      beta = Math.min(beta, evalResult.score);
      if (beta <= alpha) break; // Alpha-beta pruning
    }

    return { score: minScore, move: bestMove };
  }
}

/**
 * Returns the best move based on AI difficulty setting
 */
export function getAIMove(board: BoardState, difficulty: AIDifficulty): number {
  const availableMoves = getAvailableMoves(board);
  if (availableMoves.length === 0) return -1;

  // 1. EASY: Pure random move
  if (difficulty === 'easy') {
    const randomIndex = Math.floor(Math.random() * availableMoves.length);
    return availableMoves[randomIndex];
  }

  // Helper: check if a specific player can win in one move
  const findWinningMove = (player: Player): number | null => {
    for (const move of availableMoves) {
      board[move] = player;
      const res = checkWinner(board);
      board[move] = null;
      if (res.winner === player) return move;
    }
    return null;
  };

  // 2. MEDIUM: Mix of strategic rules and occasional mistake
  if (difficulty === 'medium') {
    // 1st priority: Take winning move if available
    const winMove = findWinningMove('O');
    if (winMove !== null) return winMove;

    // 2nd priority: Block opponent's winning move (85% of the time)
    const blockMove = findWinningMove('X');
    if (blockMove !== null && Math.random() < 0.85) return blockMove;

    // 3rd: Take center if available (60% chance)
    if (board[4] === null && Math.random() < 0.6) return 4;

    // 4th: 40% chance to play minimax, 60% chance to pick random corner/edge
    if (Math.random() < 0.4) {
      const best = minimax([...board], 0, true);
      if (best.move !== undefined) return best.move;
    }

    // Otherwise random
    const randomIndex = Math.floor(Math.random() * availableMoves.length);
    return availableMoves[randomIndex];
  }

  // 3. HARD: Unbeatable Minimax
  const optimal = minimax([...board], 0, true);
  return optimal.move !== undefined ? optimal.move : availableMoves[0];
}
