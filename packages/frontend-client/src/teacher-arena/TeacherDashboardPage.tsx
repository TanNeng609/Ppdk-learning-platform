import React from 'react';
import { ProgressChart } from '../components/ProgressChart';

/**
 * Teacher Dashboard placeholder (class overview, plan editor, live analytics, PDF export).
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const TeacherDashboardPage: React.FC = () => {
  return (
    <main style={{ padding: '32px', maxWidth: '960px', margin: '0 auto' }}>
      <h1>Teacher Arena</h1>
      <p style={{ color: '#475569' }}>
        Class overview, learning plan editor, real-time analytics, and PDF export (to be implemented by NHS).
      </p>
      <ProgressChart title="Class Analytics Overview" />
    </main>
  );
};
