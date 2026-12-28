import React from 'react';
import './progress-chart.css';

export interface ProgressBar {
  id: string;
  label: string;
  /** Null means there is nothing to measure yet, which is not the same as zero. */
  value: number | null;
  /** Extra line under the label, for example "4 activities". */
  note?: string;
}

interface Props {
  title: string;
  bars: ProgressBar[];
  /** The value that fills the whole width. Left out, the largest value does. */
  max?: number;
  unit?: string;
  emptyText?: string;
}

/**
 * Horizontal bars for the teacher's pages. Every value is written out, so it reads without colour.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const ProgressChart: React.FC<Props> = ({
  title,
  bars,
  max,
  unit = '',
  emptyText = 'Not started',
}) => {
  const full = max ?? Math.max(1, ...bars.map((bar) => bar.value ?? 0));
  return (
    <figure className="chart">
      <figcaption className="pk-title">{title}</figcaption>
      <ul>
        {bars.map(({ id, label, value, note }) => (
          <li key={id}>
            <span className="chart__label">
              {label}
              {note && <small>{note}</small>}
            </span>
            <span className="chart__plot">
              {value !== null && value > 0 && (
                <span
                  className="chart__bar"
                  style={{ '--share': Math.min(1, value / full) } as React.CSSProperties}
                />
              )}
              <span className={value === null ? 'chart__empty' : 'chart__value'}>
                {value === null ? emptyText : `${value}${unit}`}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
};
