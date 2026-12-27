import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { OfflineSync } from './api-client/OfflineSync';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { applyCalmMode, getSensoryPreference } from './utils/sensoryPref';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import './index.css';
import './theme.css';

applyCalmMode(getSensoryPreference());

OfflineSync.init();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>,
);
