import { Router } from 'express';
import {
  createParent,
  getAvailableOfferings,
  getParentBookings
} from './parent.controller.js';

const router = Router();

router.post('/', createParent);
router.get('/:parentId/offerings', getAvailableOfferings);
router.get('/:parentId/bookings', getParentBookings);

export default router;
