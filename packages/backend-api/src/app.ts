import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { appConfig } from './config/appConfig';
import { apiRouter } from './routes/api.route';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: appConfig.corsOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.use('/api', apiRouter);

  return app;
}
