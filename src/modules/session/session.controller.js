// Session Controller
export const getSessions = async (req, res, next) => {
  try {
    res.status(200).json({ message: 'getSessions' });
  } catch (error) {
    next(error);
  }
};
