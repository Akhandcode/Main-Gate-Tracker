import { Router } from 'express';
import { createLog, getStats, listLogs, markExit } from '../controllers/logController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateCreateLog, validateObjectId } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', getStats);
router.get('/', listLogs);
router.post('/', validateCreateLog, createLog);
router.patch('/:id/exit', validateObjectId('id'), markExit);

export default router;
