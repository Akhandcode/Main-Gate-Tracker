import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import logRoutes from './routes/logRoutes.js';
import passRoutes from './routes/passRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const allowedOrigins = clientOrigin
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );

  app.use(express.json());
  app.use(cookieParser());

  app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'Main Gate Tracker API' });
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/logs', logRoutes);
  app.use('/api/passes', passRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
