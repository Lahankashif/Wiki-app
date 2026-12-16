import express from 'express'
import { authMiddleware } from '../middleware/authMiddleware.js';
import { optionalAuthMiddleware } from '../middleware/optionalAuthMiddleware.js';
import { userRateLimit } from '../middleware/rateLimitMiddleware.js';
import { searchWikipedia ,getHistory,deleteHistoryItem,clearHistory,summarizeResults} from '../controllers/searchControllers.js';

const router = express.Router()
router.post('/', optionalAuthMiddleware, searchWikipedia);
router.post('/summarize', authMiddleware, userRateLimit({ max: 10, windowMs: 15 * 60 * 1000 }), summarizeResults);
router.get('/history', authMiddleware,getHistory)
router.delete('/history/:id', authMiddleware, deleteHistoryItem)
router.delete('/history', authMiddleware, clearHistory)

export default router;