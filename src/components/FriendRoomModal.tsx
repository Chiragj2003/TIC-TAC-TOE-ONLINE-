import React, { useState } from 'react';
import { RoomTheme, DEFAULT_ROOM_THEME } from '../types/game';
import { ThemeCustomizer } from './ThemeCustomizer';
import { sound } from '../utils/audio';
import { socketService, getBackendUrl } from '../services/socket';
import { useToast } from './Toast';
import {
  Users,
  PlusCircle,
  LogIn,
  Copy,
  Share2,
  Check,
  Loader2,
  X,
  MessageCircle,
  Send,
  AlertCircle,
  Palette,
  ChevronDown,
  ChevronUp,
  Server,
  RotateCw,
} from 'lucide-react';

interface FriendRoomModalProps {
  playerName?: string;
  isCreating: boolean;
  isJoining: boolean;
  waitingRoomCode: string | null;
  joinError: string | null;
  onCreateRoom: (theme: RoomTheme) => void;
  onJoinRoom: (roomCode: string) => void;
  onCancelWaiting: () => void;
  onClose: () => void;
}

export const FriendRoomModal: React.FC<FriendRoomModalProps> = ({
  isCreating,
  isJoining,
  waitingRoomCode,
  joinError,
  onCreateRoom,
  onJoinRoom,
  onCancelWaiting,
  onClose,
}) => {
  const { showToast } = useToast();
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [backendInput, setBackendInput] = useState(socketService.getCustomBackendUrl());
  const [roomTheme, setRoomTheme] = useState<RoomTheme>(DEFAULT_ROOM_THEME);

  const handleSaveBackendUrl = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    socketService.setCustomBackendUrl(backendInput);
    showToast('Backend server URL updated and reconnecting...', 'info');
  };

  // Generate shareable URL
  const getInviteUrl = (code: string) => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    return `${origin}/?room=${encodeURIComponent(code)}`;
  };

  const inviteUrl = waitingRoomCode ? getInviteUrl(waitingRoomCode) : '';

  // Copy Room Code
  const handleCopyCode = async () => {
    if (!waitingRoomCode) return;
    try {
      await navigator.clipboard.writeText(waitingRoomCode);
      sound.playClick();
      setCopiedCode(true);
      showToast(`Room code ${waitingRoomCode} copied!`, 'success');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      showToast('Could not copy room code', 'error');
    }
  };

  // Copy Invitation Link
  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      sound.playClick();
      setCopiedLink(true);
      showToast('Invitation link copied to clipboard!', 'success');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast('Could not copy link', 'error');
    }
  };

  // Native Web Share API
  const handleNativeShare = async () => {
    if (!waitingRoomCode || !inviteUrl) return;
    sound.playClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Play Tic-Tac-Toe with me!',
          text: `Hey! Let's play Tic-Tac-Toe online. Join my room: ${waitingRoomCode}`,
          url: inviteUrl,
        });
        showToast('Invitation shared!', 'success');
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  // WhatsApp Share
  const handleShareWhatsApp = () => {
    if (!waitingRoomCode || !inviteUrl) return;
    sound.playClick();
    const message = encodeURIComponent(
      `🎮 Let's play Tic-Tac-Toe!\nJoin my game: ${inviteUrl}\nRoom Code: ${waitingRoomCode}\nLet's see who wins!`
    );
    window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
  };

  // Telegram Share
  const handleShareTelegram = () => {
    if (!waitingRoomCode || !inviteUrl) return;
    sound.playClick();
    const text = encodeURIComponent(
      `🎮 Let's play Tic-Tac-Toe! Join my game: Room Code ${waitingRoomCode}`
    );
    window.open(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${text}`, '_blank');
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = roomCodeInput.trim().toUpperCase();
    if (!clean) {
      showToast('Please enter a room code', 'warning');
      return;
    }
    sound.playClick();
    onJoinRoom(clean);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-game-dark/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-game-card border border-game-border rounded-3xl p-6 sm:p-8 shadow-card-elevated my-6">
        <button
          onClick={() => {
            sound.playClick();
            if (waitingRoomCode) onCancelWaiting();
            onClose();
          }}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl hover:bg-slate-800 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* ============================================== */}
        {/* CASE 1: WAITING SCREEN (Room Created)          */}
        {/* ============================================== */}
        {waitingRoomCode ? (
          <div className="text-center animate-scale-in">
            <div className="inline-flex p-3 rounded-2xl bg-game-purple/10 border border-game-purple/30 text-game-purple mb-3">
              <Users className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight">Your Room is Ready!</h2>
            <p className="text-slate-400 text-sm mt-1">
              Share the room code or link with your friend to start playing.
            </p>

            {/* Room Code Display Box */}
            <div className="my-5 p-5 rounded-2xl bg-game-darker border-2 border-dashed border-game-purple/50 relative overflow-hidden group">
              <div className="text-xs uppercase font-bold tracking-widest text-slate-400 mb-1">
                Room Code
              </div>
              <div className="text-4xl sm:text-5xl font-mono font-black tracking-widest bg-gradient-to-r from-game-purple via-indigo-300 to-game-teal bg-clip-text text-transparent select-all">
                {waitingRoomCode}
              </div>
            </div>

            {/* Active Theme Preview Badge */}
            <div className="flex items-center justify-center gap-2 mb-4 text-xs font-semibold text-slate-400">
              <span>Theme:</span>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: roomTheme.colorX }} />
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: roomTheme.colorO }} />
                <span className="text-white text-[11px] font-bold">{roomTheme.themeName}</span>
                {roomTheme.customBgImage && <span className="text-game-teal text-[10px]">(Custom Pic)</span>}
              </div>
            </div>

            {/* Waiting Animation */}
            <div className="flex items-center justify-center gap-2.5 text-sm font-semibold text-game-teal mb-5 animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin text-game-teal" />
              <span>Waiting for your friend to join...</span>
            </div>

            {/* Share and Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <button
                onClick={handleCopyCode}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs sm:text-sm transition-all active:scale-95"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
                <span>{copiedCode ? 'Copied Code!' : 'Copy Code'}</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs sm:text-sm transition-all active:scale-95"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-slate-400" />}
                <span>{copiedLink ? 'Copied Link!' : 'Copy Link'}</span>
              </button>
            </div>

            {/* Social Share Buttons */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs transition-all active:scale-95"
                title="Share via WhatsApp"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp</span>
              </button>

              <button
                onClick={handleShareTelegram}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold text-xs transition-all active:scale-95"
                title="Share via Telegram"
              >
                <Send className="w-4 h-4 text-sky-400" />
                <span>Telegram</span>
              </button>

              <button
                onClick={handleNativeShare}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-game-purple/20 hover:bg-game-purple/30 border border-game-purple/40 text-indigo-300 font-bold text-xs transition-all active:scale-95"
                title="Device Share Menu"
              >
                <Share2 className="w-4 h-4 text-game-purple" />
                <span>Share...</span>
              </button>
            </div>

            {/* Cancel Button */}
            <button
              onClick={() => {
                sound.playClick();
                onCancelWaiting();
              }}
              className="w-full py-3 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold transition-all"
            >
              Cancel Room
            </button>
          </div>
        ) : (
          /* ============================================== */
          /* CASE 2: MAIN MULTIPLAYER SELECTION SCREEN     */
          /* ============================================== */
          <div>
            <div className="text-center mb-5">
              <div className="inline-flex p-3 rounded-2xl bg-game-teal/10 border border-game-teal/30 text-game-teal mb-2">
                <Users className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">Play with a Friend</h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1">
                Real-time online multiplayer over the internet
              </p>
            </div>

            {/* Room Customization Accordion */}
            <div className="mb-4 rounded-2xl bg-game-darker/60 border border-game-border overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowCustomize(!showCustomize);
                }}
                className="w-full flex items-center justify-between p-3.5 text-left hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Palette className="w-4 h-4 text-game-purple" />
                  <span className="text-xs sm:text-sm font-bold text-slate-200">
                    Customize Colors & Background Picture
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1">
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-900" style={{ backgroundColor: roomTheme.colorX }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-900" style={{ backgroundColor: roomTheme.colorO }} />
                  </div>
                  {showCustomize ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
              </button>

              {showCustomize && (
                <div className="p-4 pt-1 border-t border-game-border/60 animate-fade-in">
                  <ThemeCustomizer theme={roomTheme} onChangeTheme={setRoomTheme} />
                </div>
              )}
            </div>

            {/* Option A: Create Room */}
            <div className="mb-5">
              <button
                onClick={() => {
                  sound.playClick();
                  onCreateRoom(roomTheme);
                }}
                disabled={isCreating}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-game-purple to-indigo-600 hover:from-game-purpleHover hover:to-indigo-500 text-white font-bold text-base shadow-glow-purple transition-all transform active:scale-[0.98] disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/10">
                    <PlusCircle className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <div className="font-extrabold">CREATE A ROOM</div>
                    <div className="text-xs font-normal text-indigo-200">
                      Host game with your selected colors & background
                    </div>
                  </div>
                </div>
                {isCreating ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-lg">
                    Fast Host
                  </span>
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="relative flex py-2 items-center mb-5">
              <div className="flex-grow border-t border-game-border"></div>
              <span className="flex-shrink mx-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                OR JOIN WITH CODE
              </span>
              <div className="flex-grow border-t border-game-border"></div>
            </div>

            {/* Option B: Join Room Form */}
            <form onSubmit={handleJoinSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="joinCode"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5"
                >
                  Enter 6-Character Room Code
                </label>
                <input
                  id="joinCode"
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="e.g. ABC123"
                  className="w-full bg-game-darker border border-game-border focus:border-game-teal focus:ring-game-teal rounded-2xl px-4 py-3 text-white placeholder-slate-600 font-mono text-center tracking-widest text-xl uppercase font-bold outline-none focus:ring-2 transition-all shadow-inner"
                />
              </div>

              {joinError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-medium animate-fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{joinError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isJoining || !roomCodeInput.trim()}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 border border-game-border hover:border-game-teal text-white font-bold text-sm sm:text-base transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isJoining ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-game-teal" />
                    <span>Joining Room...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5 text-game-teal" />
                    <span>Join Game</span>
                  </>
                )}
              </button>
            </form>

            {/* Server Connection Settings (Useful for Vercel & Custom Deployments) */}
            <div className="mt-4 pt-3 border-t border-game-border/60 text-center">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowServerConfig(!showServerConfig);
                }}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-200 transition-colors inline-flex items-center gap-1.5"
              >
                <Server className="w-3.5 h-3.5 text-slate-500" />
                <span>Multiplayer Server: <span className="text-game-teal">{getBackendUrl()}</span></span>
                {showServerConfig ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showServerConfig && (
                <form onSubmit={handleSaveBackendUrl} className="mt-2.5 p-3 rounded-xl bg-game-darker border border-game-border text-left animate-fade-in space-y-2">
                  <div className="text-[11px] text-slate-400">
                    If deployed on Vercel, paste your deployed backend URL (Render/Railway):
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={backendInput}
                      onChange={(e) => setBackendInput(e.target.value)}
                      placeholder="e.g. https://my-backend.onrender.com"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 outline-none focus:border-game-teal"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-game-teal hover:bg-game-tealHover text-game-darker font-bold text-xs shrink-0 flex items-center gap-1"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
