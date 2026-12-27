import { validLesson, packs, levels, evaluateGarden, makeRound } from './rounds';
import { icon, art, logo, scene } from './art';

import type { Pack, GardenSubmission } from './rounds';
type AudioPlayer = {
  speak(text: string): boolean | void;
  chime(): void | Promise<void>;
  stop?(): void;
  dispose?(): void;
};
type GardenOptions = {
  lesson?: { pack: Pack; level: number };
  audio: AudioPlayer;
  soundOn?: boolean;
  reducedMotion?: boolean;
  autoSpeak?: boolean;
  rememberPractice?: boolean;
  progressKey?: string;
  onAnswer?(submission: GardenSubmission): void;
  onSettings?(pref: { soundOn: boolean; reducedMotion: boolean }): void;
};
type PromptState = {
  used: number[];
  first: string | null;
  hint: boolean;
  wrong: number | null;
  solved: boolean;
};
type Round = PromptState & {
  questions: ReturnType<typeof makeRound>;
  index: number;
  finished?: boolean;
  steps: Array<GardenSubmission['answers'][number] & { expected: string }>;
};
const titles = { animals: 'Animals', fruit: 'Fruit' };
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
const tick = icon('check');
function freshPrompt(): PromptState {
  return { used: [], first: null, hint: false, wrong: null, solved: false };
}
function quiet(run: () => unknown) {
  try {
    Promise.resolve(run()).catch(() => {});
  } catch {
    /* Audio is always optional. */
  }
}
// One assigned theme per card. Completing any of its six levels submits one answer. Only the host writes attempts.
// Free practice can visit any of the 12 lessons. No network or account access.
export function mountGarden(host: HTMLElement, style: string, options: GardenOptions) {
  const assigned = Boolean(options.lesson);
  let pack = options.lesson?.pack ?? 'animals';
  let level = options.lesson?.level ?? 1;
  if (!validLesson(pack, level)) throw Error('Unknown Word Garden activity');
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const sound = options.audio;
  let soundOn = options.soundOn ?? true;
  let reduced =
    options.reducedMotion ?? !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let view = assigned ? 'levels' : 'game';
  let closed = false;
  let started = !assigned;
  let audioTip = false;
  let focusPrevious: string | null = null;
  let priorView = 'game';
  const rounds = new Map<string, Round>();
  const id = () => pack + '-' + level;
  let best: Record<string, number> = {};
  const savedKey = assigned ? options.progressKey : 'wg-practice-v1';
  const storage = () => (assigned ? window.localStorage : window.sessionStorage);
  if (savedKey && (assigned || options.rememberPractice)) {
    try {
      const b = JSON.parse(storage().getItem(savedKey) || '{}');
      if (b && typeof b === 'object' && !Array.isArray(b)) best = b;
    } catch {
      /* Works even when browser storage is disabled. */
    }
  }
  const earned = (k: string) => Number.isInteger(best[k]) && best[k] >= 0 && best[k] <= 6;
  // Stickers are a local collection, separate from saved PPDK stars.
  const availablePacks = assigned ? [pack] : (Object.keys(packs) as Pack[]);
  const stickerCount = () =>
    availablePacks.flatMap((p) => levels.map((_, i) => p + '-' + (i + 1))).filter(earned).length;
  function lesson(replay = false) {
    const key = id();
    if (!rounds.has(key) || replay)
      rounds.set(key, {
        questions: makeRound(pack, level, replay || earned(key)),
        index: 0,
        steps: [],
        ...freshPrompt(),
      });
    return rounds.get(key)!;
  }
  let r = lesson();
  const q = () => r.questions[r.index];
  const target = () => (level === 5 ? q().word[r.used.length] : q().answer);
  const hintPhrases = () => {
    const item = q();
    if (level === 5) return 'Tap ' + target() + ' next.';
    if (level === 3 || level === 4) return 'Choose ' + target() + ' for ' + item.key + '.';
    if (level === 2) return 'Look for ' + item.word + '.';
    return 'Tap ' + item.key.toUpperCase() + '.';
  };
  // Render only fixed curriculum strings and original vectors. Never interpolate API text.
  root.innerHTML =
    '<style>' +
    style +
    '</style><div class="wg">' +
    scene() +
    '<div class="frame"><header></header><main></main></div><div class="sr" role="status" aria-live="polite" aria-atomic="true"></div></div>';
  const outer = root.querySelector<HTMLElement>('.wg')!,
    header = root.querySelector('header')!,
    main = root.querySelector('main')!,
    status = root.querySelector('[role=status]')!;
  if (assigned) outer.classList.add('embedded');
  const announce = (text: string) => {
    status.textContent = text;
  };
  function stop() {
    quiet(() => sound.stop?.());
  }
  function say(text: string, user = false) {
    if (!soundOn || closed) return;
    let supported = false;
    try {
      supported = sound.speak(text) !== false;
    } catch {
      /* Includes unavailable voices. */
    }
    if (!supported && user && !r.solved) {
      audioTip = true;
      feedback();
      announce('Voice unavailable. You can play using the pictures and words.');
    }
  }
  function btn(action: string, body: string, label: string, cls = '', extra = '') {
    return (
      '<button type="button" data-act="' +
      action +
      '" class="' +
      cls +
      '" aria-label="' +
      label +
      '" ' +
      extra +
      '>' +
      body +
      '</button>'
    );
  }
  function headerView() {
    const themes = (Object.keys(packs) as Pack[])
      .map((k) =>
        btn(
          'pack-' + k,
          icon(k === 'animals' ? 'paw' : 'apple') + titles[k],
          titles[k],
          'theme',
          'aria-pressed="' + (k === pack) + '"',
        ),
      )
      .join('');
    const audio = btn(
      'sound',
      icon(soundOn ? 'sound' : 'muted'),
      soundOn ? 'Mute sound' : 'Turn sound on',
      'circle',
      'aria-pressed="' + soundOn + '"',
    );
    const settings = btn('settings', icon('settings'), 'Settings', 'circle');
    const brand = '<div class="brand">' + logo() + '<b>Word <span>Garden</span></b></div>';
    if (assigned) {
      header.innerHTML =
        brand +
        '<span class="tag">' +
        icon(pack === 'animals' ? 'paw' : 'apple') +
        titles[pack] +
        '</span><div class="tools">' +
        btn(
          'stickers',
          icon('star') + '<b>' + stickerCount() + '/6</b>',
          'Sticker book, ' + stickerCount() + ' of 6',
          'score',
        ) +
        audio +
        settings +
        '</div>';
    } else {
      header.innerHTML =
        brand +
        '<nav aria-label="Word sets">' +
        themes +
        '</nav><div class="tools">' +
        btn(
          'stickers',
          icon('star') + '<b>' + stickerCount() + '/12</b>',
          'Sticker book, ' + stickerCount() + ' of 12',
          'score',
        ) +
        audio +
        settings +
        '</div>';
    }
  }
  function questionTop() {
    const progress = r.questions
      .map(
        (_, i) =>
          '<i class="' +
          (r.index > i || (r.index === i && r.solved) ? 'done' : r.index === i ? 'current' : '') +
          '"></i>',
      )
      .join('');
    const left = btn(
      'levels',
      icon('levels') + 'Level ' + level,
      'Choose level, current level ' + level,
      'level',
    );
    return (
      '<div class="qtop">' +
      left +
      '<div class="progress" role="img" aria-label="Question ' +
      (r.index + 1) +
      ' of 6"><div>' +
      progress +
      '</div><b>' +
      (r.index + 1) +
      ' / 6</b></div>' +
      btn('hint', icon('hint') + 'Hint', 'Show a hint', 'hint', r.solved ? 'disabled' : '') +
      '</div>'
    );
  }
  function questionView() {
    const item = q();
    const choicePictures = level === 1 || level === 6;
    let prompt,
      focus = '';
    if (level === 1) prompt = 'Find the <em>' + item.word + '</em>';
    if (level === 6) prompt = item.clue;
    if (!choicePictures) {
      prompt = levels[level - 1][1];
      const slots = [...item.word]
        .map((char, i) => {
          const show = level === 5 ? i < r.used.length : i !== item.gap || r.solved;
          const next = !show && (level !== 5 || i === r.used.length);
          return (
            '<span class="slot ' +
            (next ? 'gap' : show ? 'filled' : '') +
            '">' +
            (show ? char : next ? '?' : '') +
            '</span>'
          );
        })
        .join('');
      focus =
        '<div class="focus-art"><span class="sr">' +
        item.title +
        '</span>' +
        art(item.key) +
        (level === 2 ? '' : '<div class="slots" aria-label="Word puzzle">' + slots + '</div>') +
        '</div>';
    }
    const heading =
      '<div class="instruction"><h1 tabindex="-1" id="prompt">' +
      prompt +
      '</h1>' +
      btn('listen', icon('sound'), 'Listen to the question', 'listen', soundOn ? '' : 'disabled') +
      '</div>';
    const grid = item.choices
      .map((choice, i) => {
        const isUsed = r.used.includes(i);
        const showHint = !!(r.hint && !r.solved && target() === choice && !isUsed);
        const yes = choice === item.answer && r.solved;
        const cls =
          'choice col' +
          i +
          (isUsed ? ' used' : '') +
          (yes ? ' yes' : '') +
          (r.wrong === i ? ' retry' : '') +
          (showHint ? ' guide' : '');
        const body = choicePictures
          ? art(choice) + (level === 1 || r.solved ? '<b>' + upper(choice) + '</b>' : '')
          : '<b>' + choice.toUpperCase() + '</b>';
        const tag =
          yes || isUsed
            ? '<i class="check">' + tick + '</i>'
            : showHint
              ? '<i class="shine">' + icon('star') + '</i>'
              : '';
        const label =
          (choicePictures ? upper(choice) : choice.toUpperCase()) +
          (showHint ? ', hint' : '') +
          (yes ? ' correct' : '');
        return btn('pick-' + i, body + tag, label, cls, isUsed || r.solved ? 'disabled' : '');
      })
      .join('');
    main.innerHTML =
      questionTop() +
      heading +
      focus +
      '<div class="choices ' +
      (choicePictures ? 'pictures' : level === 2 ? 'words' : level === 5 ? 'spell' : 'letters') +
      '">' +
      grid +
      '</div><div class="feedback"></div>';
    feedback();
  }
  function feedback() {
    const el = main.querySelector('.feedback');
    if (!el) return;
    if (r.solved) {
      const last = r.index === 5;
      const phrases = [
        'Great match!',
        'You found it!',
        'Nice work!',
        'Well done!',
        'You did it!',
        'Great job!',
      ];
      el.innerHTML =
        '<strong>' +
        tick +
        phrases[r.index] +
        '</strong>' +
        btn(
          last ? 'finish' : 'next',
          (last ? 'Finish' : 'Next') + icon('next'),
          last ? 'Finish level' : 'Next question',
          'primary',
        );
    } else if (audioTip) el.textContent = 'Voice unavailable. Follow the pictures and words.';
    else if (r.hint) el.innerHTML = icon('hint') + '<b>' + hintPhrases() + '</b>';
    else if (r.wrong !== null) el.innerHTML = '<b>Try again. You can use a hint!</b>';
    else if (level === 5 && r.used.length) el.innerHTML = '<b>Keep going!</b>';
    else
      el.innerHTML =
        icon('tap') +
        '<span>' +
        [
          'Tap a picture',
          'Tap a word',
          'Tap a letter',
          'Tap a letter',
          'Tap a letter',
          'Tap a picture',
        ][level - 1] +
        '</span>';
  }
  function subheader(title: string, back = 'game') {
    return (
      '<div class="subhead">' +
      btn(back, icon('back'), 'Back to game', 'circle') +
      '<h1 tabindex="-1" id="prompt">' +
      title +
      '</h1><i></i></div>'
    );
  }
  function levelsView() {
    const items = levels
      .map(([title, _, pic], i) => {
        const key = pack + '-' + (i + 1);
        return btn(
          'level-' + (i + 1),
          '<span class="symbol">' +
            icon(pic) +
            '</span><small>Level ' +
            (i + 1) +
            '</small><b>' +
            title +
            '</b>' +
            (earned(key) ? '<i class="badge">' + icon('star') + '</i>' : ''),
          'Level ' + (i + 1) + ', ' + title + (earned(key) ? ', complete' : ''),
          'lesson l' + i + (level === i + 1 ? ' active' : ''),
        );
      })
      .join('');
    main.innerHTML =
      (assigned && !started
        ? '<h1 tabindex="-1" id="prompt">Choose a level</h1>'
        : subheader(titles[pack])) +
      '<div class="levelgrid">' +
      items +
      '</div>';
  }
  function stickerView() {
    const rows = availablePacks
      .map(
        (p) =>
          '<h2>' +
          titles[p] +
          '</h2><div class="stickergrid">' +
          packs[p]
            .map((w, i) => {
              const key = p + '-' + (i + 1),
                done = earned(key);
              return btn(
                'visit-' + key,
                (done ? art(w) : icon('star')) +
                  '<small>' +
                  (done ? upper(w) : 'Level ' + (i + 1)) +
                  '</small>',
                titles[p] +
                  ' level ' +
                  (i + 1) +
                  (done ? ', ' + w + ', best ' + best[key] + ' of 6' : ' sticker to collect'),
                'sticker' + (done ? ' earned' : ''),
              );
            })
            .join('') +
          '</div>',
      )
      .join('');
    main.innerHTML =
      subheader('My stickers') +
      '<p>' +
      (stickerCount() === 6 * availablePacks.length
        ? 'All collected! Tap a sticker to play again.'
        : 'Finish a level to grow your collection.') +
      '</p>' +
      rows;
  }
  function settingsView() {
    main.innerHTML =
      subheader('Settings') +
      '<div class="settings">' +
      btn(
        'sound',
        '<b>' +
          icon(soundOn ? 'sound' : 'muted') +
          'Sound</b><span>' +
          (soundOn ? 'On' : 'Off') +
          '</span>',
        'Sound',
        'setting',
        'aria-pressed="' + soundOn + '"',
      ) +
      btn(
        'motion',
        '<b>' +
          icon('settings') +
          'Reduced motion</b><span>' +
          (reduced ? 'On' : 'Off') +
          '</span>',
        'Reduced motion',
        'setting',
        'aria-pressed="' + reduced + '"',
      ) +
      '<p>Use the speaker to hear a question. You can play without sound, too.</p>' +
      btn('game', 'Done' + tick, 'Done', 'primary') +
      '</div>';
  }
  function resultView() {
    const count = r.steps.filter((s) => !s.hint && s.first === s.expected).length;
    const key = packs[pack][level - 1];
    const headline = assigned ? 'Level complete!' : upper(key) + ' sticker earned!';
    const repeat = btn('replay', icon('replay') + 'Play again', 'Play again', 'level');
    const more = btn(
      level === 6 ? 'stickers' : 'advance',
      level === 6 ? 'My stickers' + icon('star') : 'Next level' + icon('next'),
      level === 6 ? 'My stickers' : 'Next level',
      'primary',
    );
    main.innerHTML =
      '<div class="finish"><div class="rosette">' +
      art(key) +
      '</div><h1 tabindex="-1" id="prompt">' +
      headline +
      '</h1><p>You finished all 6 words!</p><p class="summary">' +
      count +
      ' on your first try' +
      (count === 6 ? '' : ' · ' + (6 - count) + ' with practice') +
      '</p>' +
      (assigned ? '' : '<div class="actions">' + repeat + more + '</div>') +
      '</div>';
  }
  function draw(focus = '') {
    outer.classList.toggle('still', reduced);
    main.className = view === 'game' && r.finished ? 'result' : view;
    main.dataset.mode = String(level);
    headerView();
    if (view === 'settings') settingsView();
    else if (view === 'levels') levelsView();
    else if (view === 'stickers') stickerView();
    else if (r.finished) resultView();
    else questionView();
    if (focus) {
      const match =
        focus === 'heading'
          ? main.querySelector('#prompt')
          : main.querySelector('[data-act="' + focus + '"]:not(:disabled)') ||
            root.querySelector('[data-act="' + focus + '"]:not(:disabled)');
      if (match instanceof HTMLElement) match.focus({ preventScroll: true });
    }
  }
  function select(p: Pack, n: number, redo = false) {
    if (assigned && (p !== pack || r.finished)) return;
    stop();
    started = true;
    pack = p;
    level = n;
    view = 'game';
    audioTip = false;
    r = lesson(redo || rounds.get(id())?.finished);
    draw('heading');
    if (!r.solved) say(q().spoken);
  }
  function pick(i: number, keyboard: boolean) {
    if (view !== 'game' || r.solved || r.finished || r.used.includes(i)) return;
    const item = q(),
      chosen = item.choices[i];
    if (!chosen) return;
    audioTip = false;
    if (chosen !== target()) {
      if (r.first === null)
        r.first = level === 5 ? item.word.slice(0, r.used.length) + chosen : chosen;
      r.wrong = i;
      draw(keyboard ? 'pick-' + i : '');
      announce(r.hint ? hintPhrases() : 'Try again. You can use a hint.');
      return;
    }
    r.wrong = null;
    if (level === 5) {
      r.used.push(i);
      if (r.used.length < item.word.length) {
        const next = item.choices.findIndex((_, k) => !r.used.includes(k));
        draw(keyboard ? 'pick-' + next : '');
        announce(
          'Keep going. ' +
            item.word.slice(0, r.used.length).split('').join(' ') +
            (r.hint ? ' ' + hintPhrases() : ''),
        );
        return;
      }
    }
    r.solved = true;
    r.steps.push({
      key: item.key,
      first: r.first ?? item.answer,
      expected: item.answer,
      hint: r.hint,
    });
    if (soundOn) {
      stop();
      quiet(() => sound.chime());
    }
    draw(keyboard ? (r.index === 5 ? 'finish' : 'next') : '');
    announce(
      'Great work! ' + item.title + '. ' + (r.index === 5 ? 'Finish level.' : 'Next question.'),
    );
  }
  function finish() {
    if (!r.solved || r.index !== 5 || r.finished) return;
    r.finished = true;
    stop();
    const answers = r.steps.map(({ key, first, hint }) => ({ key, first, hint }));
    const submission = { level, answers };
    const score = evaluateGarden({ pack, level }, submission);
    best[id()] = Math.max(earned(id()) ? best[id()] : 0, Math.round((score.accuracy * 6) / 100));
    if (savedKey && (assigned || options.rememberPractice))
      try {
        storage().setItem(savedKey, JSON.stringify(best));
      } catch {
        /* session only */
      }
    draw('heading');
    announce('Well done. All six words complete!');
    if (assigned) options.onAnswer?.(submission);
  }
  function action(name: string, keyboard = false) {
    if (closed) return;
    if (name.startsWith('pick-')) return pick(Number(name.slice(5)), keyboard);
    if (name === 'sound' || name === 'motion') {
      if (name === 'sound') {
        soundOn = !soundOn;
        if (!soundOn) stop();
      } else reduced = !reduced;
      audioTip = false;
      draw(keyboard ? name : '');
      quiet(() => options.onSettings?.({ soundOn, reducedMotion: reduced }));
      if (soundOn && name === 'sound' && view === 'game' && !r.finished && !r.solved)
        say(q().spoken, true);
      return;
    }
    if (['settings', 'levels', 'stickers', 'game'].includes(name)) {
      if (assigned && r.finished) return;
      stop();
      if (name === 'game' || name === view) {
        view = view === 'levels' ? 'game' : priorView;
        draw(keyboard && focusPrevious ? focusPrevious : 'heading');
        return;
      }
      if (view === 'levels' || view === 'game') priorView = view;
      focusPrevious = name;
      view = name;
      draw('heading');
      return;
    }
    if (name.startsWith('pack-')) {
      const next = name.slice(5) as Pack;
      if (view === 'levels') {
        pack = next;
        level = 1;
        r = lesson();
        stop();
        draw('heading');
        return;
      }
      if (pack === next && view === 'game') return;
      return select(next, 1);
    }
    if (name.startsWith('level-')) return select(pack, Number(name.slice(6)));
    if (name.startsWith('visit-')) {
      const [, p, n] = name.split('-');
      return select(p as Pack, Number(n));
    }
    if (name === 'replay') return select(pack, level, true);
    if (name === 'advance') return select(pack, level + 1);
    if (view !== 'game' || r.finished) return;
    if (name === 'listen') {
      say(q().spoken, true);
      return;
    }
    if (name === 'hint' && !r.solved) {
      r.hint = true;
      audioTip = false;
      r.wrong = null;
      const idx = q().choices.findIndex((c, i) => c === target() && !r.used.includes(i));
      draw(keyboard ? 'pick-' + idx : '');
      announce(hintPhrases());
      say(hintPhrases());
      return;
    }
    if (name === 'next' && r.solved && r.index < 5) {
      Object.assign(r, freshPrompt());
      r.index++;
      audioTip = false;
      draw('heading');
      say(q().spoken);
      return;
    }
    if (name === 'finish') finish();
  }
  function click(event: Event) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-act]');
    if (button && !button.disabled && button.isConnected)
      action(button.dataset.act!, event instanceof MouseEvent && event.detail === 0);
  }
  function keydown(e: Event) {
    if (!(e instanceof KeyboardEvent)) return;
    if (e.key === 'Escape' && view !== 'game' && !(view === 'levels' && !started)) {
      action('game', true);
      return;
    }
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      view !== 'game' ||
      r.solved ||
      r.finished ||
      level < 3 ||
      level > 5 ||
      !/^[a-zA-Z]$/.test(e.key)
    )
      return;
    const i = q().choices.findIndex((c, i) => c === e.key.toUpperCase() && !r.used.includes(i));
    if (i !== -1) {
      e.preventDefault();
      pick(i, true);
    }
  }
  root.addEventListener('click', click);
  root.addEventListener('keydown', keydown);
  draw();
  // Initial speech needs a user gesture on some browsers. Replay is always visible.
  if (options.autoSpeak && !assigned) say(q().spoken);
  return () => {
    closed = true;
    root.removeEventListener('click', click);
    root.removeEventListener('keydown', keydown);
    quiet(() => (sound.dispose ? sound.dispose() : sound.stop?.()));
    root.replaceChildren();
  };
}
