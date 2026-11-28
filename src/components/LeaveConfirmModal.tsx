import React from 'react';
import { sound } from '../utils/audio';
import { AlertCircle } from 'lucide-react';

interface LeaveConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export const LeaveConfirmModal: React.FC<LeaveConfirmModalProps> = ({ onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-sm bg-game-card border border-amber-500/40 rounded-3xl p-6 shadow-card-elevated text-center">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h4 className="text-xl font-bold text-white mb-2">Leave Game?</h4>
        <p className="text-xs text-slate-300 leading-relaxed mb-6">
          Your match is currently in progress. Leaving now will count as a forfeit or disconnect from the room.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => {
              sound.playClick();
              onCancel();
            }}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
          >
            Stay in Game
          </button>
          <button
            onClick={() => {
              sound.playClick();
              onConfirm();
            }}
            className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all"
          >
            Leave Game
          </button>
        </div>
      </div>
    </div>
  );
};
