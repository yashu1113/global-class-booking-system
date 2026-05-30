import express from 'express';

import teacherRoutes from './modules/teacher/teacher.routes.js';
import parentRoutes from './modules/parent/parent.routes.js';
import bookingRoutes from './modules/booking/booking.routes.js';
import offeringRoutes from './modules/offering/offering.routes.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

app.use(express.json());

// Register routes
app.use('/api/teachers', teacherRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/offerings', offeringRoutes);

// Centralized error handler
app.use(errorHandler);

export default app;
