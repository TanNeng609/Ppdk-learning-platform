import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  LearningActivityDTO,
  LearningPlanDTO,
  PlanAssignmentDTO,
  SensoryPreference,
  TeacherChildDTO,
} from '@ppdk/database';
import { getFriendlyActivityTypeName } from '../child-arena/ChildBoardPage';
import { mediaUrl } from '../utils/mediaUrl';
import { ChildAvatar } from './ChildAvatar';
import { errorMessage, fetchActivities, fetchChildren, savePlan } from './teacherApi';
import './teacher.css';
import './plan-editor.css';

const LEVELS = [1, 2, 3];

const SETTINGS: Array<{ key: keyof SensoryPreference; label: string; help: string }> = [
  { key: 'soundOn', label: 'Sound', help: 'Spoken instructions and reward sounds' },
  { key: 'reducedMotion', label: 'Calm Mode', help: 'Less movement on the screen' },
];

/**
 * UC5: choose one child's activities, levels, and sound and motion settings.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const PlanEditorPage: React.FC = () => {
  const { id } = useParams();
  const [child, setChild] = useState<TeacherChildDTO | null>(null);
  const [activities, setActivities] = useState<LearningActivityDTO[]>([]);
  const [plan, setPlan] = useState<LearningPlanDTO | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'changed' | 'saving' | 'saved'>(
    'loading',
  );
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError('');
    Promise.all([fetchChildren(), fetchActivities()])
      .then(([children, allActivities]) => {
        if (!active) return;
        const found = children.find((item) => item.userId === id);
        if (!found) {
          setError('This child is not in your class.');
          return;
        }
        setChild(found);
        setActivities(allActivities);
        setPlan({ assignments: found.assignments, sensoryPref: found.sensoryPref });
        setStatus('ready');
      })
      .catch((err) => active && setError(errorMessage(err, 'load the plan')));
    return () => {
      active = false;
    };
  }, [id]);

  const change = (next: Partial<LearningPlanDTO>) => {
    setPlan((current) => current && { ...current, ...next });
    setStatus('changed');
  };

  const save = async () => {
    if (!child || !plan) return;
    setStatus('saving');
    setError('');
    try {
      setPlan(await savePlan(child.userId, plan));
      setStatus('saved');
    } catch (err) {
      setError(errorMessage(err, 'save the plan'));
      setStatus('changed');
    }
  };

  const back = (
    <Link to="/teacher" className="pk-pill">
      ← Back to class
    </Link>
  );

  if (!child || !plan) {
    return (
      <main className="ta-page">
        {back}
        {error ? (
          <p role="alert" className="pk-alert">
            {error}
          </p>
        ) : (
          <p role="status">Loading the plan...</p>
        )}
      </main>
    );
  }

  const { assignments, sensoryPref } = plan;
  const saving = status === 'saving';
  const setAssignment = (activityId: string, item: PlanAssignmentDTO | null) => {
    const others = assignments.filter((a) => a.activityId !== activityId);
    change({ assignments: item ? [...others, item] : others });
  };

  return (
    <main className="ta-page">
      {back}
      <div className="plan__child">
        <ChildAvatar avatarIconUrl={child.avatarIconUrl} />
        <div>
          <h1 className="pk-title">{child.fullName}&apos;s learning plan</h1>
          <p className="ta-lead">
            {assignments.length} of {activities.length} activities chosen
          </p>
        </div>
      </div>

      {[...new Set(activities.map((activity) => activity.type))].map((type) => (
        <fieldset key={type} className="ta-card plan__section" disabled={saving}>
          <legend className="pk-title">{getFriendlyActivityTypeName(type)}</legend>
          {activities
            .filter((activity) => activity.type === type)
            .map((activity) => {
              const chosen = assignments.find((a) => a.activityId === activity.id);
              const level = chosen?.difficultyLevel ?? activity.difficultyLevel;
              return (
                <div key={activity.id} className="plan__row">
                  <label className="plan__pick">
                    <input
                      type="checkbox"
                      checked={Boolean(chosen)}
                      onChange={(e) =>
                        setAssignment(
                          activity.id,
                          e.target.checked
                            ? { activityId: activity.id, difficultyLevel: level }
                            : null,
                        )
                      }
                    />
                    <img src={mediaUrl(activity.visualAssetUrl)} alt="" />
                    {activity.title}
                  </label>
                  <select
                    className="plan__level"
                    aria-label={`Level for ${activity.title}`}
                    value={level}
                    disabled={!chosen}
                    onChange={(e) =>
                      setAssignment(activity.id, {
                        activityId: activity.id,
                        difficultyLevel: Number(e.target.value),
                      })
                    }
                  >
                    {LEVELS.map((n) => (
                      <option key={n} value={n}>
                        Level {n}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
        </fieldset>
      ))}

      <fieldset className="ta-card plan__section" disabled={saving}>
        <legend className="pk-title">Sound and movement</legend>
        {SETTINGS.map(({ key, label, help }) => (
          <div key={key} className="plan__row">
            <label className="plan__pick">
              <input
                type="checkbox"
                checked={sensoryPref[key]}
                onChange={(e) =>
                  change({ sensoryPref: { ...sensoryPref, [key]: e.target.checked } })
                }
              />
              <span>
                {label}
                <small>{help}</small>
              </span>
            </label>
          </div>
        ))}
        <p className="ta-lead" style={{ margin: 0 }}>
          If {child.fullName} changes these on the learning board, that choice stays until log out.
        </p>
      </fieldset>

      {error && (
        <p role="alert" className="pk-alert">
          {error}
        </p>
      )}
      <div className="ta-card plan__save">
        <p role="status">
          {status === 'saved' && 'Plan saved. It shows the next time the board opens.'}
          {status === 'changed' && 'You have changes that are not saved yet.'}
          {status === 'ready' && 'No changes yet.'}
          {saving && 'Saving...'}
        </p>
        <button
          type="button"
          className="pk-block pk-btn pk-btn--teal"
          disabled={status !== 'changed'}
          onClick={() => void save()}
        >
          Save plan
        </button>
      </div>
    </main>
  );
};
