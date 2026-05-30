import { Router } from 'express';
import { createCourse } from './offering.controller.js';

const router = Router();

router.post('/courses', createCourse);

export default router;
