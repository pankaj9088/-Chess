import Room from '../models/Room.js';
import Game from '../models/Game.js';
import User from '../models/User.js';

// Maps to track active sockets and their running clock timeouts
const socketToRoom = new Map(); // socket.id -> { roomCode, userId, username }
const roomClocks = new Map();   // roomCode -> Timeout (for timeout checks)

export default function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join a player to a room or create a room
    socket.on('createRoom', async (data) => {
      try {
        const { userId, username, elo, timeControl, isPrivate } = data;
        
        // Generate random 6-character room code
        const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        
        // Parse time control, e.g. "10+0" -> baseTime = 10 mins (600s), increment = 0
        let baseTime = 600;
        let increment = 0;
        
        if (timeControl && timeControl.includes('+')) {
          const parts = timeControl.split('+');
          baseTime = parseInt(parts[0]) * 60;
          increment = parseInt(parts[1]);
        }

        const room = await Room.create({
          roomCode,
          timeControl,
          increment,
          isPrivate,
          whitePlayer: {
            userId: userId || `guest_${Math.random().toString(36).substring(2, 6)}`,
            socketId: socket.id,
            username: username || 'Guest White',
            elo: elo || 1200,
            isReady: false,
            isOnline: true,
            timeLeft: baseTime
          },
          gameStatus: 'waiting'
        });

        socket.join(roomCode);
        socketToRoom.set(socket.id, { roomCode, userId, username: room.whitePlayer.username, color: 'white' });

        socket.emit('roomCreated', { roomCode, room });
        console.log(`Room created: ${roomCode} by ${username}`);
      } catch (err) {
        console.error('createRoom error:', err);
        socket.emit('errorMsg', 'Failed to create room.');
      }
    });

    socket.on('joinRoom', async (data) => {
      try {
        const { roomCode, userId, username, elo } = data;

        const room = await Room.findOne({ roomCode });
        if (!room) {
          socket.emit('errorMsg', 'Room not found.');
          return;
        }

        if (room.gameStatus === 'finished') {
          socket.emit('errorMsg', 'This game has already finished.');
          return;
        }

        // Check if player is reconnecting
        let playerColor = null;
        if (room.whitePlayer.userId === userId) {
          room.whitePlayer.socketId = socket.id;
          room.whitePlayer.isOnline = true;
          playerColor = 'white';
        } else if (room.blackPlayer.userId === userId) {
          room.blackPlayer.socketId = socket.id;
          room.blackPlayer.isOnline = true;
          playerColor = 'black';
        } else if (!room.blackPlayer.userId && room.whitePlayer.userId !== userId) {
          // Join as black player (second player slot)
          room.blackPlayer.userId = userId || `guest_${Math.random().toString(36).substring(2, 6)}`;
          room.blackPlayer.socketId = socket.id;
          room.blackPlayer.username = username || 'Guest Black';
          room.blackPlayer.elo = elo || 1200;
          room.blackPlayer.isOnline = true;
          room.blackPlayer.timeLeft = room.whitePlayer.timeLeft; // Match white player's time
          playerColor = 'black';
        } else {
          // Join as spectator
          room.spectators.push({
            userId: userId || `guest_${Math.random().toString(36).substring(2, 6)}`,
            socketId: socket.id,
            username: username || 'Spectator'
          });
          playerColor = 'spectator';
        }

        await room.save();
        socket.join(roomCode);
        socketToRoom.set(socket.id, { roomCode, userId, username: username || 'Guest', color: playerColor });

        io.to(roomCode).emit('roomUpdated', room);

        // If reconnecting, notify details
        if (playerColor !== 'spectator') {
          socket.emit('playerReconnected', { color: playerColor, room });
          io.to(roomCode).emit('chatMessage', {
            sender: 'System',
            message: `${username || 'A player'} has reconnected.`,
            timestamp: new Date()
          });
          // Restart timers if currently playing
          if (room.gameStatus === 'playing') {
            startClock(io, roomCode);
          }
        } else {
          socket.emit('spectating', room);
        }

        console.log(`Socket ${socket.id} joined room ${roomCode} as ${playerColor}`);
      } catch (err) {
        console.error('joinRoom error:', err);
        socket.emit('errorMsg', 'Failed to join room.');
      }
    });

    // Matchmaking (Random Matchmaking)
    socket.on('findMatch', async (data) => {
      try {
        const { userId, username, elo, timeControl } = data;

        // Search for a waiting room with same time control that is public and has only white player
        const availableRoom = await Room.findOne({
          gameStatus: 'waiting',
          isPrivate: false,
          'blackPlayer.userId': null,
          timeControl
        });

        if (availableRoom) {
          // Found a match! Join as black player
          availableRoom.blackPlayer.userId = userId || `guest_${Math.random().toString(36).substring(2, 6)}`;
          availableRoom.blackPlayer.socketId = socket.id;
          availableRoom.blackPlayer.username = username || 'Guest Black';
          availableRoom.blackPlayer.elo = elo || 1200;
          availableRoom.blackPlayer.isOnline = true;
          availableRoom.blackPlayer.timeLeft = availableRoom.whitePlayer.timeLeft;
          availableRoom.gameStatus = 'playing'; // Start immediately for matchmaking
          availableRoom.lastMoveTime = new Date();

          await availableRoom.save();
          socket.join(availableRoom.roomCode);
          socketToRoom.set(socket.id, {
            roomCode: availableRoom.roomCode,
            userId,
            username: availableRoom.blackPlayer.username,
            color: 'black'
          });

          io.to(availableRoom.roomCode).emit('matchFound', {
            roomCode: availableRoom.roomCode,
            room: availableRoom
          });

          // Start game timer
          startClock(io, availableRoom.roomCode);
          console.log(`Matchmaking paired in room ${availableRoom.roomCode}`);
        } else {
          // Create a new public room for waiting
          const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
          let baseTime = 600;
          let increment = 0;
          if (timeControl && timeControl.includes('+')) {
            const parts = timeControl.split('+');
            baseTime = parseInt(parts[0]) * 60;
            increment = parseInt(parts[1]);
          }

          const room = await Room.create({
            roomCode,
            timeControl,
            increment,
            isPrivate: false,
            whitePlayer: {
              userId: userId || `guest_${Math.random().toString(36).substring(2, 6)}`,
              socketId: socket.id,
              username: username || 'Guest White',
              elo: elo || 1200,
              isReady: true, // auto ready for matchmakers
              isOnline: true,
              timeLeft: baseTime
            },
            gameStatus: 'waiting'
          });

          socket.join(roomCode);
          socketToRoom.set(socket.id, { roomCode, userId, username: room.whitePlayer.username, color: 'white' });
          socket.emit('matchSearching', { roomCode, room });
        }
      } catch (err) {
        console.error('findMatch error:', err);
        socket.emit('errorMsg', 'Matchmaking failed.');
      }
    });

    // Player toggles ready
    socket.on('playerReady', async () => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode, color } = socketInfo;
      try {
        const room = await Room.findOne({ roomCode });
        if (!room) return;

        if (color === 'white') {
          room.whitePlayer.isReady = !room.whitePlayer.isReady;
        } else if (color === 'black') {
          room.blackPlayer.isReady = !room.blackPlayer.isReady;
        }

        // Start game if both players are ready
        if (room.whitePlayer.isReady && room.blackPlayer.isReady) {
          room.gameStatus = 'playing';
          room.lastMoveTime = new Date();
          io.to(roomCode).emit('gameStarted', room);
          startClock(io, roomCode);
        } else {
          io.to(roomCode).emit('roomUpdated', room);
        }

        await room.save();
      } catch (err) {
        console.error('playerReady error:', err);
      }
    });

    // Move piece event
    socket.on('movePiece', async (data) => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode, color } = socketInfo;
      const { from, to, promotion, fen, pgn, san } = data;

      try {
        const room = await Room.findOne({ roomCode });
        if (!room || room.gameStatus !== 'playing') return;

        // Verify turn
        if (room.currentTurn !== (color === 'white' ? 'w' : 'b')) {
          socket.emit('errorMsg', 'Not your turn.');
          return;
        }

        // Calculate time spent
        const now = new Date();
        const elapsedSeconds = (now - new Date(room.lastMoveTime)) / 1000;

        if (color === 'white') {
          room.whitePlayer.timeLeft = Math.max(0, room.whitePlayer.timeLeft - elapsedSeconds) + room.increment;
          room.currentTurn = 'b';
        } else {
          room.blackPlayer.timeLeft = Math.max(0, room.blackPlayer.timeLeft - elapsedSeconds) + room.increment;
          room.currentTurn = 'w';
        }

        room.boardState = fen;
        room.pgn = pgn;
        room.moves.push({ from, to, promotion, san, color: color === 'white' ? 'w' : 'b', timestamp: now });
        room.lastMoveTime = now;

        await room.save();

        // Broadcast move first so clients see it immediately
        io.to(roomCode).emit('moveMade', {
          room,
          move: { from, to, promotion, san }
        });

        // ── Server-side game-over detection using the FEN the client sent ──
        // Import chess.js dynamically (ESM-safe)
        const { Chess } = await import('chess.js');
        const tempGame = new Chess();
        try { tempGame.loadPgn(pgn); } catch (_) { tempGame.load(fen); }

        if (tempGame.isCheckmate()) {
          // The side that just moved delivered checkmate
          await endGame(io, roomCode, color, 'checkmate');
        } else if (tempGame.isStalemate()) {
          await endGame(io, roomCode, 'draw', 'stalemate');
        } else if (tempGame.isDraw()) {
          const term = tempGame.isInsufficientMaterial()
            ? 'insufficient material'
            : tempGame.isThreefoldRepetition()
            ? 'threefold repetition'
            : 'fifty-move rule';
          await endGame(io, roomCode, 'draw', term);
        } else {
          // Restart chess clocks only if game is still going
          startClock(io, roomCode);
        }
      } catch (err) {
        console.error('movePiece error:', err);
      }
    });

    // Chat messaging
    socket.on('chatMessage', async (message) => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode, username } = socketInfo;
      try {
        const room = await Room.findOne({ roomCode });
        if (!room) return;

        const chatObj = {
          sender: username,
          message,
          timestamp: new Date()
        };

        room.chat.push(chatObj);
        await room.save();

        io.to(roomCode).emit('chatMessage', chatObj);
      } catch (err) {
        console.error(err);
      }
    });

    // Draw offer
    socket.on('drawOffer', () => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;
      
      const { roomCode, color } = socketInfo;
      socket.to(roomCode).emit('drawOffered', { offeredBy: color });
    });

    // Draw response
    socket.on('drawResponse', async (data) => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode } = socketInfo;
      const { accepted } = data;

      if (accepted) {
        await endGame(io, roomCode, 'draw', 'draw agreement');
      } else {
        socket.to(roomCode).emit('drawDeclined');
      }
    });

    // Resignation
    socket.on('resign', async () => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode, color } = socketInfo;
      const winnerColor = color === 'white' ? 'black' : 'white';
      await endGame(io, roomCode, winnerColor, 'resignation');
    });

    // Explicit game over triggered by chess.js validation (checkmate, stalemate, draw)
    socket.on('gameOverEvent', async (data) => {
      const socketInfo = socketToRoom.get(socket.id);
      if (!socketInfo) return;

      const { roomCode } = socketInfo;
      const { result, termination } = data; // result = 'white', 'black', 'draw'
      await endGame(io, roomCode, result, termination);
    });

    // Handle leaves
    socket.on('leaveRoom', async () => {
      await handleDisconnectOrLeave(socket, io);
    });

    socket.on('disconnect', async () => {
      await handleDisconnectOrLeave(socket, io);
    });
  });
}

// Start / Update the clock countdown on the server
function startClock(io, roomCode) {
  // Clear any existing clock check for this room
  if (roomClocks.has(roomCode)) {
    clearTimeout(roomClocks.get(roomCode));
  }

  // Create new timer check
  const checkTimeout = async () => {
    try {
      const room = await Room.findOne({ roomCode });
      if (!room || room.gameStatus !== 'playing') return;

      const now = new Date();
      const elapsedSeconds = (now - new Date(room.lastMoveTime)) / 1000;
      
      if (room.currentTurn === 'w') {
        const whiteRemaining = room.whitePlayer.timeLeft - elapsedSeconds;
        if (whiteRemaining <= 0) {
          // White ran out of time
          room.whitePlayer.timeLeft = 0;
          await room.save();
          await endGame(io, roomCode, 'black', 'timeout');
        } else {
          // Schedule next check slightly after time runs out
          const nextCheckMs = Math.max(100, Math.round(whiteRemaining * 1000));
          roomClocks.set(roomCode, setTimeout(checkTimeout, nextCheckMs));
        }
      } else {
        const blackRemaining = room.blackPlayer.timeLeft - elapsedSeconds;
        if (blackRemaining <= 0) {
          // Black ran out of time
          room.blackPlayer.timeLeft = 0;
          await room.save();
          await endGame(io, roomCode, 'white', 'timeout');
        } else {
          const nextCheckMs = Math.max(100, Math.round(blackRemaining * 1000));
          roomClocks.set(roomCode, setTimeout(checkTimeout, nextCheckMs));
        }
      }
    } catch (err) {
      console.error('Error checking room clock:', err);
    }
  };

  checkTimeout();
}

// End game helper function
async function endGame(io, roomCode, winnerResult, terminationReason) {
  // Clear clock
  if (roomClocks.has(roomCode)) {
    clearTimeout(roomClocks.get(roomCode));
    roomClocks.delete(roomCode);
  }

  try {
    const room = await Room.findOne({ roomCode });
    if (!room || room.gameStatus === 'finished') return;

    room.gameStatus = 'finished';
    room.winner = winnerResult; // 'white', 'black', or 'draw'
    room.termination = terminationReason;
    await room.save();

    // Broadcast gameOver
    io.to(roomCode).emit('gameOver', {
      winner: winnerResult,
      termination: terminationReason,
      room
    });

    // Save Game record to Mongo
    const whitePlayerId = room.whitePlayer.userId;
    const blackPlayerId = room.blackPlayer.userId;

    let winnerId = null;
    if (winnerResult === 'white') {
      winnerId = whitePlayerId;
    } else if (winnerResult === 'black') {
      winnerId = blackPlayerId;
    } else {
      winnerId = 'draw';
    }

    await Game.create({
      whitePlayer: whitePlayerId,
      blackPlayer: blackPlayerId,
      PGN: room.pgn,
      FEN: room.boardState,
      moves: room.moves,
      result: winnerResult,
      termination: terminationReason,
      winner: winnerId,
      timeControl: room.timeControl,
      opening: parseOpening(room.pgn)
    });

    // ── Update ELO & W/L/D stats for both players ──
    // Only update real (non-guest) players
    const ELO_WIN  = +8;
    const ELO_LOSS = -8;
    const ELO_DRAW =  0;

    const updatePlayer = async (userId, result) => {
      if (!userId || userId.startsWith('guest_')) return;
      try {
        const u = await User.findById(userId);
        if (!u) return;
        if (result === 'win') {
          u.elo    = Math.max(0, u.elo + ELO_WIN);
          u.wins  += 1;
        } else if (result === 'loss') {
          u.elo    = Math.max(0, u.elo + ELO_LOSS);
          u.losses += 1;
        } else {
          // draw — no ELO change
          u.draws += 1;
        }
        await u.save();
      } catch (err) {
        console.error('ELO update error:', err);
      }
    };

    if (winnerResult === 'white') {
      await Promise.all([
        updatePlayer(whitePlayerId, 'win'),
        updatePlayer(blackPlayerId, 'loss')
      ]);
    } else if (winnerResult === 'black') {
      await Promise.all([
        updatePlayer(whitePlayerId, 'loss'),
        updatePlayer(blackPlayerId, 'win')
      ]);
    } else {
      // draw
      await Promise.all([
        updatePlayer(whitePlayerId, 'draw'),
        updatePlayer(blackPlayerId, 'draw')
      ]);
    }

    console.log(`Game ended in room ${roomCode}. Winner: ${winnerResult}. Reason: ${terminationReason}`);
  } catch (err) {
    console.error('endGame error:', err);
  }
}

// Quick helper to determine chess opening from PGN (can be simple parser or generic)
function parseOpening(pgn) {
  if (!pgn) return 'Standard Game';
  
  // Simple heuristics to show a premium detail
  if (pgn.includes('e4 e5 Nf3 Nc6 Bb5')) return 'Ruy Lopez';
  if (pgn.includes('e4 c5')) return 'Sicilian Defense';
  if (pgn.includes('d4 d5 c4')) return 'Queen\'s Gambit';
  if (pgn.includes('e4 e6')) return 'French Defense';
  if (pgn.includes('e4 c6')) return 'Caro-Kann Defense';
  if (pgn.includes('d4 Nf6 c4 g6 Nc3 Bg7')) return 'King\'s Indian Defense';
  if (pgn.includes('e4 e5 Nf3 Nf6')) return 'Petrov\'s Defense';
  if (pgn.includes('d4 Nf6 c4 e6 Nf3 b6')) return 'Queen\'s Indian Defense';
  
  return 'Standard Opening';
}

// Disconnect or explicit leave room handler
async function handleDisconnectOrLeave(socket, io) {
  const socketInfo = socketToRoom.get(socket.id);
  if (!socketInfo) return;

  const { roomCode, color, username, userId } = socketInfo;
  socketToRoom.delete(socket.id);

  try {
    const room = await Room.findOne({ roomCode });
    if (!room) return;

    if (color === 'spectator') {
      room.spectators = room.spectators.filter((s) => s.socketId !== socket.id);
      await room.save();
      io.to(roomCode).emit('roomUpdated', room);
      return;
    }

    // Set offline status
    if (color === 'white') {
      room.whitePlayer.isOnline = false;
      room.whitePlayer.socketId = null;
    } else if (color === 'black') {
      room.blackPlayer.isOnline = false;
      room.blackPlayer.socketId = null;
    }

    await room.save();
    io.to(roomCode).emit('roomUpdated', room);

    io.to(roomCode).emit('chatMessage', {
      sender: 'System',
      message: `${username} has disconnected. Reconnection window opened (45s).`,
      timestamp: new Date()
    });

    // If game is in progress, give a 45 second reconnection window
    if (room.gameStatus === 'playing') {
      setTimeout(async () => {
        try {
          const checkRoom = await Room.findOne({ roomCode });
          if (!checkRoom || checkRoom.gameStatus !== 'playing') return;

          // Check if player is still offline after 45 seconds
          const stillOffline = (color === 'white' && !checkRoom.whitePlayer.isOnline) ||
                               (color === 'black' && !checkRoom.blackPlayer.isOnline);

          if (stillOffline) {
            const opponentColor = color === 'white' ? 'black' : 'white';
            await endGame(io, roomCode, opponentColor, 'abandoned');
            io.to(roomCode).emit('chatMessage', {
              sender: 'System',
              message: `${username} failed to reconnect. Game abandoned.`,
              timestamp: new Date()
            });
          }
        } catch (err) {
          console.error(err);
        }
      }, 45000);
    } else if (room.gameStatus === 'waiting') {
      // If still waiting and white player leaves, delete room
      // If black player leaves, clear black player slot
      if (color === 'white') {
        if (roomClocks.has(roomCode)) {
          clearTimeout(roomClocks.get(roomCode));
          roomClocks.delete(roomCode);
        }
        await Room.deleteOne({ roomCode });
        console.log(`Waiting room ${roomCode} deleted since creator disconnected`);
      } else {
        room.blackPlayer = {
          userId: null,
          socketId: null,
          username: 'Waiting...',
          elo: 1200,
          isReady: false,
          isOnline: false,
          timeLeft: room.whitePlayer.timeLeft
        };
        await room.save();
        io.to(roomCode).emit('roomUpdated', room);
      }
    }
  } catch (err) {
    console.error('handleDisconnectOrLeave error:', err);
  }
}
