import './config/loadEnv';
import { createApp } from './app';
import { appConfig } from './config/appConfig';
import { logger } from './shared/utils/logger';

const app = createApp();

app.listen(appConfig.port, () => {
  logger.info(`PPDK backend API listening on port ${appConfig.port}`);
});
