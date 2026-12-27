// Original inline vector illustrations. No web assets or icon packages.
const paths: Record<string, string> = {
  sound: '<path d="M3 10v6h5l6 5V5l-6 5zm15-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  muted: '<path d="M3 10v6h5l6 5V5l-6 5zm15 0 6 6m0-6-6 6"/>',
  levels:
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="15" y="3" width="8" height="8" rx="2"/><rect x="3" y="15" width="8" height="8" rx="2"/><rect x="15" y="15" width="8" height="8" rx="2"/>',
  hint: '<path fill="#ffda62" d="M10 18c0-4-5-4-5-10a8 8 0 0 1 16 0c0 6-5 6-5 10Z" transform="translate(0 2)"/><path d="M11 23h4m-2-3v-7m-3-2 3 2 3-2"/>',
  next: '<path d="M3 13h19m-8-8 8 8-8 8"/>',
  check: '<path stroke-width="3.3" d="m4 13 6 6L22 6"/>',
  back: '<path d="M23 13H4m8-8-8 8 8 8"/>',
  close: '<path d="m6 6 14 14m0-14L6 20"/>',
  replay: '<path d="M5 12a9 9 0 1 1 2 8M5 4v8h8"/>',
  settings:
    '<g fill="none"><path d="M3 8h4m6 0h10M3 18h10m6 0h4"/><circle cx="10" cy="8" r="3"/><circle cx="16" cy="18" r="3"/></g>',
  paw: '<g stroke="none" fill="currentColor"><ellipse cx="5" cy="10" rx="2.8" ry="3.8" transform="rotate(-21 5 10)"/><ellipse cx="10" cy="5" rx="2.8" ry="3.8"/><ellipse cx="17" cy="5" rx="2.8" ry="3.8"/><ellipse cx="22" cy="10" rx="2.8" ry="3.8" transform="rotate(21 22 10)"/><path d="M13 10q4 0 8 7 3 8-5 6-3-1.6-6 0-9 2-5-6 4-7 8-7"/></g>',
  apple:
    '<g fill="currentColor" stroke="none"><path d="M13 8C4 4-1 13 6 22q2 3 6 2h2q5 1 7-3c6-11 0-16-8-13"/><path d="M13 7q0-7 9-6-1 6-9 6M12 7Q4 5 7 1q5 0 5 6"/></g>',
  star: '<path fill="#ffca43" stroke="#ce7c15" stroke-width="1.5" d="M11.5 3Q13 0 14.5 3l2.4 5.2 5.6.7q3.5.4 1 3L19.3 16l1 6q.4 3-2.5 1.4L13 20.8l-5 2.6Q5 25 5.6 22l1-6-4.1-4.2q-2.6-2.4 1-3L9 8Z"/><path stroke="#fff0a1" d="M10 11l2-4"/>',
  picture:
    '<rect x="2" y="4" width="22" height="18" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 20 6-5 3 2 5-5 6 6"/>',
  book: '<path d="M13 7Q7 3 2 5v15q6-2 11 2 5-4 11-2V5Q18 3 13 7v15"/>',
  az: '<path d="m2 19 6-14 6 14M4 14h8m5-4h7l-7 9h7"/>',
  puzzle:
    '<path d="M3 10V6h7a3.5 3.5 0 1 1 6 0h5v6a3.5 3.5 0 1 1 0 6v5h-6a3.5 3.5 0 1 0-6 0H3V17a3.5 3.5 0 0 0 0-7Z"/>',
  tiles:
    '<rect x="2" y="14" width="10" height="10" rx="2"/><rect x="14" y="14" width="10" height="10" rx="2"/><rect x="8" y="2" width="10" height="10" rx="2"/>',
  mystery:
    '<circle cx="11" cy="11" r="8"/><path d="m17 17 7 7M8.8 9a2.3 2.3 0 1 1 4.6 0c0 2-2.4 1.5-2.4 3m0 3h.01"/>',
  tap: '<path d="M7 15V5a2 2 0 0 1 4 0v8-3a2 2 0 0 1 4 0v3-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0q0 10-5 11H11c-3-1-6-5-9-9q-1-4 3-2l2 2Z"/>',
};
export function icon(name: string) {
  return (
    '<svg class="icon" aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] +
    '</svg>'
  );
}
const path = (d: string, fill: string) => '<path fill="' + fill + '" d="' + d + '"/>';
const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string) =>
  '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>';
const line = (d: string, stroke: string, width = 4) =>
  '<path fill="none" stroke="' +
  stroke +
  '" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
  width +
  '" d="' +
  d +
  '"/>';
const group = (t: string, inside: string) => '<g transform="' + t + '">' + inside + '</g>';
const mirror = (s: string) => s + group('translate(240) scale(-1 1)', s);
const ink = '#422d35',
  white = '#fffef5',
  cream = '#fff1cc';
function face(x: number, y: number, s = 1, kind = 'fruit') {
  const eyes = mirror(
    ellipse(89, 100, 8.5, 11, ink) +
      ellipse(86, 96, 3.1, 3.7, 'white') +
      ellipse(75, 116, 11.5, 6.5, '#ff9086'),
  );
  const mouth =
    kind === 'fruit'
      ? line('M111 111q9 12 18 0', ink, 4)
      : (kind === 'dog'
          ? path('M107 121q2 28 13 26t14-26', '#ec6978') + line('M120 128v8', '#b95567', 2)
          : '') +
        path('M120 122q-6 10-16 2 5 15 16 7 11 8 16-7-10 8-16-2', ink) +
        line('M120 116v6m-16 2q9 9 16-2 7 11 16 2', ink, 3) +
        (kind === 'cat'
          ? path('M114 113q6-3 12 0 2 3-6 7-8-4-6-7', ink)
          : ellipse(120, 113, 12, 8, ink) + ellipse(116, 110, 4, 2, '#92767a'));
  return group(
    'translate(' + x + ' ' + y + ') scale(' + s + ') translate(-120 -100)',
    eyes + mouth,
  );
}
const shine = (d: string, w = 8) => line(d, '#ffffffa6', w);
function pawSet(color: string, outline: string) {
  return mirror(
    ellipse(90, 172, 23, 13, outline) +
      ellipse(90, 169, 22, 13, color) +
      line('M82 175v4m12-5v5', outline, 2),
  );
}
const animals: Record<string, () => string> = {
  cat: () =>
    line('M155 163q48 11 48-35t17-35', '#e78129', 23) +
    line('M157 159q43 9 43-30t18-38', '#ffb343', 19) +
    line('M203 109l12 6m-14 9 10 4', '#e98530', 6) +
    ellipse(120, 137, 55, 44, '#f29934') +
    ellipse(120, 151, 35, 30, cream) +
    mirror(
      path('M50 87Q42 10 55 9q19 1 52 39Z', '#fb9b37') +
        path('M59 67q-6-39 0-43 8 0 31 27Z', '#ff9685'),
    ) +
    path('M120 30C71 30 42 62 43 104 44 173 196 173 197 104 198 62 169 30 120 30', '#ffad47') +
    mirror(
      path('M44 88q35 6 28 11-11 4-29 0m2 9q32-3 27 3-4 5-23 10M94 34q9 28 15 24t-2-27', '#e47a28'),
    ) +
    path('M113 30q7 49 14 0', '#e47a28') +
    path('M52 122q34 2 50-27 19-36 36 0 16 29 50 27-15 31-68 31t-68-31', cream) +
    mirror(line('M62 113l-30-6m32 15-26 7', '#9d5429', 3)) +
    face(120, 93, 1.05, 'cat') +
    pawSet(cream, '#eda15c'),
  dog: () =>
    line('M162 164q37 7 39-25', '#bc6035', 18) +
    ellipse(120, 140, 54, 43, '#c6753a') +
    ellipse(120, 150, 38, 30, '#ffe9bf') +
    path('M120 28Q52 26 46 98c-5 66 152 74 148 0q-5-72-74-70', '#f5ad54') +
    path('M63 130q40-22 45-66 3-26 12-26t11 26q3 44 46 66c-21 29-93 29-114 0', white) +
    mirror(
      path('M88 36Q40 20 20 81q-11 40 16 43c30-1 22-61 52-88', '#934125') +
        path('M82 35Q38 23 22 77q-8 24 4 32c20 15 26-49 56-74', '#b75b30') +
        shine('M34 77q5-17 16-24', 5),
    ) +
    ellipse(120, 122, 36, 24, white) +
    face(120, 94, 1.08, 'dog') +
    pawSet(white, '#dfad72'),
  bird: () =>
    mirror(line('M101 153v24l-14 4m13-3 7 4', '#d47723', 7)) +
    path('M169 120q53-25 48-5t-18 22q25 1 10 13t-46 2', '#3484c4') +
    path('M105 40Q74 6 102 11q15 4 23 21 13-33 26-15 8 10-14 24', '#409ddb') +
    path('M115 29Q43 30 43 103q2 67 79 65 72-1 73-65-3-72-80-74', '#52b9eb') +
    path('M56 126q29-53 83-20 14 12 24 48-76 36-107-28', '#f4fcff') +
    path('M161 99q21-19 38 7 33 50-25 35-32-16-13-42', '#2786cc') +
    path('M160 94q20-13 37 4 24 29-13 28-42-5-24-32', '#379bdf') +
    ellipse(76, 79, 8, 10, ink) +
    ellipse(127, 79, 8, 10, ink) +
    ellipse(74, 75, 3, 3, white) +
    ellipse(125, 75, 3, 3, white) +
    ellipse(64, 94, 10, 6, '#ff9c9a') +
    ellipse(140, 94, 10, 6, '#ff9c9a') +
    path('M85 100Q99 86 117 100Q103 127 85 100', '#ef8224') +
    path('M83 99q20-23 36 0-13 9-36 0', '#ffca43') +
    shine('M68 58q10-12 24-14', 6),
  fish: () =>
    path('M81 65Q39 6 103 27l40 34M84 145q-7 52 33 18l15-17', '#f38728') +
    path('M150 103q76-89 72-25l-5 25c23 76-33 38-67 0', '#fb8c33') +
    path('M169 103q37-35 50-35l-3 35 5 35q-23-7-52-35', '#ffbf4c') +
    ellipse(106, 104, 88, 61, '#ff9332') +
    path('M82 45Q27 100 84 163l23 2Q62 94 111 43M147 50q-35 60 4 106l19-11q-30-43 0-83', cream) +
    ellipse(60, 104, 42, 50, '#ff9f43') +
    ellipse(50, 90, 11, 13, ink) +
    ellipse(47, 85, 4, 4, white) +
    ellipse(69, 109, 11, 6, '#ff7864') +
    line('M23 116q14 10 22-4', ink, 4) +
    path('M95 112q61-8 29 27-17 14-29-27', '#ed732e') +
    shine('M50 70q7-8 20-12', 6),
  fox: () =>
    path('M107 177Q222 200 218 107q-48 4-68 26Z', '#eb682b') +
    path('M183 115q17-6 35-8 0 28-11 45l-7-17-7 6Z', cream) +
    ellipse(120, 139, 49, 43, '#f68027') +
    ellipse(120, 148, 31, 33, cream) +
    mirror(
      path('M49 95Q33 30 52 9q25 1 55 39Z', '#df5b22') +
        path('M58 80Q46 38 56 23q26 13 37 39Z', '#683934'),
    ) +
    path('M30 104Q56 34 120 34t90 70q-90 94-180 0', '#ff8531') +
    mirror(
      path('M30 104q65-22 90 28v18q-40-5-90-46', white) +
        ellipse(87, 88, 8, 10, ink) +
        ellipse(85, 84, 3, 3, white) +
        ellipse(76, 104, 11, 6, '#ff957d'),
    ) +
    ellipse(120, 128, 12, 8, ink) +
    pawSet('#684039', '#4c3036'),
  frog: () =>
    mirror(ellipse(54, 153, 31, 23, '#50ad62') + ellipse(86, 170, 35, 12, '#79cb5b')) +
    ellipse(120, 140, 57, 43, '#66bf55') +
    ellipse(120, 150, 42, 35, '#e0f098') +
    mirror(ellipse(76, 63, 37, 40, '#71c85c')) +
    ellipse(120, 95, 89, 52, '#7ed75b') +
    mirror(
      ellipse(76, 62, 26, 27, white) +
        ellipse(81, 65, 13, 15, ink) +
        ellipse(78, 60, 5, 5, white) +
        ellipse(58, 99, 14, 7, '#ff9992') +
        ellipse(113, 86, 3, 4, '#399452'),
    ) +
    path('M78 100q42 15 84 0-38 69-84 0', ink) +
    path('M98 122q22-17 44 1-21 21-44-1', '#ef8081') +
    pawSet('#8edb5c', '#53b05e'),
};
const stalk = line('M119 63q-2-29-15-42', '#835125', 8);
const leaf =
  path('M120 45q0-35 52-36-6 36-52 36', '#51ab59') + line('M122 43q14-16 33-24', '#307e48', 3);
const fruit: Record<string, () => string> = {
  apple: () =>
    stalk +
    leaf +
    path('M120 47C12 10 35 213 120 174 205 213 228 10 120 47', '#e63e48') +
    path('M120 48C35 16 30 145 96 161Q172 189 185 109 189 22 120 48', '#ff5a51') +
    shine('M68 93q3-23 18-26', 10) +
    ellipse(64, 108, 4, 5, '#ffaba4') +
    face(120, 109, 1.07),
  pear: () =>
    stalk +
    leaf +
    path(
      'M120 38C80 38 96 71 65 102 24 162 72 193 120 180 213 194 191 124 169 98 144 74 157 38 120 38',
      '#85bd31',
    ) +
    path(
      'M120 38C86 36 96 72 65 101 13 182 157 198 171 142 181 108 147 96 142 59Q135 36 120 38',
      '#b5dc46',
    ) +
    shine('M106 57Q101 72 86 95', 8) +
    face(119, 123, 0.98),
  mango: () =>
    leaf +
    path('M123 35Q184 38 178 112 169 191 64 176 33 173 53 151q12-16 14-61 4-53 56-55', '#ef8c17') +
    path('M123 35Q179 34 170 105 158 168 67 167q-21-1-9-22 9-13 9-57 2-53 56-53', '#ffbd2c') +
    path('M71 75Q83 8 149 42q11 6 13 16-38-14-91 17', '#ff8950') +
    shine('M83 80q4-15 19-20', 7) +
    face(117, 111, 0.86),
  orange: () =>
    stalk +
    leaf +
    ellipse(120, 111, 74, 70, '#f38b22') +
    ellipse(115, 105, 68, 64, '#ffaf2d') +
    shine('M65 97q2-15 18-27', 9) +
    [0, 1, 2, 3, 4, 5]
      .map((i) => ellipse(107 + i * 9, 59 + (i % 2) * 5, 2, 2, '#ea8a20'))
      .join('') +
    face(120, 112, 1.06),
  banana: () =>
    path('M35 137q108 0 124-97l-3-16 18-6 5 19c60 105-81 192-151 115Z', '#e7931d') +
    path('M35 135q108 0 124-97l-3-16 18-6 5 19q12 140-151 115Z', '#ffce36') +
    path('M35 135q90-8 121-85-4 69-117 96Z', '#ffe775') +
    line('M31 139l-1 12m128-129 15-5', '#805139', 10) +
    group('rotate(-24 130 120)', face(129, 111, 0.76)) +
    shine('M168 56q-1 14-7 22', 6),
  grapes: () =>
    stalk +
    leaf +
    [
      [120, 159],
      [94, 133],
      [146, 133],
      [72, 105],
      [120, 105],
      [168, 105],
      [93, 74],
      [146, 74],
    ]
      .map(
        ([x, y]) =>
          ellipse(x, y, 31, 29, '#7146af') +
          ellipse(x, y - 4, 29, 26, '#9965da') +
          shine('M' + (x - 17) + ' ' + (y - 10) + 'q4-7 11-8', 5),
      )
      .join('') +
    face(120, 106, 0.83),
};
export function art(word: string) {
  const draw = animals[word] || fruit[word];
  return (
    '<svg class="art" viewBox="0 0 240 200" aria-hidden="true">' +
    ellipse(120, 181, 78, 8, '#3752431a') +
    draw() +
    '</svg>'
  );
}
export function logo() {
  return (
    '<svg viewBox="0 0 78 82" aria-hidden="true">' +
    path('M38 36C27 39 6 31 4 8Q34 4 38 36', '#61bc5d') +
    path('M38 38Q39 1 75 4 70 35 38 38', '#189d6b') +
    line('M38 43q-2-16-18-23m19 17 19-19', '#19625a', 4) +
    ellipse(38, 55, 30, 24, '#f5a72d') +
    ellipse(38, 52, 30, 23, '#ffcf49') +
    face(38, 52, 0.36) +
    '</svg>'
  );
}
export function bee() {
  return (
    '<svg viewBox="0 0 136 110" aria-hidden="true"><g transform="rotate(-13 70 60)">' +
    ellipse(41, 36, 17, 26, '#fff') +
    ellipse(24, 53, 18, 14, '#ecfaff') +
    line('M76 44Q77 22 63 20m29 23q9-16 18-13', '#553c2a', 3) +
    ellipse(63, 19, 4, 4, ink) +
    ellipse(110, 29, 4, 4, ink) +
    path('M24 67 7 73l18 5Z', ink) +
    ellipse(65, 68, 46, 32, '#f8a719') +
    ellipse(66, 65, 45, 31, '#ffd452') +
    path('M39 41q-7 35 12 57l13 1q-18-38-12-63m-29 19q-3 15 14 38l-11-7q-11-14-3-31', ink) +
    face(85, 62, 0.51) +
    '</g></svg>'
  );
}
function plant(x: number, y: number, s: number, dir = 1) {
  return group(
    'translate(' + x + ' ' + y + ') scale(' + s * dir + ' ' + s + ')',
    path('M0 0Q7-137 75-164Q97-62 0 0', '#5dcc89') +
      path('M0 0Q-115-43-87-152Q-6-111 0 0', '#26a877') +
      path('M0 0Q-149 0-151-78Q-66-79 0 0', '#71d078') +
      path('M0 0Q-4-98-25-198Q70-112 0 0', '#24946b') +
      line('M-3-3Q2-67-12-144M-5-3Q-46-51-63-107M0-5Q31-98 54-117', '#1b8064', 5),
  );
}
function flower(x: number, y: number, s: number, c: string) {
  return group(
    'translate(' + x + ' ' + y + ') scale(' + s + ')',
    line('M0 0Q-6 29 5 53', '#349d5d', 4) +
      path('M-1 34Q-26 33-21 18Q-1 18-1 34M1 40Q9 20 25 26Q19 43 1 40', '#449f55') +
      [0, 72, 144, 216, 288]
        .map((a) => group('rotate(' + a + ')', ellipse(0, -12, 8.5, 10, c)))
        .join('') +
      ellipse(0, 0, 8, 8, '#ffba33'),
  );
}
const cloud = path(
  'M0 44Q4 9 46 20Q76-24 112 13Q153-4 165 31Q191 23 205 47Q152 61 0 53',
  '#ffffffb8',
);
export function scene() {
  return (
    '<div aria-hidden="true" class="scene"><svg viewBox="0 0 1440 900" preserveAspectRatio="none">' +
    group('translate(-14 170) scale(1.12)', cloud) +
    group('translate(277 120) scale(.65)', cloud) +
    group('translate(1244 240) scale(1.3)', cloud) +
    group('translate(1000 134) scale(.76)', cloud) +
    path('M0 589q174-313 545-91l600 47q200-126 295-98v453H0', '#b8e9b4') +
    path('M0 546Q218 441 454 633L1145 613Q1391 425 1440 521V900H0', '#96ddaa') +
    path('M0 565q328-75 659 143Q1114 515 1440 595V900H0', '#7bd2a0') +
    path('M0 587Q279 590 697 743Q1066 592 1440 618V900H0', '#c0e990') +
    path('M0 663Q277 626 734 798Q1062 693 1440 682V900H0', '#a5df83') +
    path('M0 735Q142 665 505 765T1440 715V900H0', '#91d687') +
    Array.from({ length: 51 }, (_, i) =>
      group(
        'translate(' +
          ((i * 277) % 1450) +
          ' ' +
          (690 + ((87 * i) % 200)) +
          ') scale(' +
          ((i % 3) + 1) / 3 +
          ')',
        path('M0 0q-4-16-11-17Q1-18 4-8q5-19 12-14Q9-10 9 0', '#63b878') +
          ellipse(25, 8, 3, 3, '#f8ffbf'),
      ),
    ).join('') +
    path(
      'M0 684q47-37 92 34 35-20 93 65 87-13 135 48 114-36 194 69H0M1440 659q-64-5-84 69-88-52-156 39-30 39-59 42-111-25-181 91h480',
      '#52bd87',
    ) +
    plant(80, 810, 1.25) +
    plant(1400, 792, 1.18, -1) +
    plant(212, 914, 1.15, -1) +
    plant(1235, 901, 1.1) +
    plant(15, 955, 1.47, -1) +
    plant(1460, 930, 1.38) +
    flower(68, 718, 1.44, '#ffe16b') +
    flower(139, 831, 1.2, '#ffae8c') +
    flower(241, 869, 0.9, white) +
    flower(329, 817, 0.66, '#fff3d9') +
    flower(1251, 835, 1.1, white) +
    flower(1368, 724, 1.45, '#ffaf97') +
    flower(1431, 838, 1.2, '#ffd449') +
    flower(1170, 875, 0.97, '#ffdd65') +
    '</svg><div class="buzz"><svg viewBox="0 0 82 56"><path d="M-5 51Q51 60 37 37C23 18 9 50 44 40Q69 33 70 1" stroke="#497e8d" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="5 7" fill="none"/></svg>' +
    bee() +
    '</div>' +
    '<svg class="sun" viewBox="0 0 100 100">' +
    Array.from({ length: 12 }, (_, i) =>
      group('rotate(' + 30 * i + ' 50 50)', line('M50 5v6', '#ffc64b', 5)),
    ).join('') +
    ellipse(50, 50, 31, 31, '#ffdb63') +
    face(50, 50, 0.38) +
    '</svg></div>'
  );
}
