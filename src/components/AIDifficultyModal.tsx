import React from 'react';
import { AIDifficulty } from '../types/game';
import { sound } from '../utils/audio';
import { Zap, Brain, ShieldAlert, X } from 'lucide-react';

interface AIDifficultyModalProps {
  onSelectDifficulty: (difficulty: AIDifficulty) => void;
  onClose: () => void;
}

export const AIDifficultyModal: React.FC<AIDifficultyModalProps> = ({
  onSelectDifficulty,
  onClose,
}) => {
  const options: { id: AIDifficulty; title: string; desc: string; icon: React.ReactNode; color: string; badge: string }[] = [
    {
      id: 'easy',
      title: 'Easy Mode',
      desc: 'AI makes random casual moves. Great for a quick fun warm-up!',
      icon: <Zap className="w-6 h-6 text-emerald-400" />,
      color: 'border-emerald-500/30 hover:border-emerald-400 hover:shadow-glow-teal',
      badge: 'Casual',
    },
    {
      id: 'medium',
      title: 'Medium Mode',
      desc: 'AI blocks your wins and takes opportunities, with realistic human play.',
      icon: <Brain className="w-6 h-6 text-amber-400" />,
      color: 'border-amber-500/30 hover:border-amber-400',
      badge: 'Balanced',
    },
    {
      id: 'hard',
      title: 'Hard (Minimax)',
      desc: 'Unbeatable game theory AI. Can you force a draw against perfection?',
      icon: <ShieldAlert className="w-6 h-6 text-game-purple" />,
      color: 'border-game-purple/50 hover:border-game-purple hover:shadow-glow-purple',
      badge: 'Impossible',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-game-card border border-game-border rounded-3xl p-6 sm:p-8 shadow-card-elevated">
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl hover:bg-slate-800 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-2xl bg-game-purple/10 border border-game-purple/30 text-game-purple mb-3">
            <Brain className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Select AI Difficulty</h2>
          <p className="text-slate-400 text-sm mt-1">Pick your challenge against the computer</p>
        </div>

        <div className="space-y-3">
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                sound.playClick();
                onSelectDifficulty(opt.id);
              }}
              className={`w-full flex items-start gap-4 p-4 rounded-2xl bg-game-darker/60 border ${opt.color} transition-all duration-200 text-left group hover:scale-[1.01] focus:outline-none focus:ring-2 focus:ring-game-purple`}
            >
              <div className="p-3 rounded-xl bg-slate-800/80 shrink-0 mt-0.5">
                {opt.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-base text-white group-hover:text-game-teal transition-colors">
                    {opt.title}
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {opt.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{opt.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
