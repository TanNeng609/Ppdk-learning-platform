import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TeacherChildDTO } from '@ppdk/database';
import { ChildAvatar } from './ChildAvatar';
import { LiveNotice } from './LiveNotice';
import { errorMessage, fetchChildren } from './teacherApi';
import { useLiveUpdates } from './useLiveUpdates';
import './teacher.css';
import './class-list.css';

/**
 * The teacher's class, with a way into each child's learning plan.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const TeacherDashboardPage: React.FC = () => {
  const [children, setChildren] = useState<TeacherChildDTO[] | null>(null);
  const [error, setError] = useState('');
  const live = useLiveUpdates();

  const load = useCallback(() => {
    setError('');
    fetchChildren()
      .then(setChildren)
      .catch((err) => setError(errorMessage(err, 'load your class')));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="ta-page">
      <div className="ta-heading">
        <h1 className="pk-title">My class</h1>
        <Link to="/teacher/progress" className="pk-pill">
          Class progress
        </Link>
      </div>
      <p className="ta-lead">See how each child is doing, or change their learning plan.</p>
      <LiveNotice {...live} />

      {error ? (
        <>
          <p role="alert" className="pk-alert">
            {error}
          </p>
          <button type="button" className="pk-block pk-btn" onClick={load}>
            Try again
          </button>
        </>
      ) : !children ? (
        <p role="status">Loading your class...</p>
      ) : children.length === 0 ? (
        <p className="ta-card">There are no children in your class yet.</p>
      ) : (
        <ul className="class-list">
          {children.map((child) => (
            <li key={child.userId} className="ta-card">
              <div className="class-list__child">
                <ChildAvatar avatarIconUrl={child.avatarIconUrl} />
                <div>
                  <h2 className="pk-title">{child.fullName}</h2>
                  <p>
                    {child.assignments.length}{' '}
                    {child.assignments.length === 1 ? 'activity' : 'activities'}
                  </p>
                  <p>
                    Sound {child.sensoryPref.soundOn ? 'on' : 'off'}
                    <br />
                    Calm Mode {child.sensoryPref.reducedMotion ? 'on' : 'off'}
                  </p>
                </div>
              </div>
              <div className="class-list__actions">
                <Link
                  to={`/teacher/children/${child.userId}/progress`}
                  className="pk-block pk-btn pk-btn--teal"
                  aria-label={`Progress for ${child.fullName}`}
                >
                  Progress
                </Link>
                <Link
                  to={`/teacher/children/${child.userId}/plan`}
                  className="pk-block pk-btn pk-btn--plain"
                  aria-label={`Edit plan for ${child.fullName}`}
                >
                  Edit plan
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};
