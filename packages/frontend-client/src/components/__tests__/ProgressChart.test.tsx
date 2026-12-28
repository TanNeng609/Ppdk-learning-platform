import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ProgressChart } from '../ProgressChart';

describe('ProgressChart', () => {
  const bars = [
    { id: 'a', label: 'Words', value: 80 },
    { id: 'b', label: 'Numbers', value: 0 },
    { id: 'c', label: 'Feelings', value: null },
  ];

  it('writes every value and keeps "nothing yet" apart from zero', () => {
    const html = renderToStaticMarkup(
      <ProgressChart title="Accuracy" bars={bars} max={100} unit="%" />,
    );
    expect(html).toContain('80%');
    expect(html).toContain('>0%<');
    expect(html).toContain('Not started');
    expect(html.match(/chart__bar/g)).toHaveLength(1);
    expect(html).toContain('--share:0.8');
  });

  it('uses the largest value as the full width when no maximum is given', () => {
    expect(renderToStaticMarkup(<ProgressChart title="Stars" bars={bars} />)).toContain(
      '--share:1',
    );
  });
});
