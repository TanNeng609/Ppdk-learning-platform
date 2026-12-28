import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UserRole } from '@ppdk/database';
import { CommonNavBar } from './components/CommonNavBar';
import { OfflineBanner } from './components/OfflineBanner';
import { VisualLoginPage } from './pages/visual-login/VisualLoginPage';
import { getStoredToken, getStoredUser } from './pages/visual-login/authSession';
import { ChildBoardPage } from './child-arena/ChildBoardPage';
import { ActivityPage } from './child-arena/ActivityPage';
import { ChildProgressPage } from './teacher-arena/ChildProgressPage';
import { ClassProgressPage } from './teacher-arena/ClassProgressPage';
import { PlanEditorPage } from './teacher-arena/PlanEditorPage';
import { TeacherDashboardPage } from './teacher-arena/TeacherDashboardPage';

interface RequireRoleRouteProps {
  allowedRole: UserRole;
  children: React.ReactElement;
}

const RequireRoleRoute: React.FC<RequireRoleRouteProps> = ({ allowedRole, children }) => {
  const token = getStoredToken();
  const user = getStoredUser();

  if (!token || !user || user.role !== allowedRole) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const HomeRedirect: React.FC = () => {
  const token = getStoredToken();
  const user = getStoredUser();

  if (token && user?.role === 'CHILD') {
    return <Navigate to="/child" replace />;
  }
  if (token && user?.role === 'TEACHER') {
    return <Navigate to="/teacher" replace />;
  }
  return <Navigate to="/login" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <>
      <OfflineBanner />
      <CommonNavBar />
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<VisualLoginPage />} />
        <Route
          path="/child"
          element={
            <RequireRoleRoute allowedRole="CHILD">
              <ChildBoardPage />
            </RequireRoleRoute>
          }
        />
        <Route
          path="/child/activity/:id"
          element={
            <RequireRoleRoute allowedRole="CHILD">
              <ActivityPage />
            </RequireRoleRoute>
          }
        />
        <Route
          path="/teacher"
          element={
            <RequireRoleRoute allowedRole="TEACHER">
              <TeacherDashboardPage />
            </RequireRoleRoute>
          }
        />
        <Route
          path="/teacher/progress"
          element={
            <RequireRoleRoute allowedRole="TEACHER">
              <ClassProgressPage />
            </RequireRoleRoute>
          }
        />
        <Route
          path="/teacher/children/:id/progress"
          element={
            <RequireRoleRoute allowedRole="TEACHER">
              <ChildProgressPage />
            </RequireRoleRoute>
          }
        />
        <Route
          path="/teacher/children/:id/plan"
          element={
            <RequireRoleRoute allowedRole="TEACHER">
              <PlanEditorPage />
            </RequireRoleRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
