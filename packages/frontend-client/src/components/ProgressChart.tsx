import React from 'react';

/**
 * Progress chart placeholder for Teacher Dashboard.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export const ProgressChart: React.FC<{ title?: string }> = ({ title = 'Child Progress' }) => {
  return (
    <div style={{ padding: '16px', border: '1px solid #cbd5e1', borderRadius: '12px' }}>
      <strong>{title}</strong>
      <p style={{ color: '#64748b', margin: '8px 0 0' }}>Chart component to be implemented by NHS.</p>
    </div>
  );
};
