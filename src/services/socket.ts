import { io, Socket } from 'socket.io-client';
import { Player, RoomState } from '../types/game';

// Determine backend URL
// In development: Vite proxy routes /socket.io to localhost:3001
// In production: Uses VITE_BACKEND_URL if set, or window.location.origin
function getBackendUrl(): string {
  const envUrl = import.meta.env.VITE_BACKEND_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim();
  }
  // In dev, empty string lets socket.io connect to current host and use Vite proxy
  return '';
}

class SocketService {
  private socket: Socket | null = null;

  public init(): Socket {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    if (!this.socket) {
      const url = getBackendUrl();
      this.socket = io(url, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 15,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
      });

      this.socket.on('connect', () => {
        console.log('[Socket] Connected to server, ID:', this.socket?.id);
      });

      this.socket.on('connect_error', (err) => {
        console.warn('[Socket] Connection error:', err.message);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('[Socket] Disconnected:', reason);
      });
    }

    return this.socket;
  }

  public getSocket(): Socket {
    return this.init();
  }

  public isConnected(): boolean {
    return Boolean(this.socket && this.socket.connected);
  }

  // Create Room
  public createRoom(
    playerName: string,
    playerId: string
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }> {
    return new Promise((resolve) => {
      const s = this.getSocket();
      s.emit(
        'create_room',
        { playerName, playerId },
        (response: { success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }) => {
          resolve(response);
        }
      );
    });
  }

  // Join Room
  public joinRoom(
    roomCode: string,
    playerName: string,
    playerId: string
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }> {
    return new Promise((resolve) => {
      const s = this.getSocket();
      s.emit(
        'join_room',
        { roomCode, playerName, playerId },
        (response: { success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }) => {
          resolve(response);
        }
      );
    });
  }

  // Make Move
  public makeMove(
    roomCode: string,
    playerId: string,
    cellIndex: number
  ): Promise<{ success: boolean; room?: RoomState; error?: string }> {
    return new Promise((resolve) => {
      const s = this.getSocket();
      s.emit(
        'make_move',
        { roomCode, playerId, cellIndex },
        (response: { success: boolean; room?: RoomState; error?: string }) => {
          resolve(response);
        }
      );
    });
  }

  // Rematch Request
  public requestRematch(roomCode: string, playerId: string): void {
    const s = this.getSocket();
    s.emit('request_rematch', { roomCode, playerId });
  }

  // Rematch Response
  public respondRematch(roomCode: string, playerId: string, accepted: boolean): void {
    const s = this.getSocket();
    s.emit('respond_rematch', { roomCode, playerId, accepted });
  }

  // Leave Room
  public leaveRoom(roomCode: string, playerId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('leave_room', { roomCode, playerId });
    }
  }
}

export const socketService = new SocketService();
