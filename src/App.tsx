import React, { useState, useEffect, useRef } from 'react';
import {
  BoardState,
  GameMode,
  Player,
  PlayerStats,
  UserProfile,
  AIDifficulty,
  RoomState,
  RoomTheme,
  DEFAULT_ROOM_THEME,
} from './types/game';
import {
  loadUserProfile,
  saveUserProfile,
  loadPlayerStats,
  recordMatchResult,
  resetPlayerStats,
  getOrCreatePlayerId,
} from './utils/storage';
import { checkWinner, getAIMove } from './utils/ai';
import { sound } from './utils/audio';
import { socketService } from './services/socket';
import { peerService } from './services/peer';
import { multiplayer } from './services/multiplayer';
import { useToast } from './components/Toast';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AIDifficultyModal } from './components/AIDifficultyModal';
import { FriendRoomModal } from './components/FriendRoomModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { CustomizeThemeModal } from './components/CustomizeThemeModal';
import { GameBoard } from './components/GameBoard';
import { LeaveConfirmModal } from './components/LeaveConfirmModal';
import { NotFoundScreen } from './components/NotFoundScreen';

type ViewMode = 'dashboard' | 'game' | '404';

export const App: React.FC = () => {
  const { showToast } = useToast();

  // User Profile & Settings
  const [profile, setProfile] = useState<UserProfile>(loadUserProfile());
  const [stats, setStats] = useState<PlayerStats>(loadPlayerStats());
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [isSocketConnected, setIsSocketConnected] = useState<boolean>(false);

  // App Navigation View
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');

  // Modals
  const [showAiModal, setShowAiModal] = useState<boolean>(false);
  const [showFriendModal, setShowFriendModal] = useState<boolean>(false);
  const [showHowToPlayModal, setShowHowToPlayModal] = useState<boolean>(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState<boolean>(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState<boolean>(false);

  // Active Game State
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [turn, setTurn] = useState<Player>('X');
  const [playerSymbol, setPlayerSymbol] = useState<Player>('X');
  const [playerXName, setPlayerXName] = useState<string>('Player X');
  const [playerOName, setPlayerOName] = useState<string>('Player O');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);

  // Multiplayer State
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [roomTheme, setRoomTheme] = useState<RoomTheme>(DEFAULT_ROOM_THEME);
  const [waitingRoomCode, setWaitingRoomCode] = useState<string | null>(null);
  const [isCreatingRoom, setIsCreatingRoom] = useState<boolean>(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState<boolean>(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [friendConnected, setFriendConnected] = useState<boolean>(true);
  const [rematchOfferedByOpponent, setRematchOfferedByOpponent] = useState<boolean>(false);

  const pendingJoinCodeRef = useRef<string | null>(null);
  const playerIdRef = useRef<string>(getOrCreatePlayerId());

  // Apply Theme on mount & change
  useEffect(() => {
    if (profile.theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    sound.setEnabled(profile.soundEnabled);
  }, [profile.theme, profile.soundEnabled]);

  // Check URL parameters for direct room invitation link (e.g. ?room=ABC123 or /room/ABC123)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomFromQuery = urlParams.get('room');
    let roomCode = roomFromQuery;

    if (!roomCode) {
      const match = window.location.pathname.match(/\/room\/([A-Za-z0-9]+)/);
      if (match && match[1]) {
        roomCode = match[1];
      }
    }

    if (roomCode) {
      const cleanCode = roomCode.toUpperCase().trim();
      pendingJoinCodeRef.current = cleanCode;

      // If user has a name, auto-join immediately once socket is ready
      if (profile.name) {
        setShowFriendModal(true);
        // Will join in socket effect or below
      }
    }
  }, [profile.name]);

  // Socket.io Connection & Listeners
  useEffect(() => {
    const socket = socketService.init();

    const unsubStatus = socketService.onStatusChange((connected) => {
      setIsSocketConnected(connected);
    });

    const handleConnect = () => {
      setIsSocketConnected(true);
      console.log('[App] Socket connected');

      // Check if we had a pending invite code to join
      if (pendingJoinCodeRef.current && profile.name) {
        const code = pendingJoinCodeRef.current;
        pendingJoinCodeRef.current = null;
        handleJoinRoom(code);
      }
    };

    const handleDisconnect = () => {
      setIsSocketConnected(false);
    };

    const handleRoomUpdated = (updatedRoom: RoomState) => {
      setRoomState(updatedRoom);
      setBoard(updatedRoom.board);
      setTurn(updatedRoom.turn);
      if (updatedRoom.theme) {
        setRoomTheme(updatedRoom.theme);
      }

      if (updatedRoom.players.X) {
        setPlayerXName(updatedRoom.players.X.name);
      }
      if (updatedRoom.players.O) {
        setPlayerOName(updatedRoom.players.O.name);
      }

      // Check friend connection status
      const mySymbol = playerIdRef.current === updatedRoom.players.X?.id ? 'X' : 'O';
      const friendSymbol = mySymbol === 'X' ? 'O' : 'X';
      const friendPlayer = updatedRoom.players[friendSymbol];
      if (friendPlayer) {
        setFriendConnected(friendPlayer.connected);
      }
    };

    const handleGameStarted = (data: { room: RoomState }) => {
      sound.playNotification();
      showToast('Friend joined! Game is starting!', 'success');
      setWaitingRoomCode(null);
      setShowFriendModal(false);
      setRoomState(data.room);
      setBoard(data.room.board);
      setTurn(data.room.turn);
      if (data.room.theme) {
        setRoomTheme(data.room.theme);
      }
      setGameMode('friend');
      setCurrentView('game');
    };

    const handlePlayerDisconnected = (data: { symbol: Player; name: string }) => {
      setFriendConnected(false);
      showToast(`${data.name} disconnected. Waiting for reconnection...`, 'warning');
    };

    const handlePlayerReconnected = (data: { symbol: Player; name: string }) => {
      setFriendConnected(true);
      sound.playNotification();
      showToast(`${data.name} reconnected!`, 'success');
    };

    const handleRematchOffered = (data: { requesterName: string }) => {
      sound.playNotification();
      setRematchOfferedByOpponent(true);
      showToast(`${data.requesterName} wants to play again!`, 'info');
    };

    const handleRematchStarted = (data: { room: RoomState }) => {
      sound.playNotification();
      showToast('Rematch accepted! Starting new match...', 'success');
      setRematchOfferedByOpponent(false);
      setRoomState(data.room);
      setBoard(data.room.board);
      setTurn('X');
    };

    const handleRematchDeclined = () => {
      showToast('Opponent declined the rematch offer.', 'warning');
    };

    const handlePlayerLeft = (data: { playerName: string }) => {
      showToast(`${data.playerName} left the room.`, 'warning');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('room_updated', handleRoomUpdated);
    socket.on('game_started', handleGameStarted);
    socket.on('player_disconnected', handlePlayerDisconnected);
    socket.on('player_reconnected', handlePlayerReconnected);
    socket.on('rematch_offered', handleRematchOffered);
    socket.on('rematch_started', handleRematchStarted);
    socket.on('rematch_declined', handleRematchDeclined);
    socket.on('player_left', handlePlayerLeft);

    // Also register WebRTC Cloud Peer listeners (for serverless Vercel multiplayer)
    const unsubPeerRoom = peerService.onRoomUpdated(handleRoomUpdated);
    const unsubPeerStart = peerService.onGameStarted(handleGameStarted);
    const unsubPeerDisc = peerService.onPlayerDisconnected(handlePlayerDisconnected);
    const unsubPeerRecon = peerService.onPlayerReconnected(handlePlayerReconnected);
    const unsubPeerRemOffer = peerService.onRematchOffered(handleRematchOffered);
    const unsubPeerRemStart = peerService.onRematchStarted(handleRematchStarted);
    const unsubPeerRemDec = peerService.onRematchDeclined(handleRematchDeclined);
    const unsubPeerLeft = peerService.onPlayerLeft(handlePlayerLeft);

    if (socket.connected) {
      setIsSocketConnected(true);
    }

    return () => {
      unsubStatus();
      unsubPeerRoom();
      unsubPeerStart();
      unsubPeerDisc();
      unsubPeerRecon();
      unsubPeerRemOffer();
      unsubPeerRemStart();
      unsubPeerRemDec();
      unsubPeerLeft();
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_updated', handleRoomUpdated);
      socket.off('game_started', handleGameStarted);
      socket.off('player_disconnected', handlePlayerDisconnected);
      socket.off('player_reconnected', handlePlayerReconnected);
      socket.off('rematch_offered', handleRematchOffered);
      socket.off('rematch_started', handleRematchStarted);
      socket.off('rematch_declined', handleRematchDeclined);
      socket.off('player_left', handlePlayerLeft);
    };
  }, [profile.name, showToast]);

  // Record game outcome in stats when multiplayer game ends
  const recordedMatchIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (gameMode === 'friend' && roomState) {
      const isOver = roomState.status === 'won' || roomState.status === 'draw';
      if (isOver && recordedMatchIdRef.current !== roomState.code + '_' + roomState.lastActivity) {
        recordedMatchIdRef.current = roomState.code + '_' + roomState.lastActivity;

        const isWin = roomState.winner === playerSymbol;
        const isLoss = roomState.winner !== null && roomState.winner !== playerSymbol;
        const result = isWin ? 'win' : isLoss ? 'loss' : 'draw';
        const opponentName = playerSymbol === 'X' ? playerOName : playerXName;

        const updated = recordMatchResult({
          mode: 'friend',
          opponentName,
          playerSymbol,
          result,
        });
        setStats(updated);
      }
    }
  }, [gameMode, roomState, playerSymbol, playerOName, playerXName]);

  // Save Player Name
  const handleSaveName = (name: string) => {
    const updated = saveUserProfile({ name });
    setProfile(updated);
    setIsEditingProfile(false);
    showToast(`Welcome, ${name}!`, 'success');

    // If there was a pending room invite, trigger join
    if (pendingJoinCodeRef.current) {
      const code = pendingJoinCodeRef.current;
      pendingJoinCodeRef.current = null;
      handleJoinRoom(code);
    }
  };

  // Toggle Theme
  const handleToggleTheme = () => {
    const newTheme = profile.theme === 'dark' ? 'light' : 'dark';
    const updated = saveUserProfile({ theme: newTheme });
    setProfile(updated);
  };

  // Toggle Sound
  const handleToggleSound = () => {
    const newSound = !profile.soundEnabled;
    sound.setEnabled(newSound);
    if (newSound) sound.playClick();
    const updated = saveUserProfile({ soundEnabled: newSound });
    setProfile(updated);
    showToast(newSound ? 'Sound effects enabled' : 'Sound effects muted', 'info');
  };

  // Reset Stats
  const handleResetStats = () => {
    const fresh = resetPlayerStats();
    setStats(fresh);
    showToast('Career stats have been reset.', 'info');
  };

  // ==========================================
  // PLAY WITH AI FLOW
  // ==========================================
  const startAiGame = (difficulty: AIDifficulty) => {
    setAiDifficulty(difficulty);
    setShowAiModal(false);
    setGameMode('ai');
    setBoard(Array(9).fill(null));
    setTurn('X');
    setPlayerSymbol('X');
    setPlayerXName(profile.name || 'You');
    setPlayerOName(`AI (${difficulty.toUpperCase()})`);
    setIsAiThinking(false);
    setCurrentView('game');
  };

  // AI Turn Trigger
  useEffect(() => {
    if (gameMode === 'ai' && turn === 'O' && currentView === 'game') {
      const currentCheck = checkWinner(board);
      if (currentCheck.winner || currentCheck.isDraw) return;

      setIsAiThinking(true);
      const timer = setTimeout(() => {
        const aiMove = getAIMove(board, aiDifficulty);
        if (aiMove >= 0) {
          const newBoard = [...board];
          newBoard[aiMove] = 'O';
          sound.playMoveO();
          setBoard(newBoard);

          const afterCheck = checkWinner(newBoard);
          if (afterCheck.winner || afterCheck.isDraw) {
            // Record match result
            const result = afterCheck.winner === 'X' ? 'win' : afterCheck.winner === 'O' ? 'loss' : 'draw';
            const updated = recordMatchResult({
              mode: 'ai',
              opponentName: `AI (${aiDifficulty.toUpperCase()})`,
              playerSymbol: 'X',
              result,
              difficulty: aiDifficulty,
            });
            setStats(updated);
          } else {
            setTurn('X');
          }
        }
        setIsAiThinking(false);
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [gameMode, turn, board, aiDifficulty, currentView]);

  // Handle Board Cell Click
  const handleCellClick = async (index: number) => {
    if (gameMode === 'ai') {
      if (turn !== 'X' || board[index] !== null || isAiThinking) return;

      const newBoard = [...board];
      newBoard[index] = 'X';
      setBoard(newBoard);

      const check = checkWinner(newBoard);
      if (check.winner || check.isDraw) {
        const result = check.winner === 'X' ? 'win' : 'draw';
        const updated = recordMatchResult({
          mode: 'ai',
          opponentName: `AI (${aiDifficulty.toUpperCase()})`,
          playerSymbol: 'X',
          result,
          difficulty: aiDifficulty,
        });
        setStats(updated);
      } else {
        setTurn('O');
      }
    } else if (gameMode === 'friend' && roomState) {
      if (roomState.status !== 'in_progress') return;
      if (turn !== playerSymbol) return;
      if (board[index] !== null) return;

      // Optimistic visual update & instant turn locking
      const newBoard = [...board];
      newBoard[index] = playerSymbol;
      setBoard(newBoard);
      setTurn(playerSymbol === 'X' ? 'O' : 'X');

      const res = await multiplayer.makeMove(roomState.code, playerIdRef.current, index);
      if (!res.success) {
        showToast(res.error || 'Failed to make move', 'error');
        // Revert to authoritative board & turn
        setBoard(roomState.board);
        setTurn(roomState.turn);
      }
    }
  };

  // Restart AI Game
  const handleRestartAiGame = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setIsAiThinking(false);
  };

  // ==========================================
  // PLAY WITH FRIEND FLOW
  // ==========================================
  const handleCreateRoom = async (themeToUse: RoomTheme) => {
    setIsCreatingRoom(true);
    setJoinError(null);
    setRoomTheme(themeToUse);

    const res = await multiplayer.createRoom(profile.name, playerIdRef.current, themeToUse);
    setIsCreatingRoom(false);

    if (res.success && res.room) {
      setWaitingRoomCode(res.room.code);
      setRoomState(res.room);
      setPlayerSymbol('X');
      setPlayerXName(profile.name);
      setPlayerOName('Waiting for friend...');
      showToast(`Room ${res.room.code} created!`, 'success');
    } else {
      showToast(res.error || 'Failed to create room', 'error');
    }
  };

  const handleJoinRoom = async (code: string) => {
    setIsJoiningRoom(true);
    setJoinError(null);

    const res = await multiplayer.joinRoom(code, profile.name, playerIdRef.current);
    setIsJoiningRoom(false);

    if (res.success && res.room) {
      setShowFriendModal(false);
      setRoomState(res.room);
      setBoard(res.room.board);
      setTurn(res.room.turn);
      setPlayerSymbol(res.playerSymbol || 'O');
      setGameMode('friend');
      setCurrentView('game');

      if (res.room.players.X) setPlayerXName(res.room.players.X.name);
      if (res.room.players.O) setPlayerOName(res.room.players.O.name);

      sound.playNotification();
      showToast(`Joined room ${code}!`, 'success');
    } else {
      setJoinError(res.error || 'Could not join room');
      showToast(res.error || 'Failed to join room', 'error');
    }
  };

  const handleCancelWaiting = () => {
    if (waitingRoomCode) {
      multiplayer.leaveRoom(waitingRoomCode, playerIdRef.current);
      setWaitingRoomCode(null);
      setRoomState(null);
    }
  };

  // Multiplayer Rematch
  const handleRequestRematch = () => {
    if (!roomState) return;
    multiplayer.requestRematch(roomState.code, playerIdRef.current);
    showToast('Rematch request sent to friend!', 'info');
  };

  const handleAcceptRematch = () => {
    if (!roomState) return;
    multiplayer.respondRematch(roomState.code, playerIdRef.current, true);
    setRematchOfferedByOpponent(false);
  };

  const handleDeclineRematch = () => {
    if (!roomState) return;
    multiplayer.respondRematch(roomState.code, playerIdRef.current, false);
    setRematchOfferedByOpponent(false);
    showToast('Declined rematch.', 'info');
  };

  // Exit Game
  const handleExitGameRequest = () => {
    const isGameActive =
      gameMode === 'ai'
        ? checkWinner(board).winner === null && !checkWinner(board).isDraw && board.some((c) => c !== null)
        : roomState?.status === 'in_progress';

    if (isGameActive) {
      setShowLeaveConfirm(true);
    } else {
      executeExitGame();
    }
  };

  const executeExitGame = () => {
    setShowLeaveConfirm(false);
    if (gameMode === 'friend' && roomState) {
      multiplayer.leaveRoom(roomState.code, playerIdRef.current);
      setRoomState(null);
    }
    setBoard(Array(9).fill(null));
    setIsAiThinking(false);
    setRematchOfferedByOpponent(false);
    setCurrentView('dashboard');

    // Clean up room query param from URL if present
    if (window.location.search.includes('room=')) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  // Compute status for GameBoard
  let currentStatus: RoomState['status'] = 'in_progress';
  let currentWinner: Player | null = null;
  let currentWinningLine: RoomState['winningLine'] = null;

  if (gameMode === 'ai') {
    const check = checkWinner(board);
    if (check.winner) {
      currentStatus = 'won';
      currentWinner = check.winner;
      currentWinningLine = check.winningLine;
    } else if (check.isDraw) {
      currentStatus = 'draw';
    } else {
      currentStatus = 'in_progress';
    }
  } else if (roomState) {
    currentStatus = roomState.status;
    currentWinner = roomState.winner;
    currentWinningLine = roomState.winningLine;
  }

  return (
    <div className="min-h-screen flex flex-col bg-game-dark text-slate-100">
      {/* Top Navbar */}
      <Header
        playerName={profile.name}
        theme={profile.theme}
        soundEnabled={profile.soundEnabled}
        isConnected={isSocketConnected}
        onToggleTheme={handleToggleTheme}
        onToggleSound={handleToggleSound}
        onEditProfile={() => setIsEditingProfile(true)}
        onGoHome={handleExitGameRequest}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center py-6">
        {currentView === 'dashboard' && (
          <Dashboard
            playerName={profile.name || 'Champion'}
            stats={stats}
            theme={roomTheme}
            onPlayAI={() => setShowAiModal(true)}
            onPlayFriend={() => setShowFriendModal(true)}
            onHowToPlay={() => setShowHowToPlayModal(true)}
            onCustomizeTheme={() => setShowCustomizeModal(true)}
            onResetStats={handleResetStats}
          />
        )}

        {currentView === 'game' && (
          <GameBoard
            mode={gameMode}
            board={board}
            turn={turn}
            status={currentStatus}
            winner={currentWinner}
            winningLine={currentWinningLine}
            playerSymbol={playerSymbol}
            playerXName={playerXName}
            playerOName={playerOName}
            theme={roomTheme}
            isAiThinking={isAiThinking}
            aiDifficulty={aiDifficulty}
            friendConnected={friendConnected}
            rematchOfferedByOpponent={rematchOfferedByOpponent}
            onCellClick={handleCellClick}
            onRestart={handleRestartAiGame}
            onRequestRematch={handleRequestRematch}
            onAcceptRematch={handleAcceptRematch}
            onDeclineRematch={handleDeclineRematch}
            onExit={handleExitGameRequest}
          />
        )}

        {currentView === '404' && (
          <NotFoundScreen onGoHome={() => setCurrentView('dashboard')} />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-game-border/60 py-4 text-center text-xs text-slate-500">
        <p>
          Tic-Tac-Toe Online Multiplayer • Built with React, TypeScript & WebSockets •{' '}
          <a
            href="https://github.com/Chiragj2003/TIC-TAC-TOE-ONLINE-"
            target="_blank"
            rel="noopener noreferrer"
            className="text-game-purple hover:underline"
          >
            GitHub
          </a>
        </p>
      </footer>

      {/* Welcome Screen Modal (First time visit or Edit Name) */}
      {(!profile.name || isEditingProfile) && (
        <WelcomeScreen
          initialName={profile.name}
          isEditing={isEditingProfile}
          onSaveName={handleSaveName}
          onClose={() => setIsEditingProfile(false)}
        />
      )}

      {/* AI Difficulty Selector Modal */}
      {showAiModal && (
        <AIDifficultyModal
          onSelectDifficulty={startAiGame}
          onClose={() => setShowAiModal(false)}
        />
      )}

      {/* Friend Multiplayer Room Modal */}
      {showFriendModal && (
        <FriendRoomModal
          playerName={profile.name}
          isCreating={isCreatingRoom}
          isJoining={isJoiningRoom}
          waitingRoomCode={waitingRoomCode}
          joinError={joinError}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onCancelWaiting={handleCancelWaiting}
          onClose={() => {
            setShowFriendModal(false);
            setJoinError(null);
          }}
        />
      )}

      {/* How to Play Modal */}
      {showHowToPlayModal && (
        <HowToPlayModal onClose={() => setShowHowToPlayModal(false)} />
      )}

      {/* Customize Theme & Background Picture Modal */}
      {showCustomizeModal && (
        <CustomizeThemeModal
          theme={roomTheme}
          onChangeTheme={setRoomTheme}
          onClose={() => setShowCustomizeModal(false)}
        />
      )}

      {/* Leave Game Confirmation Modal */}
      {showLeaveConfirm && (
        <LeaveConfirmModal
          onConfirm={executeExitGame}
          onCancel={() => setShowLeaveConfirm(false)}
        />
      )}
    </div>
  );
};
