import { Router } from 'express';
import {
  createTeacher,
  createOffering,
  addSessions,
  getTeacherOfferings
} from './teacher.controller.js';

const router = Router();

router.post('/', createTeacher);
router.post('/offerings', createOffering);
router.post('/offerings/:offeringId/sessions', addSessions);
router.get('/:teacherId/offerings', getTeacherOfferings);

export default router;
