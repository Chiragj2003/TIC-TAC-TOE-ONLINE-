import React, { useState } from 'react';
import { Volume2, VolumeX, Moon, Sun, User, Radio, RotateCw } from 'lucide-react';
import { sound } from '../utils/audio';
import { socketService } from '../services/socket';

interface HeaderProps {
  playerName: string;
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  isConnected: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onEditProfile: () => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  playerName,
  theme,
  soundEnabled,
  isConnected,
  onToggleTheme,
  onToggleSound,
  onEditProfile,
  onGoHome,
}) => {
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetryConnection = (e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    setIsRetrying(true);
    socketService.reconnect();
    setTimeout(() => setIsRetrying(false), 1200);
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-game-border/80 px-4 py-3 transition-colors">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {/* Logo / Brand */}
        <button
          onClick={() => {
            sound.playClick();
            onGoHome();
          }}
          className="flex items-center gap-2.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-game-purple rounded-lg px-1.5 py-1"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-game-purple to-game-teal p-0.5 shadow-glow-purple flex items-center justify-center">
            <div className="w-full h-full bg-game-dark rounded-[10px] flex items-center justify-center font-bold text-xs">
              <span className="text-game-purple">X</span>
              <span className="text-slate-400 mx-0.5">/</span>
              <span className="text-game-teal">O</span>
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="text-lg font-black tracking-wide bg-gradient-to-r from-game-purple via-indigo-300 to-game-teal bg-clip-text text-transparent group-hover:opacity-90">
              TIC-TAC-TOE
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold -mt-1">
              Online Multiplayer
            </div>
          </div>
        </button>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Connection Status indicator */}
          <div
            onClick={!isConnected ? handleRetryConnection : undefined}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
              !isConnected ? 'cursor-pointer hover:bg-amber-900/50 active:scale-95' : ''
            } ${
              isConnected
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 border-amber-500/50 text-amber-300'
            }`}
            title={isConnected ? 'Connected to Multiplayer Server' : 'Click to reconnect to server'}
          >
            {isConnected ? (
              <>
                <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400 shrink-0" />
                <span className="hidden sm:inline">Server Online</span>
                <span className="sm:hidden w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              </>
            ) : (
              <>
                <RotateCw className={`w-3.5 h-3.5 text-amber-400 shrink-0 ${isRetrying ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isRetrying ? 'Reconnecting...' : 'Connect Server'}</span>
                <span className="sm:hidden text-[10px]">Retry</span>
              </>
            )}
          </div>

          {/* Player profile button */}
          {playerName && (
            <button
              onClick={() => {
                sound.playClick();
                onEditProfile();
              }}
              className="flex items-center gap-2 bg-slate-800/80 dark:bg-game-card hover:bg-slate-700 dark:hover:bg-game-border border border-slate-700 dark:border-game-border rounded-xl px-3 py-1.5 transition-all text-xs sm:text-sm font-semibold max-w-[130px] sm:max-w-[180px] truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-game-purple"
              title="Change Display Name"
            >
              <div className="w-6 h-6 rounded-full bg-game-purple/20 text-game-purple flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="truncate text-slate-200">{playerName}</span>
            </button>
          )}

          {/* Sound Toggle */}
          <button
            onClick={() => {
              onToggleSound();
            }}
            className="p-2 rounded-xl bg-slate-800/80 dark:bg-game-card hover:bg-slate-700 dark:hover:bg-game-border border border-slate-700 dark:border-game-border text-slate-300 hover:text-white transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-game-purple"
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={soundEnabled ? 'Sound Enabled' : 'Sound Muted'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-game-teal" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={() => {
              sound.playClick();
              onToggleTheme();
            }}
            className="p-2 rounded-xl bg-slate-800/80 dark:bg-game-card hover:bg-slate-700 dark:hover:bg-game-border border border-slate-700 dark:border-game-border text-slate-300 hover:text-white transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-game-purple"
            aria-label="Toggle dark/light mode"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-400" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
