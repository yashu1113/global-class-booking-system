// Offering Controller
export const createOffering = async (req, res, next) => {
  try {
    res.status(200).json({ message: 'createOffering' });
  } catch (error) {
    next(error);
  }
};
