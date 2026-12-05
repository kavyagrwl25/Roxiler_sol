import { Router } from 'express';
import { listStoresForUser, submitOrUpdateRating } from '../controllers/storeController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listStoresForUser);
router.post('/:id/rating', requireRole('user'), submitOrUpdateRating);
router.put('/:id/rating', requireRole('user'), submitOrUpdateRating);

export default router;
