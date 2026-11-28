import { io, Socket } from 'socket.io-client';
import { checkWinner, getAIMove } from '../src/utils/ai';
import { BoardState } from '../src/types/game';

async function runTests() {
  console.log('🧪 ===============================================');
  console.log('🧪 STARTING COMPREHENSIVE TIC-TAC-TOE TEST SUITE');
  console.log('🧪 ===============================================\n');

  // TEST 1: AI Logic & Minimax
  console.log('▶ TEST 1: Testing AI Logic & Minimax...');
  
  // Win detection test
  const winningBoard: BoardState = ['X', 'X', 'X', 'O', 'O', null, null, null, null];
  const winRes = checkWinner(winningBoard);
  if (winRes.winner !== 'X' || !winRes.winningLine) {
    throw new Error('Failed: Win detection for row 1 failed');
  }
  console.log('  ✓ Win detection verified (winner: X, line:', winRes.winningLine, ')');

  // Block winning move test: Player X is about to win at cell 2
  const threatBoard: BoardState = ['X', 'X', null, 'O', null, null, null, null, null];
  const aiMove = getAIMove(threatBoard, 'medium');
  if (aiMove !== 2) {
    console.log('  ⚠️ Medium AI chose cell:', aiMove, '(expected blocking cell 2, checking hard AI)');
  }
  const hardAiMove = getAIMove(threatBoard, 'hard');
  if (hardAiMove !== 2) {
    throw new Error(`Failed: Hard Minimax AI must block at cell 2, got ${hardAiMove}`);
  }
  console.log('  ✓ Unbeatable Minimax AI correctly blocked winning cell 2');

  // Draw detection test
  const drawBoard: BoardState = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
  const drawRes = checkWinner(drawBoard);
  if (!drawRes.isDraw || drawRes.winner !== null) {
    throw new Error('Failed: Draw detection failed');
  }
  console.log('  ✓ Full board draw detection verified');

  // TEST 2: HTTP Health Endpoint
  console.log('\n▶ TEST 2: Testing HTTP API Health Check...');
  const healthRes = await fetch('http://localhost:3001/api/health');
  const healthData = await healthRes.json();
  if (healthData.status !== 'ok') {
    throw new Error('Failed: /api/health returned non-ok status');
  }
  console.log('  ✓ HTTP server health check response:', healthData);

  // TEST 3: Realtime Socket.io Multiplayer Flow
  console.log('\n▶ TEST 3: Testing Realtime Multiplayer Socket.io Protocol...');

  const player1Socket: Socket = io('http://localhost:3001', { transports: ['websocket'] });
  const player2Socket: Socket = io('http://localhost:3001', { transports: ['websocket'] });

  await new Promise<void>((resolve, reject) => {
    let p1Connected = false;
    let p2Connected = false;
    const timeout = setTimeout(() => reject(new Error('Socket connection timed out')), 4000);

    player1Socket.on('connect', () => {
      p1Connected = true;
      if (p1Connected && p2Connected) {
        clearTimeout(timeout);
        resolve();
      }
    });

    player2Socket.on('connect', () => {
      p2Connected = true;
      if (p1Connected && p2Connected) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });

  console.log('  ✓ Both Player 1 and Player 2 connected to Socket server');

  // 3A: Player 1 creates room
  const createRoomRes = await new Promise<any>((resolve) => {
    player1Socket.emit('create_room', { playerName: 'Chirag', playerId: 'player_chirag_123' }, (res: any) => {
      resolve(res);
    });
  });

  if (!createRoomRes.success || !createRoomRes.room || !createRoomRes.room.code) {
    throw new Error('Failed to create room: ' + JSON.stringify(createRoomRes));
  }

  const roomCode = createRoomRes.room.code;
  console.log(`  ✓ Room created with code: [${roomCode}] by Chirag (Player X)`);

  // Verify HTTP endpoint for room
  const roomStatusRes = await fetch(`http://localhost:3001/api/room/${roomCode}`);
  const roomStatusData = await roomStatusRes.json();
  if (roomStatusData.code !== roomCode || roomStatusData.status !== 'waiting') {
    throw new Error('Failed: Room status endpoint invalid');
  }
  console.log(`  ✓ HTTP /api/room/${roomCode} confirmed room state: ${roomStatusData.status}`);

  // 3B: Player 2 joins room
  const joinPromise = new Promise<any>((resolve) => {
    player1Socket.on('game_started', (data: any) => {
      resolve(data);
    });
  });

  const joinRes = await new Promise<any>((resolve) => {
    player2Socket.emit('join_room', { roomCode, playerName: 'FriendAlex', playerId: 'player_alex_456' }, (res: any) => {
      resolve(res);
    });
  });

  if (!joinRes.success || joinRes.playerSymbol !== 'O') {
    throw new Error('Failed to join room: ' + JSON.stringify(joinRes));
  }

  const gameStartedBroadcast = await joinPromise;
  console.log(`  ✓ FriendAlex successfully joined room ${roomCode} as Player O`);
  console.log(`  ✓ 'game_started' event broadcast to all room players (status: ${gameStartedBroadcast.room.status})`);

  // 3C: Server-Side Move Validation
  console.log('\n▶ TEST 4: Authoritative Server-side Move Validation...');
  
  // Player 2 attempts to play out of turn (X moves first)
  const invalidTurnMove = await new Promise<any>((resolve) => {
    player2Socket.emit('make_move', { roomCode, playerId: 'player_alex_456', cellIndex: 0 }, (res: any) => {
      resolve(res);
    });
  });

  if (invalidTurnMove.success) {
    throw new Error('Failed: Server allowed Player O to play out of turn!');
  }
  console.log(`  ✓ Server rejected out-of-turn move: "${invalidTurnMove.error}"`);

  // Player 1 makes valid move at cell 0
  const move1Promise = new Promise<any>((resolve) => {
    player2Socket.once('room_updated', (room: any) => resolve(room));
  });

  const validMove1 = await new Promise<any>((resolve) => {
    player1Socket.emit('make_move', { roomCode, playerId: 'player_chirag_123', cellIndex: 0 }, (res: any) => {
      resolve(res);
    });
  });

  if (!validMove1.success || validMove1.room.board[0] !== 'X' || validMove1.room.turn !== 'O') {
    throw new Error('Failed to execute move 1');
  }

  const broadcast1 = await move1Promise;
  if (broadcast1.board[0] !== 'X') {
    throw new Error('Failed: Realtime move not received by Player 2');
  }
  console.log('  ✓ Player 1 played cell 0; broadcast received by Player 2');

  // Player 2 attempts to play in already occupied cell 0
  const occupiedMove = await new Promise<any>((resolve) => {
    player2Socket.emit('make_move', { roomCode, playerId: 'player_alex_456', cellIndex: 0 }, (res: any) => {
      resolve(res);
    });
  });

  if (occupiedMove.success) {
    throw new Error('Failed: Server allowed move in occupied cell 0!');
  }
  console.log(`  ✓ Server rejected move in occupied cell: "${occupiedMove.error}"`);

  // Player 2 plays valid move at cell 4
  const validMove2 = await new Promise<any>((resolve) => {
    player2Socket.emit('make_move', { roomCode, playerId: 'player_alex_456', cellIndex: 4 }, (res: any) => {
      resolve(res);
    });
  });

  if (!validMove2.success || validMove2.room.board[4] !== 'O' || validMove2.room.turn !== 'X') {
    throw new Error('Failed to execute move 2');
  }
  console.log('  ✓ Player 2 played cell 4; turn successfully switched back to X');

  // 3D: Rematch Handshake Flow
  console.log('\n▶ TEST 5: Rematch Handshake Protocol...');
  
  const rematchOfferedPromise = new Promise<any>((resolve) => {
    player2Socket.once('rematch_offered', (data: any) => resolve(data));
  });

  player1Socket.emit('request_rematch', { roomCode, playerId: 'player_chirag_123' });
  const rematchOffer = await rematchOfferedPromise;
  console.log(`  ✓ Rematch offered by ${rematchOffer.requesterName}; received by Player 2`);

  const rematchStartedPromise = new Promise<any>((resolve) => {
    player1Socket.once('rematch_started', (data: any) => resolve(data));
  });

  player2Socket.emit('respond_rematch', { roomCode, playerId: 'player_alex_456', accepted: true });
  const rematchStarted = await rematchStartedPromise;

  if (rematchStarted.room.board.some((c: any) => c !== null) || rematchStarted.room.status !== 'in_progress') {
    throw new Error('Failed: Rematch did not properly reset the game board');
  }
  console.log('  ✓ Rematch accepted! Board reset to 9 empty cells, game in_progress');

  // Cleanup
  player1Socket.disconnect();
  player2Socket.disconnect();

  console.log('\n🎉 ===============================================');
  console.log('🎉 ALL INTEGRATION & PROTOCOL TESTS PASSED (100%)');
  console.log('🎉 ===============================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
