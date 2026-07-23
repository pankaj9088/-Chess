import User from '../models/User.js';
import Game from '../models/Game.js';

// @desc    Get user profile details
// @route   GET /api/users/profile
export const getProfile = async (req, res) => {
  try {
    const username = req.query.username;
    let user;

    if (username) {
      user = await User.findOne({ username }).select('-password').populate('friends', 'username elo avatar');
    } else {
      user = await User.findById(req.user.id).select('-password').populate('friends', 'username elo avatar');
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Get match history
    const games = await Game.find({
      $or: [
        { whitePlayer: user._id.toString() },
        { blackPlayer: user._id.toString() }
      ]
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      user,
      games
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (user) {
      user.avatar = req.body.avatar || user.avatar;
      user.country = req.body.country || user.country;

      if (req.body.username) {
        // Check if username is already taken
        const existing = await User.findOne({ username: req.body.username });
        if (existing && existing._id.toString() !== user._id.toString()) {
          return res.status(400).json({ success: false, message: 'Username already taken' });
        }
        user.username = req.body.username;
      }

      const updatedUser = await user.save();
      
      res.json({
        success: true,
        user: {
          id: updatedUser._id,
          username: updatedUser.username,
          email: updatedUser.email,
          avatar: updatedUser.avatar,
          country: updatedUser.country,
          elo: updatedUser.elo,
          wins: updatedUser.wins,
          losses: updatedUser.losses,
          draws: updatedUser.draws,
          achievements: updatedUser.achievements
        }
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get leaderboard rankings
// @route   GET /api/leaderboard
export const getLeaderboard = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const search = req.query.search || '';

    let query = {};
    if (search) {
      query.username = { $regex: search, $options: 'i' };
    }

    const players = await User.find(query)
      .select('username elo avatar country wins losses draws')
      .sort({ elo: -1 })
      .limit(limit);

    res.json({
      success: true,
      players
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
