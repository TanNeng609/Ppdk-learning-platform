import { inflateSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { ChildAnalyticsDTO } from '@ppdk/database';
import { createApp } from '../../../app';
import { securityConfig } from '../../../config/securityConfig';
import { AnalyticsService } from '../analyticsService';
import { createChildReportPdf } from '../childReportPdf';

const child: ChildAnalyticsDTO = {
  userId: 'child-1',
  fullName: 'Adam',
  avatarIconUrl: 'cat.svg',
  attempts: 12,
  stars: 31,
  averageAccuracy: 87,
  timeSec: 3900,
  lastActiveAt: '2026-12-20T18:30:00.000Z',
  skills: [
    { type: 'LITERACY', attempts: 12, stars: 31, averageAccuracy: 87, timeSec: 3900 },
    { type: 'SHAPE_MATCHING', attempts: 0, stars: 0, averageAccuracy: null, timeSec: 0 },
  ],
  recentAttempts: [
    {
      id: 'attempt-1',
      activityTitle: 'Match the Cat',
      accuracyScore: 64,
      durationSec: 41,
      starsEarned: 2,
      completedAt: '2026-12-20T18:30:00.000Z',
    },
  ],
  badges: [
    {
      badgeId: 'b1',
      badgeTitle: 'Bright Learner',
      badgeGraphicUrl: 'b.svg',
      unlockedAt: '2026-12-19T01:00:00.000Z',
    },
  ],
};

/** Reads the words back out of the PDF: each line of text is stored as hex inside [ ] TJ. */
function readText(pdf: Buffer): string {
  const raw = pdf.toString('latin1');
  const pages = [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].flatMap(([, data]) => {
    try {
      return inflateSync(Buffer.from(data, 'latin1')).toString('latin1');
    } catch {
      return [];
    }
  });
  return [...pages.join('\n').matchAll(/\[(.*?)\] TJ/g)]
    .map(([, line]) =>
      [...line.matchAll(/<([0-9a-f]*)>/g)]
        .map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1'))
        .join(''),
    )
    .join('\n');
}

describe('Child report PDF', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints the child's totals, skills, activities and badges", async () => {
    const lines = readText(await createChildReportPdf(child, 'Cikgu Aisyah')).split('\n');
    expect(lines).toEqual(
      expect.arrayContaining([
        "Adam's progress report",
        'Teacher: Cikgu Aisyah',
        '31',
        '12',
        '87%',
        '1 h 5 min',
        'Words & Matching',
        'Shape Matching',
        'Not started',
        'Match the Cat',
        '64%',
        '41 sec',
        'Bright Learner',
      ]),
    );
    // 18:30 UTC is already the next morning in Malaysia
    expect(lines.join('\n')).toMatch(/Last activity: 21 Dec 2026, 02:30/);
  });

  it('says so when the child has not started', async () => {
    const text = readText(
      await createChildReportPdf(
        {
          ...child,
          attempts: 0,
          averageAccuracy: null,
          lastActiveAt: null,
          recentAttempts: [],
          badges: [],
        },
        'T',
      ),
    );
    expect(text).toContain('Last activity: Not yet');
    expect(text).toContain('No results');
    expect(text).toContain('Adam has not finished an activity yet.');
    expect(text).toContain('No badges yet.');
  });

  it('continues on more pages without losing rows', async () => {
    const badges = Array.from({ length: 40 }, (_, i) => ({
      ...child.badges[0],
      badgeId: `b${i}`,
      badgeTitle: `Badge ${i}.`,
    }));
    const text = readText(await createChildReportPdf({ ...child, badges }, 'T'));
    for (const { badgeTitle } of badges) expect(text).toContain(badgeTitle);
    const footers = text.match(/Page \d+ of \d+/g)!;
    expect(footers.length).toBeGreaterThan(1);
    expect(footers).toEqual(footers.map((_, i) => `Page ${i + 1} of ${footers.length}`));
  });

  describe('route', () => {
    const app = createApp();
    const get = (id: string, role: 'TEACHER' | 'CHILD' = 'TEACHER') =>
      request(app)
        .get(`/api/teacher/reports/children/${id}.pdf`)
        .set(
          'Authorization',
          `Bearer ${jwt.sign({ sub: 'teacher-1', role, fullName: 'T' }, securityConfig.jwtSecret)}`,
        );

    it('sends the PDF as a download that is not cached', async () => {
      const getChild = vi.spyOn(AnalyticsService.prototype, 'getChild').mockResolvedValue(child);
      const res = await get('child-1').buffer();
      expect(getChild).toHaveBeenCalledWith('teacher-1', 'child-1');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toContain('attachment');
      expect(res.headers['cache-control']).toBe('no-store');
      expect((res.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    });

    it("answers 404 for another teacher's child, 403 for a child and 401 without a login", async () => {
      vi.spyOn(AnalyticsService.prototype, 'getChild').mockResolvedValue(null);
      expect((await get('child-9')).status).toBe(404);
      expect((await get('child-1', 'CHILD')).status).toBe(403);
      expect((await request(app).get('/api/teacher/reports/children/child-1.pdf')).status).toBe(
        401,
      );
    });
  });
});
