import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CommonNavBar } from './components/CommonNavBar';
import { OfflineBanner } from './components/OfflineBanner';
import { VisualLoginPage } from './pages/visual-login/VisualLoginPage';
import { ChildBoardPage } from './child-arena/ChildBoardPage';
import { ActivityPage } from './child-arena/ActivityPage';
import { TeacherDashboardPage } from './teacher-arena/TeacherDashboardPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <OfflineBanner />
      <CommonNavBar />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<VisualLoginPage />} />
        <Route path="/child" element={<ChildBoardPage />} />
        <Route path="/child/activity/:id" element={<ActivityPage />} />
        <Route path="/teacher" element={<TeacherDashboardPage />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
