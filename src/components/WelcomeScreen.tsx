import React, { useState } from 'react';
import { validatePlayerName } from '../utils/storage';
import { sound } from '../utils/audio';
import { Sparkles, Gamepad2, ArrowRight, UserCheck, X } from 'lucide-react';

interface WelcomeScreenProps {
  initialName?: string;
  isEditing?: boolean;
  onSaveName: (name: string) => void;
  onClose?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialName = '',
  isEditing = false,
  onSaveName,
  onClose,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validatePlayerName(name);
    if (!result.valid) {
      setError(result.error || 'Please enter a valid name');
      return;
    }
    setError(null);
    sound.playClick();
    onSaveName(result.cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-game-card border border-game-border rounded-3xl p-6 sm:p-8 shadow-card-elevated glow-box-purple">
        {/* Close button if editing */}
        {isEditing && onClose && (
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
        )}

        {/* Logo / Badge */}
        <div className="flex justify-center mb-5">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-game-purple to-game-teal p-0.5 shadow-glow-purple flex items-center justify-center">
              <div className="w-full h-full bg-game-darker rounded-[14px] flex items-center justify-center text-game-purple">
                <Gamepad2 className="w-8 h-8" />
              </div>
            </div>
            <div className="absolute -top-1 -right-1 bg-game-teal text-game-darker p-1 rounded-full shadow-glow-teal">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Headings */}
        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
            {isEditing ? 'Update Display Name' : 'Welcome to Tic-Tac-Toe!'}
          </h2>
          <p className="text-slate-400 text-sm sm:text-base">
            {isEditing
              ? 'Choose a new nickname for your multiplayer matches'
              : 'What should we call you?'}
          </p>
        </div>

        {/* Name Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playerName" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Player Nickname
            </label>
            <div className="relative">
              <input
                id="playerName"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={20}
                placeholder="e.g. MasterGamer, Chirag"
                autoFocus
                className={`w-full bg-game-darker border ${
                  error ? 'border-rose-500 focus:ring-rose-500' : 'border-game-border focus:border-game-purple focus:ring-game-purple'
                } rounded-2xl px-4 py-3.5 text-white placeholder-slate-500 font-medium text-base outline-none focus:ring-2 transition-all shadow-inner`}
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                {name.length}/20
              </div>
            </div>
            {error && (
              <p className="mt-2 text-xs text-rose-400 font-medium animate-fade-in flex items-center gap-1.5">
                <span>⚠️</span> {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-base shadow-glow-purple transition-all transform active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-game-purple focus:ring-offset-2 focus:ring-offset-game-dark"
          >
            {isEditing ? (
              <>
                <UserCheck className="w-5 h-5" />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <span>Start Playing</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-5">
          {isEditing ? 'Saved to local browser storage' : 'No account or passwords needed. Ready in seconds!'}
        </p>
      </div>
    </div>
  );
};
