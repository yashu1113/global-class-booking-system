// Booking Controller
export const createBooking = async (req, res, next) => {
  try {
    res.status(200).json({ message: 'createBooking' });
  } catch (error) {
    next(error);
  }
};
