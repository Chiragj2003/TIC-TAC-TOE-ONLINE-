import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { BoardState, Player, WinningLine, GameStatus, GameMode, AIDifficulty } from '../types/game';
import { sound } from '../utils/audio';
import { Trophy, RefreshCw, ArrowLeft, Bot, Wifi, WifiOff, AlertCircle } from 'lucide-react';

interface GameBoardProps {
  mode: GameMode;
  board: BoardState;
  turn: Player;
  status: GameStatus;
  winner: Player | null;
  winningLine: WinningLine;
  playerSymbol: Player;
  playerXName: string;
  playerOName: string;
  isAiThinking?: boolean;
  aiDifficulty?: AIDifficulty;
  friendConnected?: boolean;
  rematchOfferedByOpponent?: boolean;
  onCellClick: (index: number) => void;
  onRestart: () => void;
  onRequestRematch?: () => void;
  onAcceptRematch?: () => void;
  onDeclineRematch?: () => void;
  onExit: () => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  mode,
  board,
  turn,
  status,
  winner,
  winningLine,
  playerSymbol,
  playerXName,
  playerOName,
  isAiThinking = false,
  aiDifficulty,
  friendConnected = true,
  rematchOfferedByOpponent = false,
  onCellClick,
  onRestart,
  onRequestRematch,
  onAcceptRematch,
  onDeclineRematch,
  onExit,
}) => {
  const isMyTurn = status === 'in_progress' && turn === playerSymbol && !isAiThinking;
  const isGameOver = status === 'won' || status === 'draw';
  const playerWon = winner === playerSymbol;
  const playerLost = winner !== null && winner !== playerSymbol;

  // Fire confetti on player win
  useEffect(() => {
    if (status === 'won' && winner === playerSymbol) {
      sound.playWin();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#7C5CFC', '#20D6C7', '#FFD166', '#06D6A0'],
      });
    } else if (status === 'draw') {
      sound.playDraw();
    }
  }, [status, winner, playerSymbol]);

  // Render symbol component with custom SVG
  const renderSymbol = (val: Player | null, isWinningCell: boolean) => {
    if (val === 'X') {
      return (
        <span
          className={`text-5xl sm:text-7xl font-black font-gaming text-game-purple select-none animate-scale-in transition-all ${
            isWinningCell ? 'glow-purple scale-110' : ''
          }`}
        >
          ✕
        </span>
      );
    }
    if (val === 'O') {
      return (
        <span
          className={`text-5xl sm:text-7xl font-black font-gaming text-game-teal select-none animate-scale-in transition-all ${
            isWinningCell ? 'glow-teal scale-110' : ''
          }`}
        >
          ◯
        </span>
      );
    }
    return null;
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center animate-fade-in px-4">
      {/* Top Header: Back button & Mode Badge */}
      <div className="w-full flex items-center justify-between mb-4">
        <button
          onClick={() => {
            sound.playClick();
            onExit();
          }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs sm:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-game-purple"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Game</span>
        </button>

        <div className="flex items-center gap-2">
          {mode === 'ai' ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-game-purple/10 border border-game-purple/30 text-game-purple text-xs font-bold">
              <Bot className="w-3.5 h-3.5" />
              <span>AI Mode ({aiDifficulty?.toUpperCase() || 'NORMAL'})</span>
            </div>
          ) : (
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                friendConnected
                  ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/30 text-rose-300 animate-pulse'
              }`}
            >
              {friendConnected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Friend Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                  <span>Friend Reconnecting...</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Disconnection Banner if Friend disconnected */}
      {mode === 'friend' && !friendConnected && (
        <div className="w-full mb-4 p-3 rounded-2xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs sm:text-sm flex items-center gap-2.5 animate-pulse">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-400" />
          <span>Friend disconnected. Waiting for reconnection...</span>
        </div>
      )}

      {/* Players Scoreboard & Turn Display */}
      <div className="w-full grid grid-cols-2 gap-3 mb-6">
        {/* Player X */}
        <div
          className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all ${
            turn === 'X' && status === 'in_progress'
              ? 'bg-game-purple/15 border-game-purple shadow-glow-purple scale-[1.02]'
              : 'bg-game-card border-game-border opacity-80'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-game-purple/20 text-game-purple flex items-center justify-center font-bold text-xs shrink-0">
                X
              </div>
              <span className="font-bold text-white text-xs sm:text-sm truncate">
                {playerXName} {playerSymbol === 'X' ? '(You)' : ''}
              </span>
            </div>
          </div>
          {turn === 'X' && status === 'in_progress' && (
            <div className="text-[11px] font-bold text-game-purple uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-game-purple animate-ping" />
              <span>Current Turn</span>
            </div>
          )}
        </div>

        {/* Player O */}
        <div
          className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all ${
            turn === 'O' && status === 'in_progress'
              ? 'bg-game-teal/15 border-game-teal shadow-glow-teal scale-[1.02]'
              : 'bg-game-card border-game-border opacity-80'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-game-teal/20 text-game-teal flex items-center justify-center font-bold text-xs shrink-0">
                O
              </div>
              <span className="font-bold text-white text-xs sm:text-sm truncate">
                {playerOName} {playerSymbol === 'O' ? '(You)' : ''}
              </span>
            </div>
          </div>
          {turn === 'O' && status === 'in_progress' && (
            <div className="text-[11px] font-bold text-game-teal uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-game-teal animate-ping" />
              <span>
                {mode === 'ai' && isAiThinking ? 'AI Thinking...' : 'Current Turn'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3x3 Interactive Game Grid */}
      <div className="relative p-3 sm:p-4 rounded-3xl bg-game-card border border-game-border shadow-card-elevated">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 w-[300px] h-[300px] sm:w-[380px] sm:h-[380px]">
          {board.map((cell, idx) => {
            const isWinningCell = winningLine ? winningLine.includes(idx) : false;
            const canClick = isMyTurn && cell === null && !isGameOver;

            return (
              <button
                key={idx}
                onClick={() => {
                  if (canClick) {
                    if (playerSymbol === 'X') sound.playMoveX();
                    else sound.playMoveO();
                    onCellClick(idx);
                  }
                }}
                disabled={!canClick}
                aria-label={`Cell ${idx + 1}, ${cell ? `filled with ${cell}` : 'empty'}`}
                className={`relative flex items-center justify-center rounded-2xl transition-all duration-200 select-none ${
                  cell !== null
                    ? isWinningCell
                      ? cell === 'X'
                        ? 'bg-game-purple/30 border-2 border-game-purple shadow-glow-purple scale-[1.03]'
                        : 'bg-game-teal/30 border-2 border-game-teal shadow-glow-teal scale-[1.03]'
                      : 'bg-game-darker/90 border border-game-border'
                    : canClick
                    ? 'bg-game-darker/60 hover:bg-game-darker border border-game-border hover:border-slate-500 cursor-pointer active:scale-95'
                    : 'bg-game-darker/40 border border-game-border/40 cursor-default'
                }`}
              >
                {renderSymbol(cell, isWinningCell)}
                {/* Hover indicator preview */}
                {canClick && (
                  <span className="opacity-0 hover:opacity-20 text-4xl sm:text-6xl font-black text-slate-400 transition-opacity">
                    {playerSymbol}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Game Result Card / Status Notification */}
      {isGameOver && (
        <div className="w-full mt-6 p-5 rounded-2xl bg-game-card border border-game-border shadow-card-elevated text-center animate-scale-in">
          {status === 'won' ? (
            <div>
              <div className="inline-flex p-3 rounded-2xl bg-amber-500/10 text-amber-400 mb-2">
                <Trophy className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-black text-white">
                {playerWon ? '🎉 Victory! You Won!' : playerLost ? 'Game Over! You Lost' : `${winner} Wins!`}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {playerWon ? 'Outstanding strategy and precision!' : 'Good match! Better luck next round.'}
              </p>
            </div>
          ) : (
            <div>
              <h3 className="text-2xl font-black text-white">🤝 It's a Draw!</h3>
              <p className="text-xs text-slate-400 mt-1">Both sides played with great defense.</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-5 flex items-center justify-center gap-3">
            {mode === 'ai' ? (
              <button
                onClick={() => {
                  sound.playClick();
                  onRestart();
                }}
                className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-sm shadow-glow-purple transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            ) : (
              /* Multiplayer Rematch Request Flow */
              <div className="w-full">
                {rematchOfferedByOpponent ? (
                  <div className="p-4 rounded-xl bg-game-purple/20 border border-game-purple/40 mb-3 animate-pulse">
                    <p className="text-sm font-bold text-white mb-3">
                      {playerSymbol === 'X' ? playerOName : playerXName} wants to play again!
                    </p>
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => {
                          sound.playClick();
                          onAcceptRematch?.();
                        }}
                        className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-glow-teal transition-all"
                      >
                        Accept Rematch
                      </button>
                      <button
                        onClick={() => {
                          sound.playClick();
                          onDeclineRematch?.();
                        }}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-all"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      sound.playClick();
                      onRequestRematch?.();
                    }}
                    className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-sm shadow-glow-purple transition-all mx-auto"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Request Rematch</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
