import express from 'express';
import { createGame, getHistory, getGameDetails } from '../controllers/gameController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/create', createGame); // This can be called to log a game (could be authenticated or not, e.g. guest vs AI)
router.get('/history', protect, getHistory);
router.get('/:id', getGameDetails); // Replays can be viewed publicly

export default router;
