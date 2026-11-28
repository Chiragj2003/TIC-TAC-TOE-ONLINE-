import { socketService } from './socket';
import { peerService } from './peer';
import { Player, RoomState, RoomTheme } from '../types/game';

export type MultiplayerTransport = 'socket' | 'peer';

class MultiplayerManager {
  private activeTransport: MultiplayerTransport = 'socket';

  public isSocketAvailable(): boolean {
    return socketService.isConnected();
  }

  public getActiveTransport(): MultiplayerTransport {
    return this.activeTransport;
  }

  // Create Room
  public async createRoom(
    playerName: string,
    playerId: string,
    theme?: RoomTheme
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; error?: string }> {
    // If Socket.io is connected, try Socket first with quick 1.5s timeout
    if (socketService.isConnected()) {
      try {
        const res = await socketService.createRoom(playerName, playerId, theme);
        if (res.success) {
          this.activeTransport = 'socket';
          return res;
        }
      } catch (err) {
        console.warn('[Multiplayer] Socket create failed, falling back to WebRTC Cloud Peer...');
      }
    }

    // Seamless fallback to Cloud WebRTC (Works 100% on Vercel with zero server)
    console.log('[Multiplayer] Using Cloud WebRTC Peer-to-Peer engine...');
    this.activeTransport = 'peer';
    return peerService.createRoom(playerName, playerId, theme);
  }

  // Join Room
  public async joinRoom(
    roomCode: string,
    playerName: string,
    playerId: string
  ): Promise<{ success: boolean; room?: RoomState; playerSymbol?: Player; code?: string; error?: string }> {
    const cleanCode = roomCode.trim().toUpperCase();

    // 1. Try Socket.io if connected
    if (socketService.isConnected()) {
      try {
        const res = await socketService.joinRoom(cleanCode, playerName, playerId);
        if (res.success) {
          this.activeTransport = 'socket';
          return res;
        }
      } catch (err) {
        console.warn('[Multiplayer] Socket join failed, falling back to WebRTC...');
      }
    }

    // 2. Try WebRTC Cloud Peer
    this.activeTransport = 'peer';
    return peerService.joinRoom(cleanCode, playerName, playerId);
  }

  // Make Move
  public async makeMove(
    roomCode: string,
    playerId: string,
    cellIndex: number
  ): Promise<{ success: boolean; room?: RoomState; error?: string }> {
    if (this.activeTransport === 'socket' && socketService.isConnected()) {
      return socketService.makeMove(roomCode, playerId, cellIndex);
    }
    return peerService.makeMove(cellIndex);
  }

  // Rematch Request
  public requestRematch(roomCode: string, playerId: string): void {
    if (this.activeTransport === 'socket' && socketService.isConnected()) {
      socketService.requestRematch(roomCode, playerId);
    } else {
      peerService.requestRematch();
    }
  }

  // Rematch Response
  public respondRematch(roomCode: string, playerId: string, accepted: boolean): void {
    if (this.activeTransport === 'socket' && socketService.isConnected()) {
      socketService.respondRematch(roomCode, playerId, accepted);
    } else {
      peerService.respondRematch(accepted);
    }
  }

  // Leave Room
  public leaveRoom(roomCode: string, playerId: string): void {
    if (this.activeTransport === 'socket') {
      socketService.leaveRoom(roomCode, playerId);
    } else {
      peerService.leaveRoom();
    }
  }
}

export const multiplayer = new MultiplayerManager();
