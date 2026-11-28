import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 3001;

// CORS setup for development and production
app.use(cors());
app.use(express.json());

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

// Types
export type PlayerSymbol = 'X' | 'O';
export type CellValue = PlayerSymbol | null;
export type WinningLine = [number, number, number] | null;
export type GameStatus = 'waiting' | 'in_progress' | 'won' | 'draw';

export interface RoomPlayer {
  id: string; // Persistent client player ID
  socketId: string;
  name: string;
  symbol: PlayerSymbol;
  connected: boolean;
}

export interface RoomTheme {
  themeName: string;
  colorX: string;
  colorO: string;
  bgType: 'none' | 'preset' | 'custom';
  bgPreset?: string;
  customBgImage?: string;
  bgDim?: number;
}

export interface RoomState {
  code: string;
  board: CellValue[];
  turn: PlayerSymbol;
  status: GameStatus;
  winner: PlayerSymbol | null;
  winningLine: WinningLine;
  players: {
    X?: RoomPlayer;
    O?: RoomPlayer;
  };
  theme?: RoomTheme;
  rematchRequestedBy: string | null;
  rematchAcceptedBy: string | null;
  createdAt: number;
  lastActivity: number;
}

// In-memory room store
const rooms = new Map<string, RoomState>();

// Winning combinations for authoritative server-side validation
const WINNING_COMBOS: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

function checkWinner(board: CellValue[]): { winner: PlayerSymbol | null; winningLine: WinningLine; isDraw: boolean } {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as PlayerSymbol, winningLine: combo, isDraw: false };
    }
  }
  const isFull = board.every((c) => c !== null);
  return { winner: null, winningLine: null, isDraw: isFull };
}

// Generate unique, readable 6-character room code (avoiding 0, O, 1, I)
function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let attempt = 0; attempt < 50; attempt++) {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (!rooms.has(code)) return code;
  }
  return ('ROOM' + Math.floor(10 + Math.random() * 90)).toUpperCase();
}

// Clean up old rooms (inactive for > 2 hours)
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivity > 2 * 60 * 60 * 1000) {
      rooms.delete(code);
      console.log(`[Cleaner] Expired inactive room: ${code}`);
    }
  }
}, 10 * 60 * 1000);

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    activeRooms: rooms.size,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/room/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({
    code: room.code,
    status: room.status,
    playerCount: (room.players.X ? 1 : 0) + (room.players.O ? 1 : 0),
    hasX: !!room.players.X,
    hasO: !!room.players.O,
  });
});

// Socket.io Events
io.on('connection', (socket: Socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // Create Room
  socket.on('create_room', (payload: { playerName: string; playerId: string; theme?: RoomTheme }, callback) => {
    try {
      const { playerName, playerId, theme } = payload;
      const cleanName = (playerName || 'Player 1').trim().substring(0, 20);
      const code = generateRoomCode();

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
            socketId: socket.id,
            name: cleanName,
            symbol: 'X',
            connected: true,
          },
        },
        theme: theme || {
          themeName: 'Neon Cyber',
          colorX: '#7C5CFC',
          colorO: '#20D6C7',
          bgType: 'preset',
          bgPreset: 'cyber-grid',
          customBgImage: '',
          bgDim: 60,
        },
        rematchRequestedBy: null,
        rematchAcceptedBy: null,
        createdAt: Date.now(),
        lastActivity: Date.now(),
      };

      rooms.set(code, newRoom);
      socket.join(code);

      console.log(`[Room Created] ${code} by ${cleanName} (${playerId})`);

      if (typeof callback === 'function') {
        callback({ success: true, room: newRoom, playerSymbol: 'X' });
      }
    } catch (err) {
      console.error('[create_room error]', err);
      if (typeof callback === 'function') {
        callback({ success: false, error: 'Failed to create room' });
      }
    }
  });

  // Join Room
  socket.on('join_room', (payload: { roomCode: string; playerName: string; playerId: string }, callback) => {
    try {
      const code = (payload.roomCode || '').toUpperCase().trim();
      const { playerName, playerId } = payload;
      const cleanName = (playerName || 'Player 2').trim().substring(0, 20);

      const room = rooms.get(code);

      if (!room) {
        if (typeof callback === 'function') {
          return callback({ success: false, code: 'ROOM_NOT_FOUND', error: 'Room does not exist' });
        }
        return;
      }

      room.lastActivity = Date.now();

      // Case 1: Reconnecting player who already has a seat
      if (room.players.X && room.players.X.id === playerId) {
        room.players.X.socketId = socket.id;
        room.players.X.connected = true;
        room.players.X.name = cleanName || room.players.X.name;
        socket.join(code);

        io.to(code).emit('room_updated', room);
        io.to(code).emit('player_reconnected', { symbol: 'X', name: room.players.X.name });

        if (typeof callback === 'function') {
          return callback({ success: true, room, playerSymbol: 'X' });
        }
        return;
      }

      if (room.players.O && room.players.O.id === playerId) {
        room.players.O.socketId = socket.id;
        room.players.O.connected = true;
        room.players.O.name = cleanName || room.players.O.name;
        socket.join(code);

        io.to(code).emit('room_updated', room);
        io.to(code).emit('player_reconnected', { symbol: 'O', name: room.players.O.name });

        if (typeof callback === 'function') {
          return callback({ success: true, room, playerSymbol: 'O' });
        }
        return;
      }

      // Case 2: Room already has two players
      if (room.players.X && room.players.O) {
        if (typeof callback === 'function') {
          return callback({
            success: false,
            code: 'ROOM_FULL',
            error: 'This room already has two players.',
          });
        }
        return;
      }

      // Case 3: Joining as Player O
      room.players.O = {
        id: playerId,
        socketId: socket.id,
        name: cleanName,
        symbol: 'O',
        connected: true,
      };

      // Game is now ready to start!
      room.status = 'in_progress';
      socket.join(code);

      console.log(`[Player Joined] ${cleanName} joined ${code} as O`);

      // Broadcast to both players that room is updated and game has started
      io.to(code).emit('room_updated', room);
      io.to(code).emit('game_started', { room });

      if (typeof callback === 'function') {
        callback({ success: true, room, playerSymbol: 'O' });
      }
    } catch (err) {
      console.error('[join_room error]', err);
      if (typeof callback === 'function') {
        callback({ success: false, error: 'Failed to join room' });
      }
    }
  });

  // Make Move (Authoritative server validation)
  socket.on('make_move', (payload: { roomCode: string; playerId: string; cellIndex: number }, callback) => {
    try {
      const code = (payload.roomCode || '').toUpperCase().trim();
      const { playerId, cellIndex } = payload;
      const room = rooms.get(code);

      if (!room) {
        if (typeof callback === 'function') callback({ success: false, error: 'Room not found' });
        return;
      }

      if (room.status !== 'in_progress') {
        if (typeof callback === 'function') callback({ success: false, error: 'Game is not active' });
        return;
      }

      // Identify player symbol
      let playerSymbol: PlayerSymbol | null = null;
      if (room.players.X && room.players.X.id === playerId) playerSymbol = 'X';
      else if (room.players.O && room.players.O.id === playerId) playerSymbol = 'O';

      if (!playerSymbol) {
        if (typeof callback === 'function') callback({ success: false, error: 'Player not in room' });
        return;
      }

      // Check turn
      if (room.turn !== playerSymbol) {
        if (typeof callback === 'function') callback({ success: false, error: 'Not your turn' });
        return;
      }

      // Check cell index validity
      if (cellIndex < 0 || cellIndex > 8 || room.board[cellIndex] !== null) {
        if (typeof callback === 'function') callback({ success: false, error: 'Invalid move' });
        return;
      }

      // Execute Move
      room.board[cellIndex] = playerSymbol;
      room.lastActivity = Date.now();

      // Check for win or draw
      const check = checkWinner(room.board);

      if (check.winner) {
        room.status = 'won';
        room.winner = check.winner;
        room.winningLine = check.winningLine;
      } else if (check.isDraw) {
        room.status = 'draw';
        room.winner = null;
        room.winningLine = null;
      } else {
        // Switch turn
        room.turn = room.turn === 'X' ? 'O' : 'X';
      }

      // Broadcast updated game state
      io.to(code).emit('room_updated', room);

      if (typeof callback === 'function') {
        callback({ success: true, room });
      }
    } catch (err) {
      console.error('[make_move error]', err);
      if (typeof callback === 'function') {
        callback({ success: false, error: 'Error processing move' });
      }
    }
  });

  // Rematch Request
  socket.on('request_rematch', (payload: { roomCode: string; playerId: string }) => {
    const code = (payload.roomCode || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return;

    room.rematchRequestedBy = payload.playerId;
    room.lastActivity = Date.now();

    const requester = room.players.X?.id === payload.playerId ? room.players.X : room.players.O;
    const requesterName = requester?.name || 'Your friend';

    // Notify room
    io.to(code).emit('room_updated', room);
    socket.to(code).emit('rematch_offered', {
      requesterId: payload.playerId,
      requesterName,
    });
  });

  // Rematch Response
  socket.on('respond_rematch', (payload: { roomCode: string; playerId: string; accepted: boolean }) => {
    const code = (payload.roomCode || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return;

    if (payload.accepted) {
      // Reset board for a new game
      room.board = Array(9).fill(null);
      room.turn = 'X';
      room.status = 'in_progress';
      room.winner = null;
      room.winningLine = null;
      room.rematchRequestedBy = null;
      room.rematchAcceptedBy = payload.playerId;
      room.lastActivity = Date.now();

      io.to(code).emit('room_updated', room);
      io.to(code).emit('rematch_started', { room });
    } else {
      room.rematchRequestedBy = null;
      room.rematchAcceptedBy = null;
      io.to(code).emit('room_updated', room);
      io.to(code).emit('rematch_declined', { responderId: payload.playerId });
    }
  });

  // Leave room intentionally
  socket.on('leave_room', (payload: { roomCode: string; playerId: string }) => {
    const code = (payload.roomCode || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return;

    socket.leave(code);

    let leavingPlayer: RoomPlayer | undefined;
    if (room.players.X?.id === payload.playerId) {
      leavingPlayer = room.players.X;
      delete room.players.X;
    } else if (room.players.O?.id === payload.playerId) {
      leavingPlayer = room.players.O;
      delete room.players.O;
    }

    if (!room.players.X && !room.players.O) {
      rooms.delete(code);
      console.log(`[Room Deleted] Both players left: ${code}`);
    } else {
      io.to(code).emit('player_left', {
        playerName: leavingPlayer?.name || 'Player',
        room,
      });
      io.to(code).emit('room_updated', room);
    }
  });

  // Handle Disconnection
  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);

    for (const [code, room] of rooms.entries()) {
      let disconnectedSymbol: PlayerSymbol | null = null;
      let playerName = '';

      if (room.players.X && room.players.X.socketId === socket.id) {
        room.players.X.connected = false;
        disconnectedSymbol = 'X';
        playerName = room.players.X.name;
      } else if (room.players.O && room.players.O.socketId === socket.id) {
        room.players.O.connected = false;
        disconnectedSymbol = 'O';
        playerName = room.players.O.name;
      }

      if (disconnectedSymbol) {
        room.lastActivity = Date.now();
        console.log(`[Player Disconnected] ${playerName} in room ${code}`);
        io.to(code).emit('player_disconnected', {
          symbol: disconnectedSymbol,
          name: playerName,
        });
        io.to(code).emit('room_updated', room);
      }
    }
  });
});

// Production: Serve React static files from dist
const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

// For SPA client-side routing, redirect all non-API GET requests to index.html
app.get('*', (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  const indexPath = path.join(distPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      // In development when dist isn't built yet
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
          <head><title>Tic-Tac-Toe Backend</title></head>
          <body style="font-family:sans-serif; background:#0B1020; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; margin:0;">
            <h1 style="color:#7C5CFC;">Tic-Tac-Toe Game Server Running!</h1>
            <p>API & WebSocket Server is active on port ${PORT}.</p>
            <p>For development, open the Vite client at: <a href="http://localhost:5173" style="color:#20D6C7;">http://localhost:5173</a></p>
          </body>
        </html>
      `);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 Tic-Tac-Toe Game Server listening on port ${PORT}`);
  console.log(`📡 WebSocket ready for real-time multiplayer`);
  console.log(`===============================================`);
});
