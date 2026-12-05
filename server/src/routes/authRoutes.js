import { Router } from 'express';
import { getMe, login, signup, updatePassword } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.patch('/password', requireAuth, updatePassword);

export default router;
