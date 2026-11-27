import { Router } from 'express';
import { createUser, listUsers, login, logout, me, register } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateLogin, validateRegister } from '../middleware/validate.js';

const router = Router();

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.get('/users', requireAuth, requireRole('admin'), listUsers);
router.post('/users', requireAuth, requireRole('admin'), createUser);

export default router;
