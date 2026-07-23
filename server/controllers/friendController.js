import User from '../models/User.js';

// @desc    Add a friend
// @route   POST /api/friends/add
export const addFriend = async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ success: false, message: 'Please provide a username to add' });
    }

    const friend = await User.findOne({ username });
    if (!friend) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (friend._id.toString() === req.user.id.toString()) {
      return res.status(400).json({ success: false, message: "You cannot add yourself as a friend" });
    }

    const user = await User.findById(req.user.id);

    // Check if already friends
    if (user.friends.includes(friend._id)) {
      return res.status(400).json({ success: false, message: 'Already friends with this user' });
    }

    // Add friend (mutual add for simple offline system, or socket-driven)
    user.friends.push(friend._id);
    await user.save();

    // Also add to friend's friends list
    if (!friend.friends.includes(user._id)) {
      friend.friends.push(user._id);
      await friend.save();
    }

    res.json({
      success: true,
      message: `Successfully added ${username} to your friends list`,
      friend: {
        id: friend._id,
        username: friend.username,
        elo: friend.elo,
        avatar: friend.avatar
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove a friend
// @route   DELETE /api/friends/remove
export const removeFriend = async (req, res) => {
  try {
    const { friendId } = req.body;

    if (!friendId) {
      return res.status(400).json({ success: false, message: 'Please provide a friend ID to remove' });
    }

    const user = await User.findById(req.user.id);
    const friend = await User.findById(friendId);

    if (!friend) {
      return res.status(404).json({ success: false, message: 'Friend not found' });
    }

    // Remove from user's list
    user.friends = user.friends.filter((id) => id.toString() !== friendId);
    await user.save();

    // Remove from friend's list
    friend.friends = friend.friends.filter((id) => id.toString() !== req.user.id);
    await friend.save();

    res.json({
      success: true,
      message: `Successfully removed ${friend.username} from your friends list`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
