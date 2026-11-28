import React, { useState } from 'react';
import { PlayerStats } from '../types/game';
import { calculateWinPercentage } from '../utils/storage';
import { sound } from '../utils/audio';
import { Trophy, Flame, Percent, RefreshCw, Trash2, AlertTriangle } from 'lucide-react';

interface StatsCardProps {
  stats: PlayerStats;
  onResetStats: () => void;
}

export const StatsCard: React.FC<StatsCardProps> = ({ stats, onResetStats }) => {
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const winPercent = calculateWinPercentage(stats);

  const statItems = [
    {
      label: 'Total Games',
      value: stats.totalGames,
      icon: <Flame className="w-5 h-5 text-orange-400" />,
      color: 'text-white',
    },
    {
      label: 'Victories',
      value: stats.wins,
      icon: <Trophy className="w-5 h-5 text-emerald-400" />,
      color: 'text-emerald-400',
    },
    {
      label: 'Defeats',
      value: stats.losses,
      icon: <AlertTriangle className="w-5 h-5 text-rose-400" />,
      color: 'text-rose-400',
    },
    {
      label: 'Draws',
      value: stats.draws,
      icon: <RefreshCw className="w-5 h-5 text-amber-400" />,
      color: 'text-amber-400',
    },
    {
      label: 'Win Rate',
      value: `${winPercent}%`,
      icon: <Percent className="w-5 h-5 text-game-teal" />,
      color: 'text-game-teal',
    },
  ];

  return (
    <div className="bg-game-card border border-game-border rounded-3xl p-5 sm:p-6 shadow-card-elevated">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-bold text-white tracking-wide">Player Performance</h3>
          <p className="text-xs text-slate-400">Your career stats across all game modes</p>
        </div>
        {stats.totalGames > 0 && (
          <button
            onClick={() => {
              sound.playClick();
              setShowConfirmReset(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold transition-all"
            title="Reset All Statistics"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Stats</span>
          </button>
        )}
      </div>

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {statItems.map((item, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-2xl bg-game-darker/60 border border-game-border flex flex-col justify-between ${
              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {item.label}
              </span>
              {item.icon}
            </div>
            <div className={`text-2xl font-black tracking-tight ${item.color}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Reset Confirmation Modal */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-sm bg-game-card border border-rose-500/40 rounded-3xl p-6 shadow-glow-danger text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-bold text-white mb-2">Reset Statistics?</h4>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              This will permanently clear your wins, losses, draws, and match history. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  sound.playClick();
                  setShowConfirmReset(false);
                }}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  onResetStats();
                  setShowConfirmReset(false);
                }}
                className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-glow-danger transition-all"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
