import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    whitePlayer: {
      userId: { type: String, default: null }, // can be Guest or ObjectId
      socketId: { type: String, default: null },
      username: { type: String, default: 'Waiting...' },
      elo: { type: Number, default: 1200 },
      isReady: { type: Boolean, default: false },
      isOnline: { type: Boolean, default: false },
      timeLeft: { type: Number, default: 600 } // in seconds
    },
    blackPlayer: {
      userId: { type: String, default: null },
      socketId: { type: String, default: null },
      username: { type: String, default: 'Waiting...' },
      elo: { type: Number, default: 1200 },
      isReady: { type: Boolean, default: false },
      isOnline: { type: Boolean, default: false },
      timeLeft: { type: Number, default: 600 } // in seconds
    },
    spectators: [
      {
        userId: String,
        socketId: String,
        username: String
      }
    ],
    boardState: {
      type: String,
      default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' // Default starting position FEN
    },
    pgn: {
      type: String,
      default: ''
    },
    moves: {
      type: Array,
      default: []
    },
    timeControl: {
      type: String,
      default: '10+0' // "10+0", "5+3", "3+2", etc.
    },
    increment: {
      type: Number,
      default: 0 // increment in seconds
    },
    currentTurn: {
      type: String,
      default: 'w' // 'w' or 'b'
    },
    lastMoveTime: {
      type: Date,
      default: Date.now
    },
    chat: [
      {
        sender: String, // username
        message: String,
        timestamp: { type: Date, default: Date.now }
      }
    ],
    gameStatus: {
      type: String,
      enum: ['waiting', 'playing', 'finished'],
      default: 'waiting'
    },
    winner: {
      type: String, // 'white', 'black', 'draw', null
      default: null
    },
    termination: {
      type: String,
      default: null
    },
    isPrivate: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Auto-delete room documents after 2 hours (120 minutes) of inactivity
roomSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 7200 });

const Room = mongoose.model('Room', roomSchema);
export default Room;
