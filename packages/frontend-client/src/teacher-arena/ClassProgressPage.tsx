import React from 'react';
import { Link } from 'react-router-dom';
import { ProgressChart } from '../components/ProgressChart';
import { formatAccuracy, formatTime, formatWhen } from './format';
import { LiveNotice } from './LiveNotice';
import { fetchClassProgress } from './teacherApi';
import { useLiveUpdates } from './useLiveUpdates';
import { useLoad } from './useLoad';
import './teacher.css';
import './progress.css';

/**
 * UC6: the whole class side by side.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const ClassProgressPage: React.FC = () => {
  const { data: children, error, reload } = useLoad(fetchClassProgress, 'load class progress');
  const live = useLiveUpdates({ reload });

  return (
    <main className="ta-page">
      <Link to="/teacher" className="pk-pill">
        ← Back to class
      </Link>
      <h1 className="pk-title" style={{ margin: '18px 0' }}>
        Class progress
      </h1>
      <LiveNotice {...live} />

      {error && (
        <p role="alert" className="pk-alert">
          {error}{' '}
          <button type="button" className="pk-pill" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {!children && !error && <p role="status">Loading class progress...</p>}
      {children?.length === 0 && (
        <p className="ta-card">There are no children in your class yet.</p>
      )}

      {children && children.length > 0 && (
        <>
          <section className="ta-card progress__card">
            <ProgressChart
              title="Stars earned"
              bars={children.map((child) => ({
                id: child.userId,
                label: child.fullName,
                value: child.attempts ? child.stars : null,
              }))}
            />
          </section>

          <section className="ta-card progress__card">
            <h2 className="pk-title">Details</h2>
            <div className="progress__scroll" tabIndex={0} role="region" aria-label="Class details">
              <table className="progress__table">
                <thead>
                  <tr>
                    <th scope="col">Child</th>
                    <th scope="col" className="num">
                      Stars
                    </th>
                    <th scope="col" className="num">
                      Times played
                    </th>
                    <th scope="col" className="num">
                      Average accuracy
                    </th>
                    <th scope="col" className="num">
                      Learning time
                    </th>
                    <th scope="col">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {children.map((child) => (
                    <tr key={child.userId}>
                      <th scope="row">
                        <Link to={`/teacher/children/${child.userId}/progress`}>
                          {child.fullName}
                        </Link>
                      </th>
                      <td className="num">{child.stars}</td>
                      <td className="num">{child.attempts}</td>
                      <td className="num">{formatAccuracy(child.averageAccuracy)}</td>
                      <td className="num">{formatTime(child.timeSec)}</td>
                      <td>{formatWhen(child.lastActiveAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
};
