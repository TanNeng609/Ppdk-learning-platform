// Static curriculum. Keep this module independent of React, the DOM and storage.
export const packs = {
  animals: ['cat', 'bird', 'dog', 'fish', 'fox', 'frog'],
  fruit: ['apple', 'banana', 'pear', 'grapes', 'mango', 'orange'],
};
export const levels: string[][] = [
  ['Picture match', 'Find the picture', 'picture'],
  ['Word hunt', 'Pick its name', 'book'],
  ['First letter', 'Find the first letter', 'az'],
  ['Missing letter', 'Fill the gap', 'puzzle'],
  ['Build a word', 'Tap letters in order', 'tiles'],
  ['Mystery clues', 'Solve each riddle', 'mystery'],
];
const clues: Record<string, string> = {
  cat: 'I have whiskers and say meow.',
  bird: 'I have a beak and two wings.',
  dog: 'I wag my tail and say woof.',
  fish: 'I have fins and swim underwater.',
  fox: 'My bushy orange tail has a white tip.',
  frog: 'I hop by the pond and say ribbit.',
  apple: 'I am red and crunchy. I grow on a tree.',
  banana: 'I am yellow and curved like a smile.',
  pear: 'I have green skin and a wide bottom.',
  grapes: 'We are small, purple and grow in a bunch.',
  mango: 'I am golden with one big flat seed.',
  orange: 'My name is a colour. I have juicy slices.',
};
const gaps: Record<string, number> = {
  cat: 1,
  bird: 2,
  dog: 1,
  fish: 1,
  fox: 1,
  frog: 2,
  apple: 2,
  banana: 2,
  pear: 1,
  grapes: 3,
  mango: 2,
  orange: 3,
};
export type Pack = keyof typeof packs;
export type GardenSubmission = {
  level: number;
  answers: Array<{ key: string; first: string; hint: boolean }>;
};
export const validLesson = (pack: string, level: number) =>
  typeof pack === 'string' &&
  Object.hasOwn(packs, pack) &&
  Number.isInteger(level) &&
  level >= 1 &&
  level <= levels.length;

function shuffle(items: string[] | string, random: () => number) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}

export function question(
  pack: Pack,
  level: number,
  key: string,
  random = Math.random,
  intro = false,
) {
  if (!validLesson(pack, level) || !packs[pack].includes(key)) throw Error('Unknown lesson');
  const word = key.toUpperCase();
  const title = key[0].toUpperCase() + key.slice(1);
  let gap = -1;
  let answer = key;
  let spoken = 'Find the ' + key + '.';
  let choices = packs[pack].filter((x) => x !== key);
  if (level === 2) spoken = 'Which word says ' + key + '?';
  if (level === 3 || level === 4) {
    gap = level === 3 ? 0 : gaps[key];
    answer = word[gap];
    const alphabet = 'AEIOU'.includes(answer) ? 'AEIOU' : 'BCDFGHJKLMNPRSTVW';
    choices = [...alphabet].filter((c) => c !== answer);
    spoken =
      level === 3
        ? 'What is the first letter of ' + key + '?'
        : 'Which letter is missing from ' + key + '?';
  }
  if (level === 5) {
    answer = word;
    spoken = 'Spell ' + key + '. Tap the letters in order.';
  }
  if (level === 6) spoken = clues[key] + ' What am I?';
  if (level === 5) {
    choices = shuffle(word, random);
    if (choices.join('') === word) choices.push(choices.shift()!);
  } else {
    choices = shuffle([answer, ...shuffle(choices, random).slice(0, 2)], random);
    if (intro && level === 1) {
      if (key === 'cat') choices = ['dog', 'cat', 'bird'];
      if (key === 'apple') choices = ['banana', 'apple', 'grapes'];
    }
  }
  return { key, word, title, choices, gap, spoken, answer, clue: clues[key] };
}

export function makeRound(pack: Pack, level: number, replay = false, random = Math.random) {
  if (!validLesson(pack, level)) throw Error('Unknown lesson');
  let order = packs[pack];
  if (replay || level > 1) order = shuffle(order, random);
  return order.map((key, i) => question(pack, level, key, random, !replay && !i));
}

// One record per completed prompt. A guided success still earns the lesson sticker.
// A hint or a wrong first attempt does not become a first-try success on retry.
export function evaluateGarden(
  { pack, level }: { pack: Pack; level: number },
  submission: GardenSubmission,
) {
  const fail = { correct: false, accuracy: 0 };
  if (
    !validLesson(pack, level) ||
    submission?.level !== level ||
    !Array.isArray(submission?.answers)
  )
    return fail;
  const seen = new Set();
  let firsts = 0;
  const words = packs[pack];
  if (submission.answers.length !== words.length) return fail;
  for (const item of submission.answers) {
    if (
      !words.includes(item?.key) ||
      seen.has(item.key) ||
      typeof item.hint !== 'boolean' ||
      typeof item.first !== 'string'
    )
      return fail;
    seen.add(item.key);
    const expected = question(pack, level, item.key, () => 0.5).answer;
    if (item.first === expected && !item.hint) firsts++;
  }
  return { correct: firsts === words.length, accuracy: Math.round((100 * firsts) / words.length) };
}
