import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TeacherChildDTO } from '@ppdk/database';
import { ChildAvatar } from './ChildAvatar';
import { errorMessage, fetchChildren } from './teacherApi';
import './teacher.css';
import './class-list.css';

/**
 * The teacher's class, with a way into each child's learning plan.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const TeacherDashboardPage: React.FC = () => {
  const [children, setChildren] = useState<TeacherChildDTO[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    fetchChildren()
      .then(setChildren)
      .catch((err) => setError(errorMessage(err, 'load your class')));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="ta-page">
      <h1 className="pk-title">My class</h1>
      <p className="ta-lead">Choose a child to set their activities, levels and settings.</p>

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
              <Link
                to={`/teacher/children/${child.userId}/plan`}
                className="pk-block pk-btn pk-btn--teal"
                aria-label={`Edit plan for ${child.fullName}`}
              >
                Edit plan
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};
