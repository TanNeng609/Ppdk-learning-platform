import './config/loadEnv';
import { createServer } from 'node:http';
import { createApp } from './app';
import { appConfig } from './config/appConfig';
import { attachLiveUpdates } from './shared/services/notification';
import { logger } from './shared/utils/logger';

const server = createServer(createApp());
attachLiveUpdates(server);

server.listen(appConfig.port, () => {
  logger.info(`PPDK backend API listening on port ${appConfig.port}`);
});
