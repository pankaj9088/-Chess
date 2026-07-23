import Game from '../models/Game.js';
import User from '../models/User.js';

// @desc    Create / save a completed game
// @route   POST /api/game/create
export const createGame = async (req, res) => {
  try {
    const {
      whitePlayer,
      blackPlayer,
      PGN,
      FEN,
      moves,
      result,
      termination,
      winner,
      opening,
      timeControl
    } = req.body;

    if (!whitePlayer || !blackPlayer || !FEN || !result) {
      return res.status(400).json({ success: false, message: 'Missing required game fields' });
    }

    const game = await Game.create({
      whitePlayer,
      blackPlayer,
      PGN,
      FEN,
      moves,
      result,
      termination,
      winner,
      opening,
      timeControl
    });

    // Update ELO rating and win/loss counts if both players are registered users and not guest/AI
    // Let's assume whitePlayer and blackPlayer are passed as IDs or names
    if (result !== 'ongoing') {
      const isWhiteUser = whitePlayer && whitePlayer.match(/^[0-9a-fA-F]{24}$/);
      const isBlackUser = blackPlayer && blackPlayer.match(/^[0-9a-fA-F]{24}$/);

      let whiteUser = null;
      let blackUser = null;

      if (isWhiteUser) whiteUser = await User.findById(whitePlayer);
      if (isBlackUser) blackUser = await User.findById(blackPlayer);

      if (whiteUser || blackUser) {
        let whiteElo = whiteUser ? whiteUser.elo : 1200;
        let blackElo = blackUser ? blackUser.elo : 1200;

        // Calculate expected scores
        const expectedWhite = 1 / (1 + Math.pow(10, (blackElo - whiteElo) / 400));
        const expectedBlack = 1 / (1 + Math.pow(10, (whiteElo - blackElo) / 400));

        let actualWhite = 0.5;
        let actualBlack = 0.5;

        if (result === 'white') {
          actualWhite = 1;
          actualBlack = 0;
        } else if (result === 'black') {
          actualWhite = 0;
          actualBlack = 1;
        }

        // K-factor
        const K = 32;

        if (whiteUser) {
          const newWhiteElo = Math.round(whiteElo + K * (actualWhite - expectedWhite));
          whiteUser.elo = newWhiteElo;
          if (result === 'white') {
            whiteUser.wins += 1;
            // Add achievement if first win
            if (whiteUser.wins === 1 && !whiteUser.achievements.includes('First Victory')) {
              whiteUser.achievements.push('First Victory');
            }
          } else if (result === 'black') {
            whiteUser.losses += 1;
          } else {
            whiteUser.draws += 1;
          }
          await whiteUser.save();
        }

        if (blackUser) {
          const newBlackElo = Math.round(blackElo + K * (actualBlack - expectedBlack));
          blackUser.elo = newBlackElo;
          if (result === 'black') {
            blackUser.wins += 1;
            if (blackUser.wins === 1 && !blackUser.achievements.includes('First Victory')) {
              blackUser.achievements.push('First Victory');
            }
          } else if (result === 'white') {
            blackUser.losses += 1;
          } else {
            blackUser.draws += 1;
          }
          await blackUser.save();
        }
      }
    }

    res.status(201).json({
      success: true,
      game
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user's game history
// @route   GET /api/game/history
export const getHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const games = await Game.find({
      $or: [
        { whitePlayer: userId },
        { blackPlayer: userId }
      ]
    }).sort({ createdAt: -1 });

    // Populate usernames/details if possible
    // Note: since whitePlayer / blackPlayer could be strings like "Stockfish AI", we must format them nicely
    const formattedGames = await Promise.all(
      games.map(async (game) => {
        let whiteName = 'Stockfish AI';
        let blackName = 'Stockfish AI';
        let whiteAvatar = '';
        let blackAvatar = '';

        if (game.whitePlayer && game.whitePlayer.toString().match(/^[0-9a-fA-F]{24}$/)) {
          const u = await User.findById(game.whitePlayer).select('username avatar');
          if (u) {
            whiteName = u.username;
            whiteAvatar = u.avatar;
          }
        } else {
          whiteName = game.whitePlayer || 'Guest';
        }

        if (game.blackPlayer && game.blackPlayer.toString().match(/^[0-9a-fA-F]{24}$/)) {
          const u = await User.findById(game.blackPlayer).select('username avatar');
          if (u) {
            blackName = u.username;
            blackAvatar = u.avatar;
          }
        } else {
          blackName = game.blackPlayer || 'Guest';
        }

        return {
          ...game.toObject(),
          whitePlayerName: whiteName,
          whitePlayerAvatar: whiteAvatar,
          blackPlayerName: blackName,
          blackPlayerAvatar: blackAvatar
        };
      })
    );

    res.json({
      success: true,
      games: formattedGames
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get game details by ID
// @route   GET /api/game/:id
export const getGameDetails = async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);

    if (!game) {
      return res.status(404).json({ success: false, message: 'Game not found' });
    }

    let whiteName = game.whitePlayer;
    let blackName = game.blackPlayer;

    if (game.whitePlayer && game.whitePlayer.toString().match(/^[0-9a-fA-F]{24}$/)) {
      const u = await User.findById(game.whitePlayer).select('username elo avatar');
      if (u) whiteName = u;
    }
    if (game.blackPlayer && game.blackPlayer.toString().match(/^[0-9a-fA-F]{24}$/)) {
      const u = await User.findById(game.blackPlayer).select('username elo avatar');
      if (u) blackName = u;
    }

    res.json({
      success: true,
      game,
      whiteDetails: whiteName,
      blackDetails: blackName
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
