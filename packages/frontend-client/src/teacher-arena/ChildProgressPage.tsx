import React, { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getFriendlyActivityTypeName } from '../child-arena/ChildBoardPage';
import { ProgressChart } from '../components/ProgressChart';
import { mediaUrl } from '../utils/mediaUrl';
import { ChildAvatar } from './ChildAvatar';
import { countOf, formatAccuracy, formatTime, formatWhen } from './format';
import { LiveNotice } from './LiveNotice';
import { downloadChildReport, errorMessage, fetchChildProgress } from './teacherApi';
import { useLiveUpdates } from './useLiveUpdates';
import { useLoad } from './useLoad';
import './teacher.css';
import './progress.css';

/**
 * UC6: one child's results by skill, latest activities and badges. UC7: the same as a PDF.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const ChildProgressPage: React.FC = () => {
  const { id = '' } = useParams();
  const load = useCallback(() => fetchChildProgress(id), [id]);
  const { data: child, error, reload } = useLoad(load, 'load the progress');
  const live = useLiveUpdates({ reload, childId: id });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const downloadReport = async (childName: string) => {
    setSaving(true);
    setSaveError('');
    try {
      await downloadChildReport(id, childName);
    } catch (err) {
      setSaveError(errorMessage(err, 'download the report'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="ta-page">
      <div className="ta-heading">
        <Link to="/teacher/progress" className="pk-pill">
          ← Back to class progress
        </Link>
        {child && (
          <div className="progress__actions">
            <button
              type="button"
              className="pk-pill"
              disabled={saving}
              onClick={() => void downloadReport(child.fullName)}
            >
              {saving ? 'Making the report...' : 'Download report (PDF)'}
            </button>
            <Link to={`/teacher/children/${child.userId}/plan`} className="pk-pill">
              Edit plan
            </Link>
          </div>
        )}
      </div>

      {saveError && (
        <p role="alert" className="pk-alert">
          {saveError}
        </p>
      )}

      {error && (
        <p role="alert" className="pk-alert">
          {error}{' '}
          <button type="button" className="pk-pill" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {!child && !error && <p role="status">Loading the progress...</p>}

      {child && (
        <>
          <div className="progress__child">
            <ChildAvatar avatarIconUrl={child.avatarIconUrl} />
            <div>
              <h1 className="pk-title">{child.fullName}&apos;s progress</h1>
              <p className="ta-lead">Last activity: {formatWhen(child.lastActiveAt)}</p>
            </div>
          </div>

          <LiveNotice {...live} />

          <dl className="progress__tiles">
            {[
              ['Stars', child.stars],
              ['Times played', child.attempts],
              ['Average accuracy', formatAccuracy(child.averageAccuracy)],
              ['Learning time', formatTime(child.timeSec)],
            ].map(([label, value]) => (
              <div key={label} className="ta-card">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <section className="ta-card progress__card">
            <ProgressChart
              title="Average accuracy by skill"
              max={100}
              unit="%"
              bars={child.skills.map((skill) => ({
                id: skill.type,
                label: getFriendlyActivityTypeName(skill.type),
                value: skill.averageAccuracy,
                note: skill.attempts
                  ? `Played ${countOf(skill.attempts, 'time', 'times')}, ${formatTime(skill.timeSec)}`
                  : undefined,
              }))}
            />
          </section>

          <section className="ta-card progress__card">
            <h2 className="pk-title">Latest activities</h2>
            {child.recentAttempts.length === 0 ? (
              <p>{child.fullName} has not finished an activity yet.</p>
            ) : (
              <div
                className="progress__scroll"
                tabIndex={0}
                role="region"
                aria-label="Latest activities"
              >
                <table className="progress__table">
                  <thead>
                    <tr>
                      <th scope="col">Activity</th>
                      <th scope="col">Finished</th>
                      <th scope="col" className="num">
                        Accuracy
                      </th>
                      <th scope="col" className="num">
                        Stars
                      </th>
                      <th scope="col" className="num">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {child.recentAttempts.map((attempt) => (
                      <tr key={attempt.id}>
                        <th scope="row">{attempt.activityTitle}</th>
                        <td>{formatWhen(attempt.completedAt)}</td>
                        <td className="num">{attempt.accuracyScore}%</td>
                        <td className="num">{attempt.starsEarned}</td>
                        <td className="num">{formatTime(attempt.durationSec)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="ta-card progress__card">
            <h2 className="pk-title">Badges</h2>
            {child.badges.length === 0 ? (
              <p>No badges yet.</p>
            ) : (
              <ul className="progress__badges">
                {child.badges.map((badge) => (
                  <li key={badge.badgeId}>
                    <img src={mediaUrl(badge.badgeGraphicUrl)} alt="" />
                    <span>
                      {badge.badgeTitle}
                      <small>{formatWhen(badge.unlockedAt)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
};
