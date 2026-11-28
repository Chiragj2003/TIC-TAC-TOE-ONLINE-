import React from 'react';
import { sound } from '../utils/audio';
import { Home } from 'lucide-react';

interface NotFoundScreenProps {
  onGoHome: () => void;
}

export const NotFoundScreen: React.FC<NotFoundScreenProps> = ({ onGoHome }) => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 animate-fade-in">
      <div className="relative mb-6">
        <span className="text-8xl sm:text-9xl font-black font-gaming tracking-widest bg-gradient-to-r from-game-purple via-indigo-400 to-game-teal bg-clip-text text-transparent">
          404
        </span>
      </div>

      <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">Page Not Found</h2>
      <p className="text-slate-400 text-sm max-w-md mb-8">
        The game room or link you're looking for doesn't exist, has expired, or has moved to another dimension.
      </p>

      <button
        onClick={() => {
          sound.playClick();
          onGoHome();
        }}
        className="flex items-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-sm shadow-glow-purple transition-all"
      >
        <Home className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </button>
    </div>
  );
};
