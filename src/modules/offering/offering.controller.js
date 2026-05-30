import { offeringService } from './offering.service.js';

export const createCourse = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Course title is required' });
    }
    const course = await offeringService.createCourse({ title, description });
    return res.status(201).json(course);
  } catch (error) {
    next(error);
  }
};
