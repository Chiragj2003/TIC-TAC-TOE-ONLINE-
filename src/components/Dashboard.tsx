import React from 'react';
import { PlayerStats, RoomTheme } from '../types/game';
import { sound } from '../utils/audio';
import { StatsCard } from './StatsCard';
import { MatchHistory } from './MatchHistory';
import { Bot, Users, HelpCircle, Sparkles, ChevronRight, Palette } from 'lucide-react';

interface DashboardProps {
  playerName: string;
  stats: PlayerStats;
  theme: RoomTheme;
  onPlayAI: () => void;
  onPlayFriend: () => void;
  onHowToPlay: () => void;
  onCustomizeTheme: () => void;
  onResetStats: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  playerName,
  stats,
  theme,
  onPlayAI,
  onPlayFriend,
  onHowToPlay,
  onCustomizeTheme,
  onResetStats,
}) => {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-fade-in px-4 py-4 sm:py-6">
      {/* Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-game-card to-game-cardLight border border-game-border p-6 sm:p-10 shadow-card-elevated">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-game-purple/20 border border-game-purple/40 text-game-purple text-xs font-bold shadow-glow-purple">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Multiplayer Arena Ready</span>
              </div>

              {/* Theme Pill */}
              <button
                onClick={() => {
                  sound.playClick();
                  onCustomizeTheme();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition-all hover:scale-105"
                title="Change Board Colors & Background"
              >
                <Palette className="w-3.5 h-3.5 text-game-teal" />
                <span>Theme: {theme.themeName}</span>
                <span className="w-2.5 h-2.5 rounded-full ml-1" style={{ backgroundColor: theme.colorX }} />
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.colorO }} />
              </button>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
              Hey, <span className="bg-gradient-to-r from-game-purple via-indigo-300 to-game-teal bg-clip-text text-transparent">{playerName}</span>!
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl font-medium">
              Ready to Play? Challenge the unbeatable Minimax AI or create a high-speed multiplayer room with custom colors & picture background.
            </p>
          </div>
        </div>

        {/* Ambient background glow shapes */}
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-game-purple/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-40 -top-10 w-48 h-48 bg-game-teal/15 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* 3 Large Interactive Play Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Option A: Play With AI */}
        <button
          onClick={() => {
            sound.playClick();
            onPlayAI();
          }}
          className="group relative flex flex-col justify-between p-6 rounded-3xl bg-game-card border border-game-border hover:border-game-purple/60 hover:shadow-glow-purple transition-all duration-300 text-left overflow-hidden active:scale-[0.98]"
        >
          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-game-purple/15 border border-game-purple/30 text-game-purple flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-glow-purple">
              <Bot className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-white tracking-wide group-hover:text-game-purple transition-colors">
              PLAY WITH AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
              Test your skills against Easy, Medium, or the unbeatable Minimax algorithm.
            </p>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between text-xs font-bold text-game-purple">
            <span className="uppercase tracking-wider">Start Single Player</span>
            <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
          </div>

          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-game-purple/10 rounded-full blur-xl group-hover:bg-game-purple/20 transition-all pointer-events-none" />
        </button>

        {/* Option B: Play With Friend */}
        <button
          onClick={() => {
            sound.playClick();
            onPlayFriend();
          }}
          className="group relative flex flex-col justify-between p-6 rounded-3xl bg-game-card border border-game-border hover:border-game-teal/60 hover:shadow-glow-teal transition-all duration-300 text-left overflow-hidden active:scale-[0.98]"
        >
          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-game-teal/15 border border-game-teal/30 text-game-teal flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-glow-teal">
              <Users className="w-7 h-7" />
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-white tracking-wide group-hover:text-game-teal transition-colors">
                PLAY WITH FRIEND
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
              Fast room creation, custom board background picture, and real-time live turns.
            </p>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between text-xs font-bold text-game-teal">
            <span className="uppercase tracking-wider">Host or Join Room</span>
            <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
          </div>

          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-game-teal/10 rounded-full blur-xl group-hover:bg-game-teal/20 transition-all pointer-events-none" />
        </button>

        {/* Option C: How to Play */}
        <button
          onClick={() => {
            sound.playClick();
            onHowToPlay();
          }}
          className="group relative flex flex-col justify-between p-6 rounded-3xl bg-game-card border border-game-border hover:border-slate-500 transition-all duration-300 text-left overflow-hidden active:scale-[0.98]"
        >
          <div className="relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700 text-amber-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <HelpCircle className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-white tracking-wide group-hover:text-amber-400 transition-colors">
              HOW TO PLAY
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
              Learn basic rules, winning diagonal strategies, and multiplayer game room etiquette.
            </p>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between text-xs font-bold text-slate-300">
            <span className="uppercase tracking-wider">View Guide</span>
            <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>

      {/* Stats Cards Section */}
      <StatsCard stats={stats} onResetStats={onResetStats} />

      {/* Recent Match History Section */}
      <MatchHistory history={stats.history} />
    </div>
  );
};
