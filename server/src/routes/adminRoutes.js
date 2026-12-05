import { Router } from 'express';
import {
  createStore,
  createUser,
  getDashboardStats,
  getUserById,
  listStores,
  listUsers,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.post('/users', createUser);
router.get('/stores', listStores);
router.post('/stores', createStore);

export default router;
