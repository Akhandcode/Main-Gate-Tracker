import { Router } from 'express';
import {
  createPass,
  listPasses,
  lookupPass,
  togglePassStatus,
} from '../controllers/passController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateCreatePass, validateObjectId } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPasses);
router.get('/:code', lookupPass);
router.post('/', requireRole('admin'), validateCreatePass, createPass);
router.patch('/:id/toggle', requireRole('admin'), validateObjectId('id'), togglePassStatus);

export default router;
