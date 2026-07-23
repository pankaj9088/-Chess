import express from 'express';
import { getProfile, updateProfile, getLeaderboard } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.get('/leaderboard', getLeaderboard); // Global leaderboard is public

export default router;
