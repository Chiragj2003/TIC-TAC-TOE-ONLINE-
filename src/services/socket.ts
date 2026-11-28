import { io, Socket } from 'socket.io-client';
import { Player, RoomState, RoomTheme } from '../types/game';

// Determine backend URL
// Priority:
// 1. VITE_BACKEND_URL environment variable
// 2. localStorage custom URL (useful for Vercel deployments)
// 3. Localhost development port 3001
// 4. Same origin (Render / Railway / full-stack)
export function getBackendUrl(): string {
  const envUrl = import.meta.env.VITE_BACKEND_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim();
  }

  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('ttt_backend_url');
    if (customUrl && customUrl.trim()) {
      return customUrl.trim();
    }

    // If running in development on Vite port (5173, etc.) or localhost
    if (
      window.location.port === '5173' ||
      window.location.port === '5174' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ) {
      return `http://${window.location.hostname}:3001`;
    }
    // In production, server serves client on same origin
    return window.location.origin;
  }

  return 'http://localhost:3001';
}

class SocketService {
  private socket: Socket | null = null;
  private statusListeners: Set<(connected: boolean) => void> = new Set();

  public init(): Socket {
    if (this.socket) {
      return this.socket;
    }

    const url = getBackendUrl();
    console.log('[Socket] Initializing connection to:', url);

    this.socket = io(url, {
      transports: ['websocket', 'polling'], // Try high-speed WebSocket first
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 2000,
      timeout: 5000,
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected to server, ID:', this.socket?.id);
      this.notifyStatus(true);
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
      this.notifyStatus(false);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      this.notifyStatus(false);
    });

    return this.socket;
  }

  public getSocket(): Socket {
    return this.init();
  }

  public isConnected(): boolean {
    return Boolean(this.socket && this.socket.connected);
  }

  public reconnect(): void {
    if (this.socket) {
      this.socket.connect();
    } else {
      this.init();
    }
  }

  public getCustomBackendUrl(): string {
    return localStorage.getItem('ttt_backend_url') || '';
  }

  public setCustomBackendUrl(url: string): void {
    const clean = url.trim();
    if (clean) {
      localStorage.setItem('ttt_backend_url', clean);
    } else {
      localStorage.removeItem('ttt_backend_url');
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.init();
  }

  public onStatusChange(callback: (connected: boolean) => void): () => void {
    this.statusListeners.add(callback);
    callback(this.isConnected());
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  private notifyStatus(connected: boolean) {
    this.statusListeners.forEach((cb) => cb(connected));
  }

  // Create Room (with timeout safeguard)
  public createRoom(
    playerName: string,
    playerId: string,
    theme?: RoomTheme
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }> {
    return new Promise((resolve) => {
      const s = this.getSocket();
      if (!s.connected) {
        s.connect();
      }

      let answered = false;
      const timeout = setTimeout(() => {
        if (!answered) {
          answered = true;
          resolve({
            success: false,
            error: 'Server response timed out. Please check if the game server is online.',
          });
        }
      }, 4000);

      s.emit(
        'create_room',
        { playerName, playerId, theme },
        (response: { success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }) => {
          if (!answered) {
            answered = true;
            clearTimeout(timeout);
            resolve(response);
          }
        }
      );
    });
  }

  // Join Room (with timeout safeguard)
  public joinRoom(
    roomCode: string,
    playerName: string,
    playerId: string
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }> {
    return new Promise((resolve) => {
      const s = this.getSocket();
      if (!s.connected) {
        s.connect();
      }

      let answered = false;
      const timeout = setTimeout(() => {
        if (!answered) {
          answered = true;
          resolve({
            success: false,
            error: 'Join request timed out. Please check the room code or server status.',
          });
        }
      }, 4000);

      s.emit(
        'join_room',
        { roomCode, playerName, playerId },
        (response: { success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }) => {
          if (!answered) {
            answered = true;
            clearTimeout(timeout);
            resolve(response);
          }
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
