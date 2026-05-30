import { bookingService } from './booking.service.js';

export const createBooking = async (req, res, next) => {
  try {
    const { parentId, offeringId } = req.body;
    if (!parentId || !offeringId) {
      return res.status(400).json({ error: 'parentId and offeringId are required' });
    }
    const booking = await bookingService.createBooking({ parentId, offeringId });
    return res.status(201).json(booking);
  } catch (error) {
    if (error.message.includes('unique constraint') || error.code === '23505') {
      return res.status(409).json({ error: 'Parent has already booked this offering' });
    }
    next(error);
  }
};
