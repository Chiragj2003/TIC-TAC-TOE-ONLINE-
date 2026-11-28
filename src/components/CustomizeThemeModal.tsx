import React from 'react';
import { RoomTheme } from '../types/game';
import { ThemeCustomizer } from './ThemeCustomizer';
import { sound } from '../utils/audio';
import { Palette, X } from 'lucide-react';

interface CustomizeThemeModalProps {
  theme: RoomTheme;
  onChangeTheme: (theme: RoomTheme) => void;
  onClose: () => void;
}

export const CustomizeThemeModal: React.FC<CustomizeThemeModalProps> = ({
  theme,
  onChangeTheme,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-game-card border border-game-border rounded-3xl p-6 sm:p-8 shadow-card-elevated my-6">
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
          <div className="inline-flex p-3 rounded-2xl bg-game-purple/10 border border-game-purple/30 text-game-purple mb-2">
            <Palette className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Board Theme & Background</h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Upload any picture or customize your player neon colors
          </p>
        </div>

        <ThemeCustomizer theme={theme} onChangeTheme={onChangeTheme} />

        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="mt-6 w-full py-3.5 rounded-2xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-sm shadow-glow-purple transition-all"
        >
          Save & Apply
        </button>
      </div>
    </div>
  );
};
