import { Router } from 'express';
import { getOwnerDashboard } from '../controllers/ownerController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('store_owner'));

router.get('/dashboard', getOwnerDashboard);

export default router;
