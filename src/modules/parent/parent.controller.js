// Parent Controller
export const createParent = async (req, res, next) => {
  try {
    res.status(200).json({ message: 'createParent' });
  } catch (error) {
    next(error);
  }
};
