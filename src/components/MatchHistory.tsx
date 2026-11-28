import React from 'react';
import { MatchRecord } from '../types/game';
import { History, Bot, Users, Trophy, XCircle, MinusCircle } from 'lucide-react';

interface MatchHistoryProps {
  history: MatchRecord[];
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({ history }) => {
  // Format relative time
  const formatTime = (timestamp: number): string => {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / (60 * 1000));
    const hours = Math.floor(diff / (60 * 60 * 1000));
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div className="bg-game-card border border-game-border rounded-3xl p-5 sm:p-6 shadow-card-elevated">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-game-purple" />
          <h3 className="text-lg font-bold text-white tracking-wide">Recent Match History</h3>
        </div>
        <span className="text-xs text-slate-400 font-semibold">
          {history.length} {history.length === 1 ? 'match' : 'matches'}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-game-darker/40 border border-game-border/60">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500 mx-auto mb-3">
            <History className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-300">No matches recorded yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Play against AI or challenge a friend to see your match history here!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          {history.map((record) => {
            let resultBadge = (
              <span className="flex items-center gap-1 text-emerald-400 font-bold text-xs bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                <Trophy className="w-3.5 h-3.5" /> WIN
              </span>
            );

            if (record.result === 'loss') {
              resultBadge = (
                <span className="flex items-center gap-1 text-rose-400 font-bold text-xs bg-rose-950/60 border border-rose-500/30 px-2.5 py-1 rounded-full">
                  <XCircle className="w-3.5 h-3.5" /> LOSS
                </span>
              );
            } else if (record.result === 'draw') {
              resultBadge = (
                <span className="flex items-center gap-1 text-amber-400 font-bold text-xs bg-amber-950/60 border border-amber-500/30 px-2.5 py-1 rounded-full">
                  <MinusCircle className="w-3.5 h-3.5" /> DRAW
                </span>
              );
            }

            return (
              <div
                key={record.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-game-darker/60 border border-game-border hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-slate-800 text-slate-300 shrink-0">
                    {record.mode === 'ai' ? (
                      <Bot className="w-4 h-4 text-game-purple" />
                    ) : (
                      <Users className="w-4 h-4 text-game-teal" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      vs {record.opponentName}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <span>{record.mode === 'ai' ? `AI (${record.difficulty || 'Normal'})` : 'Online Friend'}</span>
                      <span>•</span>
                      <span>Played as {record.playerSymbol}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                  {resultBadge}
                  <span className="text-[10px] text-slate-500">{formatTime(record.timestamp)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
