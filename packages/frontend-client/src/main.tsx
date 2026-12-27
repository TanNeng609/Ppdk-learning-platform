import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { OfflineSync } from './api-client/OfflineSync';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import './index.css';

OfflineSync.init();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>,
);
