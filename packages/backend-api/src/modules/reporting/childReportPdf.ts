import PDFDocument from 'pdfkit';
import { ChildAnalyticsDTO } from '@ppdk/database';

const INK = '#2e2a27';
const INK_SOFT = '#6b6258';
const LINE = '#e8ddd0';
const TEAL = '#2d8a7b';
const MARGIN = 48;

/** The same skill names as on the teacher's pages. */
const SKILL_NAMES: Record<string, string> = {
  LITERACY: 'Words & Matching',
  NUMERACY: 'Counting & Numbers',
  SOCIAL: 'Feelings & Habits',
};

/** A type added later still gets a readable name, for example SHAPE_MATCHING: "Shape Matching". */
function skillName(type: string): string {
  const words = type.toLowerCase().split('_');
  return (
    SKILL_NAMES[type] ?? words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  );
}

/** "45 sec", "12 min" or "1 h 5 min", as on the teacher's pages. */
function formatTime(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} sec`;
  const minutes = Math.round(totalSec / 60);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`;
}

/** Malaysian time, wherever the server runs. */
function formatWhen(when: string | Date): string {
  return new Date(when).toLocaleString('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** The PDF's built-in font only has Western letters, so anything else shows as "?". */
function printable(text: string): string {
  return text.replace(/[^\x20-\x7e\xa0-\xff‘’“”–—]/g, '?');
}

interface Column {
  label: string;
  width: number;
  align?: 'left' | 'right';
}

/** A number draws a bar out of 100 with the value beside it. */
type Cell = string | { percent: number };

/**
 * Draws a child's progress report (UC7) and returns the finished PDF.
 * The numbers come from AnalyticsService, so they match the child's page.
 * Owner: Numaan Hussain Suhaff (NHS)
 */
export function createChildReportPdf(
  child: ChildAnalyticsDTO,
  teacherName: string,
  createdAt: Date = new Date(),
): Promise<Buffer> {
  const name = printable(child.fullName);
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGIN,
    bufferPages: true,
    lang: 'en-GB',
    displayTitle: true,
    info: { Title: `${name}'s progress report`, Author: 'PPDK Learning', CreationDate: createdAt },
  });
  const finished = new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const width = doc.page.width - MARGIN * 2;
  const bottom = doc.page.height - MARGIN - 20;
  const line = (y: number) =>
    doc
      .moveTo(MARGIN, y)
      .lineTo(MARGIN + width, y)
      .lineWidth(1)
      .stroke(LINE);

  /** Starts a section, on a new page if there is no room for a few rows under the heading. */
  const heading = (text: string) => {
    if (doc.y + 110 > bottom) doc.addPage();
    else doc.y += 20;
    doc.font('Helvetica-Bold').fontSize(14).fillColor(INK).text(text, MARGIN, doc.y);
    doc.y += 8;
  };

  const paragraph = (text: string) =>
    doc.font('Helvetica').fontSize(10.5).fillColor(INK).text(text, MARGIN, doc.y, { width });

  const row = (columns: Column[], cells: Cell[], isHeader = false) => {
    doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(isHeader ? 9.5 : 10.5);
    const height = Math.max(
      ...cells.map((cell, i) =>
        doc.heightOfString(typeof cell === 'string' ? cell : '100%', {
          width: columns[i].width - 12,
        }),
      ),
    );
    if (doc.y + height + 10 > bottom) {
      doc.addPage();
      if (!isHeader) {
        row(
          columns,
          columns.map((column) => column.label),
          true,
        );
        doc.font('Helvetica').fontSize(10.5);
      }
    }
    const y = doc.y + 5;
    let x = MARGIN;
    cells.forEach((cell, i) => {
      const { width: columnWidth, align } = columns[i];
      if (typeof cell === 'string') {
        doc
          .fillColor(isHeader ? INK_SOFT : INK)
          .text(cell, x, y, { width: columnWidth - 12, align });
      } else {
        const full = columnWidth - 60;
        doc.rect(x, y, full, 9).fill(LINE);
        if (cell.percent > 0) doc.rect(x, y, (full * cell.percent) / 100, 9).fill(TEAL);
        doc.fillColor(INK).text(`${cell.percent}%`, x + full + 8, y, { lineBreak: false });
      }
      x += columnWidth;
    });
    doc.y = y + height + 5;
    line(doc.y);
  };

  const table = (columns: Column[], rows: Cell[][]) => {
    row(
      columns,
      columns.map((column) => column.label),
      true,
    );
    rows.forEach((cells) => row(columns, cells));
  };

  doc.font('Helvetica-Bold').fontSize(10).fillColor(TEAL).text('PPDK Learning');
  doc.y += 4;
  doc.fontSize(24).fillColor(INK).text(`${name}'s progress report`, { width });
  doc.y += 6;
  doc
    .font('Helvetica')
    .fontSize(10.5)
    .fillColor(INK_SOFT)
    .text(`Teacher: ${printable(teacherName)}`)
    .text(`Last activity: ${child.lastActiveAt ? formatWhen(child.lastActiveAt) : 'Not yet'}`)
    .text(`Report made: ${formatWhen(createdAt)}`);
  doc.y += 16;

  const totals = [
    ['Stars', String(child.stars)],
    ['Times played', String(child.attempts)],
    [
      'Average accuracy',
      child.averageAccuracy === null ? 'No results' : `${child.averageAccuracy}%`,
    ],
    ['Learning time', formatTime(child.timeSec)],
  ];
  const top = doc.y;
  line(top);
  totals.forEach(([label, value], i) => {
    const x = MARGIN + (width / totals.length) * i;
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(INK_SOFT)
      .text(label, x, top + 12);
    doc
      .font('Helvetica-Bold')
      .fontSize(17)
      .fillColor(INK)
      .text(value, x, top + 27);
  });
  doc.y = top + 58;
  line(doc.y);

  heading('Results by skill');
  table(
    [
      { label: 'Skill', width: 135 },
      { label: 'Average accuracy', width: 174 },
      { label: 'Times played', width: 80, align: 'right' },
      { label: 'Stars', width: 45, align: 'right' },
      { label: 'Time', width: 65, align: 'right' },
    ],
    child.skills.map((skill) => [
      printable(skillName(skill.type)),
      skill.averageAccuracy === null ? 'Not started' : { percent: skill.averageAccuracy },
      String(skill.attempts),
      String(skill.stars),
      formatTime(skill.timeSec),
    ]),
  );

  heading('Latest activities');
  if (child.recentAttempts.length === 0) {
    paragraph(`${name} has not finished an activity yet.`);
  } else {
    table(
      [
        { label: 'Activity', width: 180 },
        { label: 'Finished', width: 139 },
        { label: 'Accuracy', width: 70, align: 'right' },
        { label: 'Stars', width: 45, align: 'right' },
        { label: 'Time', width: 65, align: 'right' },
      ],
      child.recentAttempts.map((attempt) => [
        printable(attempt.activityTitle),
        formatWhen(attempt.completedAt),
        `${attempt.accuracyScore}%`,
        String(attempt.starsEarned),
        formatTime(attempt.durationSec),
      ]),
    );
  }

  heading('Badges');
  if (child.badges.length === 0) {
    paragraph('No badges yet.');
  } else {
    table(
      [
        { label: 'Badge', width: 180 },
        { label: 'Earned', width: 319 },
      ],
      child.badges.map((badge) => [printable(badge.badgeTitle), formatWhen(badge.unlockedAt)]),
    );
  }

  const { count } = doc.bufferedPageRange();
  for (let page = 0; page < count; page++) {
    doc.switchToPage(page);
    // Text below the bottom margin would otherwise start another page.
    doc.page.margins.bottom = 0;
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(INK_SOFT)
      .text(`Page ${page + 1} of ${count}. Times are in Malaysian time.`, MARGIN, bottom + 20, {
        width,
        lineBreak: false,
      });
  }

  doc.end();
  return finished;
}
