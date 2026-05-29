// Teacher Controller
export const createTeacher = async (req, res, next) => {
  try {
    res.status(200).json({ message: 'createTeacher' });
  } catch (error) {
    next(error);
  }
};
