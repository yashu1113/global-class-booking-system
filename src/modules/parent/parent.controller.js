import { parentService } from './parent.service.js';

export const createParent = async (req, res, next) => {
  try {
    const { name, email, timezone } = req.body;
    if (!name || !email || !timezone) {
      return res.status(400).json({ error: 'Name, email, and timezone are required' });
    }
    const parent = await parentService.createParent({ name, email, timezone });
    return res.status(201).json(parent);
  } catch (error) {
    if (error.message.includes('unique constraint') || error.code === '23505') {
      return res.status(409).json({ error: 'A parent with this email already exists' });
    }
    next(error);
  }
};

export const getAvailableOfferings = async (req, res, next) => {
  try {
    const { parentId } = req.params;
    const offerings = await parentService.getAvailableOfferings(parentId);
    return res.status(200).json(offerings);
  } catch (error) {
    next(error);
  }
};

export const getParentBookings = async (req, res, next) => {
  try {
    const { parentId } = req.params;
    const bookings = await parentService.getParentBookings(parentId);
    return res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};
