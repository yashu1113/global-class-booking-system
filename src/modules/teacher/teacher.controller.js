import { teacherService } from './teacher.service.js';

export const createTeacher = async (req, res, next) => {
  try {
    const { name, email, timezone } = req.body;
    if (!name || !email || !timezone) {
      return res.status(400).json({ error: 'Name, email, and timezone are required' });
    }
    const teacher = await teacherService.createTeacher({ name, email, timezone });
    return res.status(201).json(teacher);
  } catch (error) {
    if (error.message.includes('unique constraint') || error.code === '23505') {
      return res.status(409).json({ error: 'A teacher with this email already exists' });
    }
    next(error);
  }
};

export const createOffering = async (req, res, next) => {
  try {
    const { courseId, teacherId, title, timezone, sessions } = req.body;
    if (!courseId || !teacherId || !title) {
      return res.status(400).json({ error: 'courseId, teacherId, and title are required' });
    }
    const offering = await teacherService.createOffering({ courseId, teacherId, title, timezone, sessions });
    return res.status(201).json(offering);
  } catch (error) {
    next(error);
  }
};

export const addSessions = async (req, res, next) => {
  try {
    const { offeringId } = req.params;
    const { sessions } = req.body;
    if (!sessions || !Array.isArray(sessions) || sessions.length === 0) {
      return res.status(400).json({ error: 'An array of sessions is required' });
    }
    const insertedSessions = await teacherService.addSessions(offeringId, sessions);
    return res.status(201).json(insertedSessions);
  } catch (error) {
    next(error);
  }
};

export const getTeacherOfferings = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const offerings = await teacherService.getTeacherOfferings(teacherId);
    return res.status(200).json(offerings);
  } catch (error) {
    next(error);
  }
};
