import mongoose from 'mongoose';

const gameSchema = new mongoose.Schema(
  {
    whitePlayer: {
      type: mongoose.Schema.Types.Mixed, // Can be ObjectId pointing to User, or a string like "Stockfish AI" or "Guest"
      required: true
    },
    blackPlayer: {
      type: mongoose.Schema.Types.Mixed, // Can be ObjectId pointing to User, or a string like "Stockfish AI" or "Guest"
      required: true
    },
    PGN: {
      type: String,
      default: ''
    },
    FEN: {
      type: String,
      required: true
    },
    moves: [
      {
        from: String,
        to: String,
        piece: String,
        color: String,
        san: String,
        timestamp: Date
      }
    ],
    result: {
      type: String,
      enum: ['white', 'black', 'draw', 'ongoing'],
      required: true
    },
    termination: {
      type: String,
      enum: ['checkmate', 'stalemate', 'resignation', 'timeout', 'draw agreement', 'insufficient material', 'threefold repetition', 'fifty-moves', 'abandoned', 'practice'],
      default: 'checkmate'
    },
    winner: {
      type: mongoose.Schema.Types.Mixed, // ObjectId, or 'draw' or 'none'
      default: null
    },
    opening: {
      type: String,
      default: 'Unknown Opening'
    },
    timeControl: {
      type: String,
      default: '10+0' // Format like 10+0, 5+3, 10 mins, practice
    }
  },
  {
    timestamps: true
  }
);

const Game = mongoose.model('Game', gameSchema);
export default Game;
