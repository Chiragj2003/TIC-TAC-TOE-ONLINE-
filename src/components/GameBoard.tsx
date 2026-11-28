import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { BoardState, Player, WinningLine, GameStatus, GameMode, AIDifficulty, RoomTheme, DEFAULT_ROOM_THEME } from '../types/game';
import { sound } from '../utils/audio';
import { Trophy, RefreshCw, ArrowLeft, Bot, Wifi, WifiOff, AlertCircle, Clock, CheckCircle, Sparkles } from 'lucide-react';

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
  theme?: RoomTheme;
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
  theme = DEFAULT_ROOM_THEME,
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

  // Custom colors
  const colorX = theme?.colorX || '#7C5CFC';
  const colorO = theme?.colorO || '#20D6C7';

  // Sound chime when turn becomes player's turn
  const prevTurnRef = useRef<Player | null>(null);
  useEffect(() => {
    if (status === 'in_progress' && turn === playerSymbol && prevTurnRef.current !== playerSymbol) {
      sound.playNotification();
    }
    prevTurnRef.current = turn;
  }, [turn, playerSymbol, status]);

  // Fire confetti on player win
  useEffect(() => {
    if (status === 'won' && winner === playerSymbol) {
      sound.playWin();
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: [colorX, colorO, '#FFD166', '#06D6A0'],
      });
    } else if (status === 'draw') {
      sound.playDraw();
    }
  }, [status, winner, playerSymbol, colorX, colorO]);

  // Render symbol component with custom colors and glowing filter
  const renderSymbol = (val: Player | null, isWinningCell: boolean) => {
    if (val === 'X') {
      return (
        <span
          className={`text-5xl sm:text-7xl font-black font-gaming select-none animate-scale-in transition-all ${
            isWinningCell ? 'scale-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]' : ''
          }`}
          style={{
            color: colorX,
            filter: `drop-shadow(0 0 10px ${colorX}80)`,
          }}
        >
          ✕
        </span>
      );
    }
    if (val === 'O') {
      return (
        <span
          className={`text-5xl sm:text-7xl font-black font-gaming select-none animate-scale-in transition-all ${
            isWinningCell ? 'scale-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]' : ''
          }`}
          style={{
            color: colorO,
            filter: `drop-shadow(0 0 10px ${colorO}80)`,
          }}
        >
          ◯
        </span>
      );
    }
    return null;
  };

  // Background style helper
  const getBackgroundOverlay = () => {
    if (theme.customBgImage) {
      return (
        <div
          className="absolute inset-0 bg-cover bg-center rounded-3xl pointer-events-none transition-all"
          style={{
            backgroundImage: `url(${theme.customBgImage})`,
            opacity: 1 - (theme.bgDim ? theme.bgDim / 100 : 0.6),
          }}
        />
      );
    }

    if (theme.bgPreset === 'cyber-grid') {
      return (
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none opacity-25"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, ${colorX}30 0%, transparent 65%), linear-gradient(to right, #28345a33 1px, transparent 1px), linear-gradient(to bottom, #28345a33 1px, transparent 1px)`,
            backgroundSize: '100% 100%, 24px 24px, 24px 24px',
          }}
        />
      );
    }

    if (theme.bgPreset === 'nebula') {
      return (
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none opacity-30"
          style={{
            background: `radial-gradient(ellipse at top left, ${colorX}40, transparent 50%), radial-gradient(ellipse at bottom right, ${colorO}40, transparent 50%)`,
          }}
        />
      );
    }

    if (theme.bgPreset === 'synthwave') {
      return (
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none opacity-20"
          style={{
            background: `linear-gradient(180deg, #FF007F30 0%, #151C32 80%)`,
          }}
        />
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

      {/* Players Scoreboard & Top Turn Cards */}
      <div className="w-full grid grid-cols-2 gap-3 mb-4">
        {/* Player X */}
        <div
          className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all ${
            turn === 'X' && status === 'in_progress'
              ? 'bg-slate-800/90 shadow-lg scale-[1.02]'
              : 'bg-game-card border-game-border opacity-75'
          }`}
          style={{
            borderColor: turn === 'X' && status === 'in_progress' ? colorX : undefined,
            boxShadow: turn === 'X' && status === 'in_progress' ? `0 0 15px ${colorX}40` : undefined,
          }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: `${colorX}30`, color: colorX }}
              >
                X
              </div>
              <span className="font-bold text-white text-xs sm:text-sm truncate">
                {playerXName} {playerSymbol === 'X' ? '(You)' : ''}
              </span>
            </div>
          </div>
          {turn === 'X' && status === 'in_progress' && (
            <div
              className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: colorX }}
            >
              <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: colorX }} />
              <span>Current Turn</span>
            </div>
          )}
        </div>

        {/* Player O */}
        <div
          className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all ${
            turn === 'O' && status === 'in_progress'
              ? 'bg-slate-800/90 shadow-lg scale-[1.02]'
              : 'bg-game-card border-game-border opacity-75'
          }`}
          style={{
            borderColor: turn === 'O' && status === 'in_progress' ? colorO : undefined,
            boxShadow: turn === 'O' && status === 'in_progress' ? `0 0 15px ${colorO}40` : undefined,
          }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: `${colorO}30`, color: colorO }}
              >
                O
              </div>
              <span className="font-bold text-white text-xs sm:text-sm truncate">
                {playerOName} {playerSymbol === 'O' ? '(You)' : ''}
              </span>
            </div>
          </div>
          {turn === 'O' && status === 'in_progress' && (
            <div
              className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: colorO }}
            >
              <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: colorO }} />
              <span>{mode === 'ai' && isAiThinking ? 'AI Thinking...' : 'Current Turn'}</span>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* EXPLICIT TURN WAITING BANNER (Answers "wait for turns properly") */}
      {/* ============================================================== */}
      {status === 'in_progress' && (
        <div className="w-full mb-4">
          {isMyTurn ? (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-game-card to-game-card border border-emerald-500/60 shadow-glow-teal animate-pulse">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-black text-sm text-white tracking-wide">IT'S YOUR TURN!</span>
                  <p className="text-[11px] text-emerald-300">Tap any open square to place your {playerSymbol}</p>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
          ) : (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-slate-300">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Clock className="w-4 h-4 animate-spin" />
                </div>
                <div>
                  <span className="font-bold text-sm text-amber-300 tracking-wide">
                    {mode === 'ai' && isAiThinking ? 'AI IS THINKING...' : "WAITING FOR OPPONENT'S TURN"}
                  </span>
                  <p className="text-[11px] text-slate-400">
                    {mode === 'ai' && isAiThinking
                      ? 'Calculating optimal move...'
                      : `Please wait for ${turn === 'X' ? playerXName : playerOName} to play...`}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-800 px-2 py-1 rounded-lg">
                Locked
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3x3 Interactive Game Grid with Custom Background */}
      <div className="relative p-3.5 sm:p-5 rounded-3xl bg-game-card border border-game-border shadow-card-elevated overflow-hidden">
        {/* Custom Picture or Preset Background */}
        {getBackgroundOverlay()}

        <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-3.5 w-[300px] h-[300px] sm:w-[380px] sm:h-[380px]">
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
                  } else if (!isMyTurn && !isGameOver) {
                    sound.playClick();
                  }
                }}
                disabled={isGameOver || cell !== null}
                aria-label={`Cell ${idx + 1}, ${cell ? `filled with ${cell}` : 'empty'}`}
                className={`relative flex items-center justify-center rounded-2xl transition-all duration-200 select-none ${
                  cell !== null
                    ? isWinningCell
                      ? 'bg-slate-800/90 border-2 shadow-2xl scale-[1.03]'
                      : 'bg-game-darker/80 backdrop-blur-sm border border-game-border'
                    : canClick
                    ? 'bg-game-darker/60 hover:bg-game-darker/90 backdrop-blur-sm border border-game-border hover:border-slate-400 cursor-pointer active:scale-95'
                    : 'bg-game-darker/35 backdrop-blur-sm border border-game-border/30 cursor-not-allowed opacity-80'
                }`}
                style={{
                  borderColor: isWinningCell ? (cell === 'X' ? colorX : colorO) : undefined,
                  boxShadow: isWinningCell ? `0 0 20px ${cell === 'X' ? colorX : colorO}80` : undefined,
                }}
              >
                {renderSymbol(cell, isWinningCell)}
                {/* Hover preview if your turn */}
                {canClick && (
                  <span
                    className="opacity-0 hover:opacity-25 text-4xl sm:text-6xl font-black transition-opacity"
                    style={{ color: playerSymbol === 'X' ? colorX : colorO }}
                  >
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
