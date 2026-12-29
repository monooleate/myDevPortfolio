import { useCallback, useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { createLife, parseRule, ruleText } from './life';
import { PATTERNS, RULES } from './patterns';
import { cellAt, createHistory, createPainter, drawChart, measure, wordCells } from './field';

// Colours of the page; the cells get theirs from field.js.
const THEME = '[--bg:#f3f8f6] [--alt:#e2eeea] [--panel:#ffffff] [--ink:#06231f] [--soft:#3f5a55] [--line:#7a968f] [--hot:#0a7f56] [--on-hot:#ffffff]'
  + ' dark:[--bg:#051318] dark:[--alt:#081c22] dark:[--panel:#0a2229] dark:[--ink:#ecf8f3] dark:[--soft:#a3bfba] dark:[--line:#47686a] dark:[--hot:#7be495] dark:[--on-hot:#051318]';
const WIKI = 'https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life';
const WORD_HOLD = 1600; // ms the word stays readable before it comes alive
const CELL = { min: 3, max: 20 };
const PACE = { min: 1, max: 60 };
const GUIDE = ['glGuideDraw', 'glGuideStamp', 'glGuideStep', 'glGuidePace', 'glGuideCell', 'glGuideRule'];

const WRAP = 'mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)]';
const PAD = 'py-[clamp(48px,8vw,96px)]';
const H2 = 'text-[clamp(26px,3.6vw,40px)] font-semibold leading-[1.05] tracking-tight text-balance';
const SOFT = 'mt-4 max-w-[62ch] text-(--soft)';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-(--ink)';
const PRESS = `cursor-pointer border border-(--line) font-medium text-(--ink) transition-colors hover:border-(--hot) ${FOCUS} aria-pressed:border-(--hot) aria-pressed:bg-(--hot) aria-pressed:text-(--on-hot)`;
const BTN = `${PRESS} min-h-11 rounded-full px-[18px]`;
const DIGIT = `${PRESS} h-11 w-full max-w-11 rounded-lg tabular-nums`;

const media = (query) => typeof window !== 'undefined' && window.matchMedia?.(query).matches;
const rich = {
  b: (chunks) => <strong className="font-semibold text-(--ink)">{chunks}</strong>,
  wiki: (chunks) => <a href={WIKI} target="_blank" rel="nofollow noopener noreferrer" className={`text-(--ink) underline underline-offset-[3px] ${FOCUS}`}>{chunks}</a>,
};

// The board lives outside React: the animation loop changes it many times a
// second, the controls only patch it.
function createSim() {
  const sim = {
    life: null, size: null, history: createHistory(), dark: false, word: '',
    carry: 0, wait: 0, drawing: false, changed: true, source: { kind: 'word' },
    ui: {
      play: !media('(prefers-reduced-motion: reduce)'),
      pace: 15,
      cell: media('(max-width: 640px)') ? 4 : 7,
      // on a touch screen a finger scrolls the page until drawing is switched on
      tool: media('(pointer: coarse)') ? null : 'draw',
      rule: parseRule('B3/S23'),
      pattern: null,
      preset: 'conway',
    },
  };
  /** A new board from the current source, or an empty one. */
  sim.seed = (source) => {
    sim.source = source;
    const { cols, rows } = sim.size;
    const life = createLife(cols, rows, sim.ui.rule);
    if (source.kind === 'word') life.place(wordCells(sim.word, cols * 0.84, rows * 0.62));
    if (source.kind === 'pattern') life.place(source.shape);
    if (source.kind === 'random') {
      const w = source.box || cols;
      const h = source.box || rows;
      const x0 = Math.floor((cols - w) / 2);
      const y0 = Math.floor((rows - h) / 2);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.random() < source.density) life.set(x0 + x, y0 + y, true);
    }
    sim.life = life;
    sim.history.clear();
    sim.history.push(0, life.population);
    sim.carry = 0;
    sim.wait = source.kind === 'word' ? WORD_HOLD : source.kind === 'pattern' ? 500 : 0;
    sim.changed = true;
  };
  sim.advance = () => {
    sim.life.advance();
    sim.history.push(sim.life.step, sim.life.population);
    sim.changed = true;
  };
  return sim;
}

// Live numbers, refreshed a few times a second without re-rendering the page.
function Live({ sim }) {
  const intl = useIntl();
  const [now, setNow] = useState({ step: 0, population: 0, period: 0 });
  useEffect(() => {
    const timer = setInterval(() => {
      const { step = 0, population = 0, period = 0 } = sim.life ?? {};
      setNow((p) => (p.step === step && p.population === population && p.period === period ? p : { step, population, period }));
    }, 200);
    return () => clearInterval(timer);
  }, [sim]);
  const state = !now.population ? 'glStateEmpty' : now.period === 1 ? 'glStateStill' : now.period ? 'glStatePeriod' : 'glStateBusy';
  const number = 'text-xl font-semibold text-(--ink) tabular-nums';
  return (
    <p className="mt-4 flex flex-wrap items-baseline gap-x-5 text-(--soft)">
      <span><FormattedMessage id="glStepNo" /> <strong className={number}>{intl.formatNumber(now.step)}</strong></span>
      <span><FormattedMessage id="glPopulation" /> <strong className={number}>{intl.formatNumber(now.population)}</strong></span>
      <span><FormattedMessage id={state} values={{ period: now.period }} /></span>
    </p>
  );
}

function Thumb({ shape }) {
  const w = Math.max(shape.w, 8); // small patterns keep a common cell size
  const h = Math.max(shape.h, 8);
  const [x0, y0] = [(w - shape.w) / 2, (h - shape.h) / 2];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="h-14 w-full">
      {shape.cells.map(([x, y]) => <rect key={`${x},${y}`} x={x0 + x + 0.06} y={y0 + y + 0.06} width="0.88" height="0.88" fill="currentColor" />)}
    </svg>
  );
}

// One rule as a picture: the middle cell with its neighbours, and what becomes of it.
const RULE_PICTURES = [
  { id: 1, around: [3], was: true, on: false },
  { id: 2, around: [0, 5], was: true, on: true },
  { id: 3, around: [0, 2, 3, 6, 7], was: true, on: false },
  { id: 4, around: [1, 3, 7], was: false, on: true },
];
const SPOTS = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
function RulePicture({ around, was, on }) {
  const cell = (x, y, alive, mid) => (
    <rect key={`${x},${y}`} x={x + 0.08} y={y + 0.08} width="0.84" height="0.84" rx="0.1"
      fill={alive ? '#06231f' : '#06231f1c'} stroke={mid ? '#06231f' : 'none'} strokeWidth="0.09" />
  );
  return (
    <svg viewBox="-0.1 -0.1 6.2 3.2" aria-hidden="true" className="w-full max-w-[230px]">
      {SPOTS.map(([x, y], i) => cell(x, y, around.includes(i)))}
      {cell(1, 1, was, true)}
      <path d="M3.5 1.5H4.55M4.2 1.12L4.6 1.5L4.2 1.88" fill="none" stroke="#06231f" strokeWidth="0.14" />
      {cell(5, 1, on, true)}
    </svg>
  );
}

export default function GameOfLife() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const fieldRef = useRef(null);
  const chartRef = useRef(null);
  const [sim] = useState(createSim);
  const [ui, setUi] = useState(sim.ui);
  const word = intl.formatMessage({ id: 'glWord' });

  const patch = useCallback((p) => {
    sim.ui = { ...sim.ui, ...p };
    sim.changed = true;
    setUi(sim.ui);
  }, [sim]);

  /** Fits the board to the canvas; keeps the cells unless nothing has happened yet. */
  const fit = useCallback(() => {
    const canvas = fieldRef.current;
    if (!canvas?.clientWidth) return;
    const size = measure(canvas, sim.ui.cell);
    const same = sim.life && size.cols === sim.life.cols && size.rows === sim.life.rows;
    sim.size = size;
    sim.changed = true;
    if (same) return;
    if (!sim.life || (sim.life.step === 0 && sim.source.kind !== 'own')) sim.seed(sim.source);
    else sim.life = sim.life.resized(size.cols, size.rows);
  }, [sim]);

  useEffect(() => {
    sim.dark = dark;
    sim.changed = true;
  }, [sim, dark]);

  // The word is drawn with the site's font, so it waits for it (not for long).
  useEffect(() => {
    let off = false;
    const start = () => {
      if (off) return;
      sim.word = word;
      if (sim.life && (sim.source.kind !== 'word' || sim.life.step > 0)) return;
      sim.life = null;
      fit();
    };
    Promise.race([document.fonts?.load('800 40px Inter', word), new Promise((r) => { setTimeout(r, 1200); })]).then(start, start);
    return () => { off = true; };
  }, [sim, word, fit]);

  useEffect(() => {
    const canvas = fieldRef.current;
    const chart = chartRef.current;
    const paint = createPainter();
    const seen = new Set();
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      if (sim.life) {
        if (sim.ui.play && !sim.drawing) {
          if (sim.wait > 0) sim.wait -= dt;
          else {
            sim.carry += (dt / 1000) * sim.ui.pace;
            // a slow device drops steps instead of falling further and further behind
            const until = performance.now() + 12;
            while (sim.carry >= 1) {
              sim.carry -= 1;
              sim.advance();
              if (performance.now() > until) sim.carry %= 1;
            }
          }
        }
        if (sim.changed) {
          if (seen.has(canvas)) paint(canvas, sim.life, sim.size, sim.dark);
          if (seen.has(chart)) drawChart(chart, sim.history, sim.dark);
          sim.changed = false;
        }
      }
      frame = seen.size ? requestAnimationFrame(tick) : 0;
    };
    const onSeen = new IntersectionObserver((entries) => {
      for (const e of entries) seen[e.isIntersecting ? 'add' : 'delete'](e.target);
      sim.changed = true;
      if (seen.size && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    onSeen.observe(canvas);
    onSeen.observe(chart);
    const onSize = new ResizeObserver(() => { if (sim.word) fit(); });
    onSize.observe(canvas);
    onSize.observe(chart);
    return () => {
      cancelAnimationFrame(frame);
      onSeen.disconnect();
      onSize.disconnect();
    };
  }, [sim, fit]);

  const toField = () => fieldRef.current.scrollIntoView({
    block: 'nearest', behavior: media('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth',
  });
  const showPattern = (p) => {
    // small enough for the whole pattern to fit on a phone
    const cell = Math.max(CELL.min, Math.min(p.cell, Math.floor(fieldRef.current.clientWidth / (p.shape.w * 1.4))));
    patch({ pattern: p.id, preset: RULES.find((r) => r.rule === p.rule).id, rule: parseRule(p.rule), pace: p.pace, cell, play: true });
    sim.size = measure(fieldRef.current, cell);
    sim.seed({ kind: 'pattern', shape: p.shape });
    toField();
  };
  const showRule = (r) => {
    patch({ preset: r.id, rule: parseRule(r.rule), pattern: null, pace: r.pace, play: true });
    sim.seed({ kind: 'random', box: r.box, density: r.density });
    toField();
  };
  const flip = (part, n) => {
    const rule = { ...ui.rule, [part]: ui.rule[part] ^ (1 << n) };
    const text = ruleText(rule);
    patch({ rule, preset: RULES.find((r) => r.rule === text)?.id ?? null });
    sim.life.rule = rule;
    sim.life.forget();
  };
  const reseed = (source) => {
    patch({ pattern: null });
    sim.seed(source);
  };
  const setCell = (cell) => {
    patch({ cell });
    fit();
  };

  // Drawing: the first cell decides whether the stroke draws or erases.
  const stroke = useRef(null);
  const onPointer = (e) => {
    if (e.type === 'pointerup' || e.type === 'pointercancel') {
      stroke.current = null;
      sim.drawing = false;
      return;
    }
    const down = e.type === 'pointerdown';
    if (!sim.ui.tool || !sim.life || (down ? e.button !== 0 : !stroke.current)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = cellAt(sim.size, e.clientX - box.left, e.clientY - box.top);
    sim.source = { kind: 'own' };
    sim.changed = true;
    sim.wait = 0;
    if (sim.ui.tool === 'stamp') {
      if (down) sim.life.place((PATTERNS.find((p) => p.id === sim.ui.pattern) ?? PATTERNS[0]).shape, x, y);
      return;
    }
    if (down) {
      e.currentTarget.setPointerCapture(e.pointerId);
      sim.drawing = true;
      stroke.current = { x, y, on: !sim.life.alive(x, y) };
    }
    const s = stroke.current;
    const n = Math.max(1, Math.abs(x - s.x), Math.abs(y - s.y));
    for (let i = 0; i <= n; i++) sim.life.set(Math.round(s.x + ((x - s.x) * i) / n), Math.round(s.y + ((y - s.y) * i) / n), s.on);
    s.x = x;
    s.y = y;
  };

  const pattern = PATTERNS.find((p) => p.id === ui.pattern);
  const digits = (part, from) => Array.from({ length: 9 - from }, (_, i) => i + from).map((n) => (
    <button key={n} type="button" aria-pressed={Boolean((ui.rule[part] >> n) & 1)} onClick={() => flip(part, n)} className={DIGIT}>{n}</button>
  ));

  return (
    <article className={`${THEME} bg-(--bg) text-base leading-[1.6] text-(--ink)`}>
      <header>
        <div className={`${WRAP} grid grid-cols-1 items-end gap-x-14 gap-y-3 py-[clamp(16px,2.4vw,32px)] md:grid-cols-2`}>
          <div className="min-w-0">
            <Link to={projectPath(lang)} className={`inline-block py-2 text-(--soft) underline underline-offset-[3px] hover:text-(--ink) ${FOCUS}`}>
              <FormattedMessage id="navProjects" />
            </Link>
            <h1 className="text-[clamp(30px,4.2vw,50px)] font-semibold leading-[1.03] tracking-tight text-balance"><FormattedMessage id="glTitle" /></h1>
          </div>
          <p className="max-w-[54ch] text-(--soft)"><FormattedMessage id="glLead" /></p>
        </div>
        <canvas
          ref={fieldRef}
          role="img"
          aria-label={intl.formatMessage({ id: 'glCanvasLabel' })}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onPointer}
          onPointerCancel={onPointer}
          className={`block h-[clamp(300px,56svh,640px)] w-full scroll-mt-16 select-none ${ui.tool ? 'cursor-crosshair touch-none' : 'touch-pan-y'}`}
        />
      </header>

      {/* Controls */}
      <section aria-label={intl.formatMessage({ id: 'glControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" aria-pressed={ui.play} onClick={() => patch({ play: !ui.play })} className={BTN}><FormattedMessage id="glPlay" /></button>
            <button type="button" onClick={() => { patch({ play: false }); sim.advance(); }} className={BTN}><FormattedMessage id="glOneStep" /></button>
            <button type="button" onClick={() => reseed({ kind: 'word' })} className={BTN}><FormattedMessage id="glWordAgain" /></button>
            <button type="button" onClick={() => reseed({ kind: 'random', box: 0, density: 0.3 })} className={BTN}><FormattedMessage id="glRandom" /></button>
            <button type="button" onClick={() => reseed({ kind: 'own' })} className={BTN}><FormattedMessage id="glClear" /></button>
            <button type="button" aria-pressed={ui.tool === 'draw'} onClick={() => patch({ tool: ui.tool === 'draw' ? null : 'draw' })} className={BTN}><FormattedMessage id="glDraw" /></button>
            <button type="button" aria-pressed={ui.tool === 'stamp'} onClick={() => patch({ tool: ui.tool === 'stamp' ? null : 'stamp' })} className={BTN}><FormattedMessage id="glStamp" /></button>
          </div>
          <Live sim={sim} />

          <h2 className="mt-7 font-semibold"><FormattedMessage id="glPatternsTitle" /></h2>
          <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
            {PATTERNS.map((p) => (
              <button key={p.id} type="button" aria-pressed={ui.pattern === p.id} onClick={() => showPattern(p)}
                className={`${PRESS} flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2.5 text-sm leading-tight`}>
                <Thumb shape={p.shape} />
                <span className="max-w-full hyphens-auto break-words"><FormattedMessage id={`glPat_${p.id}`} /></span>
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-3 max-w-[80ch] text-(--soft) sm:min-h-[3.2em]">
            <FormattedMessage id={pattern ? `glPat_${pattern.id}Text` : 'glPatternsText'} />
          </p>

          <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0">
              <h2 className="font-semibold"><FormattedMessage id="glRulesTitle" /></h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {RULES.map((r) => (
                  <button key={r.id} type="button" aria-pressed={ui.preset === r.id} onClick={() => showRule(r)} className={BTN}><FormattedMessage id={`glRule_${r.id}`} /></button>
                ))}
              </div>
              <p aria-live="polite" className="mt-3 max-w-[52ch] text-(--soft)"><FormattedMessage id={ui.preset ? `glRule_${ui.preset}Text` : 'glRuleOwn'} /></p>
            </div>
            <div className="min-w-0">
              <h2 className="flex justify-between gap-3 font-semibold"><FormattedMessage id="glEditTitle" /><output className="tabular-nums text-(--soft)">{ruleText(ui.rule)}</output></h2>
              <div role="group" aria-label={intl.formatMessage({ id: 'glBirth' })} className="mt-3">
                <span className="text-(--soft)"><FormattedMessage id="glBirth" /></span>
                <div className="mt-1 grid grid-cols-9 gap-1.5"><span />{digits('birth', 1)}</div>
              </div>
              <div role="group" aria-label={intl.formatMessage({ id: 'glSurvive' })} className="mt-3">
                <span className="text-(--soft)"><FormattedMessage id="glSurvive" /></span>
                <div className="mt-1 grid grid-cols-9 gap-1.5">{digits('survive', 0)}</div>
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor="gl-pace" className="block font-medium">
                <span className="flex justify-between gap-2"><FormattedMessage id="glPace" /><output htmlFor="gl-pace" className="text-(--soft) tabular-nums"><FormattedMessage id="glPaceUnit" values={{ n: ui.pace }} /></output></span>
                <input id="gl-pace" type="range" {...PACE} value={ui.pace} onChange={(e) => patch({ pace: Number(e.target.value) })} className="m-0 h-11 w-full cursor-pointer accent-(--hot)" />
              </label>
              <label htmlFor="gl-cell" className="mt-2 block font-medium">
                <span className="flex justify-between gap-2"><FormattedMessage id="glCell" /><output htmlFor="gl-cell" className="text-(--soft) tabular-nums">{ui.cell} px</output></span>
                <input id="gl-cell" type="range" {...CELL} value={ui.cell} onChange={(e) => setCell(Number(e.target.value))} className="m-0 h-11 w-full cursor-pointer accent-(--hot)" />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Population */}
      <section aria-labelledby="gl-run" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div className="min-w-0">
            <h2 id="gl-run" className={H2}><FormattedMessage id="glRunTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="glRunText1" /></p>
            <p className={SOFT}><FormattedMessage id="glRunText2" /></p>
          </div>
          <div className="min-w-0">
            <canvas ref={chartRef} role="img" aria-label={intl.formatMessage({ id: 'glChartLabel' })} className="h-[clamp(180px,24vw,280px)] w-full border-b border-(--line)" />
            <p className="mt-2 text-sm text-(--soft)"><FormattedMessage id="glChartNote" /></p>
          </div>
        </div>
      </section>

      {/* The four rules */}
      <section aria-labelledby="gl-four" className={`bg-[#a6efbf] text-[#06231f] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="gl-four" className={H2}><FormattedMessage id="glFourTitle" /></h2>
          <p className="mt-4 max-w-[62ch]"><FormattedMessage id="glFourText" /></p>
          <ul className="mt-9 grid grid-cols-1 gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {RULE_PICTURES.map((r) => (
              <li key={r.id} className="min-w-0">
                <RulePicture {...r} />
                <h3 className="mt-4 font-semibold"><FormattedMessage id={`glFour${r.id}`} /></h3>
                <p className="mt-1 max-w-[40ch]"><FormattedMessage id={`glFour${r.id}Text`} /></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* About + guide */}
      <section aria-labelledby="gl-about" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="gl-about" className={H2}><FormattedMessage id="glAboutTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="glAboutText1" values={rich} /></p>
            <p className={SOFT}><FormattedMessage id="glAboutText2" values={rich} /></p>
            <p className={SOFT}>
              <FormattedMessage id="glAboutText3" values={{
                ...rich,
                jam: (chunks) => <Link to={projectPath(lang, 'traffic-jam')} className={`text-(--ink) underline underline-offset-[3px] ${FOCUS}`}>{chunks}</Link>,
              }} />
            </p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="glGuideTitle" /></h2>
            <ul className="mt-4 max-w-[62ch] space-y-2.5 text-(--soft)">
              {GUIDE.map((key) => <li key={key}><FormattedMessage id={key} values={rich} /></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className={`bg-(--alt) ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="glMadeTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="glMade1" /></p>
            <p className={SOFT}><FormattedMessage id="glMade2" /></p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="glSimpleTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="glSimple1" /></p>
            <p className={SOFT}><FormattedMessage id="glSimple2" /></p>
          </div>
        </div>
      </section>
    </article>
  );
}
