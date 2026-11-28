import Peer, { DataConnection } from 'peerjs';
import { Player, RoomState, RoomTheme, DEFAULT_ROOM_THEME } from '../types/game';
import { checkWinner } from '../utils/ai';

const PEER_PREFIX = 'ttt-v2-';

type MessagePayload =
  | { type: 'JOIN'; playerName: string; playerId: string }
  | { type: 'GAME_STARTED'; room: RoomState }
  | { type: 'ROOM_UPDATED'; room: RoomState }
  | { type: 'MOVE'; cellIndex: number; playerId: string }
  | { type: 'REMATCH_REQUEST'; requesterName: string; playerId: string }
  | { type: 'REMATCH_RESPONSE'; accepted: boolean }
  | { type: 'REMATCH_STARTED'; room: RoomState }
  | { type: 'REMATCH_DECLINED' }
  | { type: 'PLAYER_LEFT'; playerName: string };

type EventCallback<T = any> = (data: T) => void;

class PeerService {
  private peer: Peer | null = null;
  private connection: DataConnection | null = null;
  private isHost: boolean = false;
  private currentRoom: RoomState | null = null;
  private myPlayerId: string = '';
  private myPlayerName: string = '';

  // Event Listeners
  private onRoomUpdatedListeners: Set<EventCallback<RoomState>> = new Set();
  private onGameStartedListeners: Set<EventCallback<{ room: RoomState }>> = new Set();
  private onPlayerDisconnectedListeners: Set<EventCallback<{ symbol: Player; name: string }>> = new Set();
  private onPlayerReconnectedListeners: Set<EventCallback<{ symbol: Player; name: string }>> = new Set();
  private onRematchOfferedListeners: Set<EventCallback<{ requesterName: string }>> = new Set();
  private onRematchStartedListeners: Set<EventCallback<{ room: RoomState }>> = new Set();
  private onRematchDeclinedListeners: Set<EventCallback<void>> = new Set();
  private onPlayerLeftListeners: Set<EventCallback<{ playerName: string }>> = new Set();

  // Initialize or return Peer instance
  private initPeer(customId?: string): Promise<Peer> {
    return new Promise((resolve, reject) => {
      if (this.peer && !this.peer.destroyed) {
        if (customId && this.peer.id !== customId) {
          this.peer.destroy();
        } else {
          return resolve(this.peer);
        }
      }

      try {
        const peerInstance = customId
          ? new Peer(customId, {
              debug: 1,
              config: {
                iceServers: [
                  { urls: 'stun:stun.l.google.com:19302' },
                  { urls: 'stun:global.stun.twilio.com:3478' },
                ],
              },
            })
          : new Peer({
              debug: 1,
              config: {
                iceServers: [
                  { urls: 'stun:stun.l.google.com:19302' },
                  { urls: 'stun:global.stun.twilio.com:3478' },
                ],
              },
            });

        let resolved = false;

        peerInstance.on('open', () => {
          this.peer = peerInstance;
          resolved = true;
          resolve(peerInstance);
        });

        peerInstance.on('error', (err) => {
          console.warn('[PeerJS] Peer error:', err.type, err.message);
          if (!resolved) {
            resolved = true;
            reject(err);
          }
        });

        // Timeout fallback after 5 seconds
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            if (peerInstance && !peerInstance.destroyed) {
              this.peer = peerInstance;
              resolve(peerInstance);
            } else {
              reject(new Error('Cloud broker connection timed out'));
            }
          }
        }, 5000);
      } catch (err) {
        reject(err);
      }
    });
  }

  // Generate readable 6-character room code
  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // Create Room as Host (Player X)
  public async createRoom(
    playerName: string,
    playerId: string,
    theme?: RoomTheme
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }> {
    this.isHost = true;
    this.myPlayerId = playerId;
    this.myPlayerName = playerName;

    // Try generating a clean room ID
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = this.generateCode();
      const peerId = PEER_PREFIX + code.toLowerCase();

      try {
        const peer = await this.initPeer(peerId);

        const newRoom: RoomState = {
          code,
          board: Array(9).fill(null),
          turn: 'X',
          status: 'waiting',
          winner: null,
          winningLine: null,
          players: {
            X: {
              id: playerId,
              name: playerName,
              symbol: 'X',
              connected: true,
            },
          },
          theme: theme || DEFAULT_ROOM_THEME,
          rematchRequestedBy: null,
          rematchAcceptedBy: null,
          createdAt: Date.now(),
          lastActivity: Date.now(),
        };

        this.currentRoom = newRoom;

        // Listen for incoming connection from Player O (Friend)
        peer.on('connection', (conn) => {
          this.setupHostConnection(conn);
        });

        return {
          success: true,
          room: newRoom,
          playerSymbol: 'X',
        };
      } catch (err: any) {
        if (err?.type === 'unavailable-id') {
          continue; // Try next code
        }
        return {
          success: false,
          error: 'Could not initialize cloud game room. Please check internet connection.',
        };
      }
    }

    return { success: false, error: 'Could not allocate a unique room code. Please try again.' };
  }

  // Join Room as Guest (Player O)
  public async joinRoom(
    roomCode: string,
    playerName: string,
    playerId: string
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }> {
    this.isHost = false;
    this.myPlayerId = playerId;
    this.myPlayerName = playerName;

    const cleanCode = roomCode.trim().toUpperCase();
    const hostPeerId = PEER_PREFIX + cleanCode.toLowerCase();

    try {
      const peer = await this.initPeer();

      return new Promise((resolve) => {
        let answered = false;

        const timeout = setTimeout(() => {
          if (!answered) {
            answered = true;
            resolve({
              success: false,
              error: `Room ${cleanCode} was not found or the host has left.`,
            });
          }
        }, 6000);

        const conn = peer.connect(hostPeerId, { reliable: true });

        conn.on('open', () => {
          this.connection = conn;
          // Send JOIN message to host
          conn.send({
            type: 'JOIN',
            playerName,
            playerId,
          });

          this.setupClientConnection(conn, (room) => {
            if (!answered) {
              answered = true;
              clearTimeout(timeout);
              this.currentRoom = room;
              resolve({
                success: true,
                room,
                playerSymbol: 'O',
              });
            }
          });
        });

        conn.on('error', (err) => {
          if (!answered) {
            answered = true;
            clearTimeout(timeout);
            resolve({
              success: false,
              error: `Could not connect to room ${cleanCode}: ${err.message}`,
            });
          }
        });
      });
    } catch (err: any) {
      return {
        success: false,
        error: `Failed to join room ${cleanCode}.`,
      };
    }
  }

  // Setup connection handlers on Host side
  private setupHostConnection(conn: DataConnection) {
    this.connection = conn;

    conn.on('data', (data: any) => {
      const msg = data as MessagePayload;
      if (!this.currentRoom) return;

      if (msg.type === 'JOIN') {
        // Player O joined
        this.currentRoom.players.O = {
          id: msg.playerId,
          name: msg.playerName,
          symbol: 'O',
          connected: true,
        };
        this.currentRoom.status = 'in_progress';
        this.currentRoom.lastActivity = Date.now();

        // Broadcast to guest
        conn.send({ type: 'GAME_STARTED', room: this.currentRoom });

        // Trigger local host event
        this.emitGameStarted({ room: this.currentRoom });
        this.emitRoomUpdated(this.currentRoom);
      } else if (msg.type === 'MOVE') {
        // Guest made a move
        this.handleMove(msg.cellIndex, 'O');
      } else if (msg.type === 'REMATCH_REQUEST') {
        this.currentRoom.rematchRequestedBy = msg.playerId;
        this.emitRematchOffered({ requesterName: msg.requesterName });
        this.emitRoomUpdated(this.currentRoom);
      } else if (msg.type === 'REMATCH_RESPONSE') {
        if (msg.accepted) {
          this.resetGameForRematch();
        } else {
          this.emitRematchDeclined();
        }
      }
    });

    conn.on('close', () => {
      if (this.currentRoom && this.currentRoom.players.O) {
        this.currentRoom.players.O.connected = false;
        this.emitPlayerDisconnected({ symbol: 'O', name: this.currentRoom.players.O.name });
        this.emitRoomUpdated(this.currentRoom);
      }
    });
  }

  // Setup connection handlers on Guest/Client side
  private setupClientConnection(conn: DataConnection, onReady: (room: RoomState) => void) {
    conn.on('data', (data: any) => {
      const msg = data as MessagePayload;

      if (msg.type === 'GAME_STARTED') {
        this.currentRoom = msg.room;
        onReady(msg.room);
        this.emitGameStarted({ room: msg.room });
      } else if (msg.type === 'ROOM_UPDATED') {
        this.currentRoom = msg.room;
        this.emitRoomUpdated(msg.room);
      } else if (msg.type === 'REMATCH_REQUEST') {
        this.emitRematchOffered({ requesterName: msg.requesterName });
      } else if (msg.type === 'REMATCH_STARTED') {
        this.currentRoom = msg.room;
        this.emitRematchStarted({ room: msg.room });
        this.emitRoomUpdated(msg.room);
      } else if (msg.type === 'REMATCH_DECLINED') {
        this.emitRematchDeclined();
      } else if (msg.type === 'PLAYER_LEFT') {
        this.emitPlayerLeft({ playerName: msg.playerName });
      }
    });

    conn.on('close', () => {
      if (this.currentRoom && this.currentRoom.players.X) {
        this.currentRoom.players.X.connected = false;
        this.emitPlayerDisconnected({ symbol: 'X', name: this.currentRoom.players.X.name });
        this.emitRoomUpdated(this.currentRoom);
      }
    });
  }

  // Execute move
  public makeMove(cellIndex: number): Promise<{ success: boolean; room?: RoomState; error?: string }> {
    if (!this.currentRoom || this.currentRoom.status !== 'in_progress') {
      return Promise.resolve({ success: false, error: 'Game is not in progress' });
    }

    const mySymbol = this.isHost ? 'X' : 'O';
    if (this.currentRoom.turn !== mySymbol) {
      return Promise.resolve({ success: false, error: 'Not your turn' });
    }

    if (this.currentRoom.board[cellIndex] !== null) {
      return Promise.resolve({ success: false, error: 'Square is already occupied' });
    }

    if (this.isHost) {
      // Host executes directly
      this.handleMove(cellIndex, 'X');
      return Promise.resolve({ success: true, room: this.currentRoom });
    } else {
      // Guest sends to Host
      if (this.connection && this.connection.open) {
        this.connection.send({
          type: 'MOVE',
          cellIndex,
          playerId: this.myPlayerId,
        });
        return Promise.resolve({ success: true });
      }
      return Promise.resolve({ success: false, error: 'Connection lost' });
    }
  }

  // Host processes authoritative move
  private handleMove(cellIndex: number, symbol: Player) {
    if (!this.currentRoom) return;

    this.currentRoom.board[cellIndex] = symbol;
    this.currentRoom.lastActivity = Date.now();

    const check = checkWinner(this.currentRoom.board);
    if (check.winner) {
      this.currentRoom.status = 'won';
      this.currentRoom.winner = check.winner;
      this.currentRoom.winningLine = check.winningLine;
    } else if (check.isDraw) {
      this.currentRoom.status = 'draw';
      this.currentRoom.winner = null;
      this.currentRoom.winningLine = null;
    } else {
      this.currentRoom.turn = symbol === 'X' ? 'O' : 'X';
    }

    // Broadcast to friend
    if (this.connection && this.connection.open) {
      this.connection.send({ type: 'ROOM_UPDATED', room: this.currentRoom });
    }

    this.emitRoomUpdated(this.currentRoom);
  }

  // Rematch request
  public requestRematch(): void {
    if (!this.currentRoom) return;
    this.currentRoom.rematchRequestedBy = this.myPlayerId;

    if (this.connection && this.connection.open) {
      this.connection.send({
        type: 'REMATCH_REQUEST',
        requesterName: this.myPlayerName,
        playerId: this.myPlayerId,
      });
    }
  }

  // Rematch response
  public respondRematch(accepted: boolean): void {
    if (!this.currentRoom) return;

    if (this.isHost) {
      if (accepted) {
        this.resetGameForRematch();
      } else {
        if (this.connection && this.connection.open) {
          this.connection.send({ type: 'REMATCH_DECLINED' });
        }
        this.emitRematchDeclined();
      }
    } else {
      if (this.connection && this.connection.open) {
        this.connection.send({
          type: 'REMATCH_RESPONSE',
          accepted,
        });
      }
    }
  }

  private resetGameForRematch() {
    if (!this.currentRoom) return;
    this.currentRoom.board = Array(9).fill(null);
    this.currentRoom.turn = 'X';
    this.currentRoom.status = 'in_progress';
    this.currentRoom.winner = null;
    this.currentRoom.winningLine = null;
    this.currentRoom.rematchRequestedBy = null;
    this.currentRoom.rematchAcceptedBy = null;
    this.currentRoom.lastActivity = Date.now();

    if (this.connection && this.connection.open) {
      this.connection.send({ type: 'REMATCH_STARTED', room: this.currentRoom });
    }

    this.emitRematchStarted({ room: this.currentRoom });
    this.emitRoomUpdated(this.currentRoom);
  }

  // Leave room
  public leaveRoom(): void {
    if (this.connection && this.connection.open) {
      this.connection.send({ type: 'PLAYER_LEFT', playerName: this.myPlayerName });
      this.connection.close();
    }
    if (this.peer && !this.peer.destroyed) {
      this.peer.destroy();
    }
    this.peer = null;
    this.connection = null;
    this.currentRoom = null;
  }

  // Event dispatchers & subscriptions
  private emitRoomUpdated(room: RoomState) {
    this.onRoomUpdatedListeners.forEach((cb) => cb(room));
  }
  private emitGameStarted(data: { room: RoomState }) {
    this.onGameStartedListeners.forEach((cb) => cb(data));
  }
  private emitPlayerDisconnected(data: { symbol: Player; name: string }) {
    this.onPlayerDisconnectedListeners.forEach((cb) => cb(data));
  }
  private emitRematchOffered(data: { requesterName: string }) {
    this.onRematchOfferedListeners.forEach((cb) => cb(data));
  }
  private emitRematchStarted(data: { room: RoomState }) {
    this.onRematchStartedListeners.forEach((cb) => cb(data));
  }
  private emitRematchDeclined() {
    this.onRematchDeclinedListeners.forEach((cb) => cb());
  }
  private emitPlayerLeft(data: { playerName: string }) {
    this.onPlayerLeftListeners.forEach((cb) => cb(data));
  }

  public onRoomUpdated(cb: EventCallback<RoomState>) {
    this.onRoomUpdatedListeners.add(cb);
    return () => this.onRoomUpdatedListeners.delete(cb);
  }
  public onGameStarted(cb: EventCallback<{ room: RoomState }>) {
    this.onGameStartedListeners.add(cb);
    return () => this.onGameStartedListeners.delete(cb);
  }
  public onPlayerDisconnected(cb: EventCallback<{ symbol: Player; name: string }>) {
    this.onPlayerDisconnectedListeners.add(cb);
    return () => this.onPlayerDisconnectedListeners.delete(cb);
  }
  public onPlayerReconnected(cb: EventCallback<{ symbol: Player; name: string }>) {
    this.onPlayerReconnectedListeners.add(cb);
    return () => this.onPlayerReconnectedListeners.delete(cb);
  }
  public onRematchOffered(cb: EventCallback<{ requesterName: string }>) {
    this.onRematchOfferedListeners.add(cb);
    return () => this.onRematchOfferedListeners.delete(cb);
  }
  public onRematchStarted(cb: EventCallback<{ room: RoomState }>) {
    this.onRematchStartedListeners.add(cb);
    return () => this.onRematchStartedListeners.delete(cb);
  }
  public onRematchDeclined(cb: EventCallback<void>) {
    this.onRematchDeclinedListeners.add(cb);
    return () => this.onRematchDeclinedListeners.delete(cb);
  }
  public onPlayerLeft(cb: EventCallback<{ playerName: string }>) {
    this.onPlayerLeftListeners.add(cb);
    return () => this.onPlayerLeftListeners.delete(cb);
  }
}

export const peerService = new PeerService();
