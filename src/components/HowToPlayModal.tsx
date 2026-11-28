import React from 'react';
import { sound } from '../utils/audio';
import { HelpCircle, X, Trophy, Users, Bot } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-game-card border border-game-border rounded-3xl p-6 sm:p-8 shadow-card-elevated max-h-[90vh] overflow-y-auto">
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
          <div className="inline-flex p-3 rounded-2xl bg-game-teal/10 border border-game-teal/30 text-game-teal mb-3">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">How to Play</h2>
          <p className="text-slate-400 text-sm mt-1">Rules, strategies, and multiplayer guide</p>
        </div>

        <div className="space-y-4 text-slate-300 text-sm">
          {/* Rule 1 */}
          <div className="p-4 rounded-2xl bg-game-darker/60 border border-game-border">
            <div className="flex items-center gap-2.5 font-bold text-white mb-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Objective</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Be the first player to place <strong className="text-game-purple">3 of your marks</strong> in a horizontal, vertical, or diagonal line on the 3x3 grid. If all 9 cells are filled with no 3-in-a-row, it ends in a Draw.
            </p>
          </div>

          {/* Rule 2 */}
          <div className="p-4 rounded-2xl bg-game-darker/60 border border-game-border">
            <div className="flex items-center gap-2.5 font-bold text-white mb-2">
              <Bot className="w-5 h-5 text-game-purple" />
              <span>Playing with AI</span>
            </div>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
              <li>You play as <strong className="text-game-purple">X</strong> and make the first move.</li>
              <li>The computer plays as <strong className="text-game-teal">O</strong>.</li>
              <li>Select from Easy, Medium, or the mathematically unbeatable Hard (Minimax) mode.</li>
            </ul>
          </div>

          {/* Rule 3 */}
          <div className="p-4 rounded-2xl bg-game-darker/60 border border-game-border">
            <div className="flex items-center gap-2.5 font-bold text-white mb-2">
              <Users className="w-5 h-5 text-game-teal" />
              <span>Playing with Friends Online</span>
            </div>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
              <li>Click <strong>Create Room</strong> to generate a 6-character room code.</li>
              <li>Send the invitation link or code to your friend via WhatsApp, Telegram, or native share.</li>
              <li>Your friend joins from any browser or phone and the match starts in real time!</li>
              <li>After the game ends, either player can request a Rematch.</li>
            </ul>
          </div>
        </div>

        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="mt-6 w-full py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition-all border border-game-border"
        >
          Got it, Let's Play!
        </button>
      </div>
    </div>
  );
};
