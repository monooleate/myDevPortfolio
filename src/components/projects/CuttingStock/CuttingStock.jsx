import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useOutletContext, useParams } from 'react-router-dom';
import { BOARD, boardArea, boardsSaved, createPuzzle, createSolver, fits, logVariants, lying, snap } from './cutting';
import { BTN, Figure, Guide, H2, Head, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, media, outside } from '../lab/kit';

const THEME = '[--bg:#faf6ef] [--alt:#f0e8da] [--panel:#ffffff] [--ink:#2a1d12] [--soft:#63503d] [--line:#a08a70] [--hot:#6d28d9] [--on-hot:#ffffff] [--board:#efe3cd] [--grain:#dccaa8]'
  + ' dark:[--bg:#16100a] dark:[--alt:#1e160e] dark:[--panel:#211910] dark:[--ink:#f8f1e6] dark:[--soft:#c3b19b] dark:[--line:#6d5a45] dark:[--hot:#b79bff] dark:[--on-hot:#180f2e] dark:[--board:#33271a] dark:[--grain:#443523]';
const CUTOPTIM = { en: 'https://cutoptim.com', hu: 'https://cutoptim.com/hu' };
const ENGINE = { en: 'https://cutoptim.com/engine', hu: 'https://cutoptim.com/hu/engine' };
const SIZES = [8, 12, 16];
const MAX_TRIES = 40000;
const WOODS = ['#d9a05b', '#c98544', '#e4b877', '#b9743a', '#d3945a', '#eac58d'];
const GAP = 120;
const GUIDE = ['csGuideDrag', 'csGuideTurn', 'csGuideKeys', 'csGuideBack', 'csGuideMachine'];

/** Where the waiting parts lie: rows at half size beside the board (below it on a phone). */
function layTray(parts, waiting, tall) {
  const box = tall ? { x: 0, y: BOARD.h + GAP, w: BOARD.w, h: 1500 } : { x: BOARD.w + GAP, y: 0, w: 1600, h: BOARD.h };
  const pad = 40;
  for (const scale of [0.5, 0.45, 0.4, 0.34]) {
    const spots = new Map();
    let x = pad;
    let y = pad;
    let row = 0;
    for (const { id, turned } of waiting) {
      const s = lying(parts[id], turned);
      const w = s.w * scale;
      const h = s.h * scale;
      if (x + w > box.w - pad && x > pad) {
        x = pad;
        y += row + pad;
        row = 0;
      }
      spots.set(id, { x: box.x + x, y: box.y + y, w, h });
      x += w + pad;
      row = Math.max(row, h);
    }
    if (y + row <= box.h - pad || scale === 0.34) return { box, spots };
  }
  return null;
}

function BoardBack() {
  return (
    <>
      <rect width={BOARD.w} height={BOARD.h} fill="var(--board)" stroke="var(--line)" strokeWidth="8" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M0 ${(i + 0.6) * 180} C 700 ${(i + 0.3) * 180} 1900 ${(i + 0.95) * 180} ${BOARD.w} ${(i + 0.5) * 180}`} fill="none" stroke="var(--grain)" strokeWidth="6" />)}
    </>
  );
}

function PartFace({ spot, id, part, bad, on }) {
  const upright = spot.h > spot.w * 1.25; // the size runs along the longer side
  const size = Math.min(110, (upright ? spot.h : spot.w) / 5.2, Math.min(spot.w, spot.h) * 0.5);
  const [cx, cy] = [spot.x + spot.w / 2, spot.y + spot.h / 2];
  return (
    <>
      <rect x={spot.x} y={spot.y} width={spot.w} height={spot.h} fill={bad ? '#ef4444' : WOODS[id % WOODS.length]} fillOpacity={bad ? 0.75 : 1} stroke={on ? 'var(--hot)' : '#5b3a1a'} strokeWidth={on ? 22 : 8} />
      {size > 44 && <text x={cx} y={cy} transform={upright ? `rotate(-90 ${cx} ${cy})` : undefined} fontSize={size} textAnchor="middle" dominantBaseline="central" fill="#2a1505" fontWeight="600" style={{ pointerEvents: 'none' }}>{Math.max(part.w, part.h)}×{Math.min(part.w, part.h)}</text>}
    </>
  );
}

const percent = (used) => (1 - used / boardArea) * 100;

export default function CuttingStock() {
  const intl = useIntl();
  const { lang } = useParams();
  useOutletContext();
  const [count, setCount] = useState(8);
  const [seed, setSeed] = useState(3);
  const parts = useMemo(() => createPuzzle(count, seed), [count, seed]);
  // id -> { x, y, turned, on }: on the board, or waiting with an orientation
  const [spots, setSpots] = useState({});
  const [drag, setDrag] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [machine, setMachine] = useState(null); // { placed, used, tries, busy, perfect }
  const [boards, setBoards] = useState(100);
  const [tall, setTall] = useState(() => media('(max-width: 767px)'));
  const svgRef = useRef(null);
  const frame = useRef(0);

  useEffect(() => {
    const q = window.matchMedia('(max-width: 767px)');
    const on = () => setTall(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const reset = (n = count, s = seed) => {
    cancelAnimationFrame(frame.current);
    setCount(n);
    setSeed(s);
    setSpots({});
    setDrag(null);
    setChosen(null);
    setMachine(null);
  };

  const state = (id) => spots[id] ?? { turned: false, on: false };
  const onBoard = useCallback((skip) => Object.entries(spots).filter(([id, s]) => s.on && Number(id) !== skip).map(([id, s]) => ({ id: Number(id), x: s.x, y: s.y, ...lying(parts[id], s.turned) })), [spots, parts]);
  const mine = onBoard();
  const used = mine.reduce((s, p) => s + p.w * p.h, 0);
  const waiting = parts.filter((p) => !state(p.id).on).map((p) => ({ id: p.id, turned: state(p.id).turned }));
  const { box, spots: tray } = layTray(parts, waiting, tall);
  const view = tall ? [BOARD.w, box.y + box.h] : [box.x + box.w, BOARD.h];

  const put = (id, s) => setSpots((old) => ({ ...old, [id]: s }));
  const at = (e) => {
    const m = svgRef.current.getScreenCTM().inverse();
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  };
  /** Turns a part where it lies; if it does not fit that way, it goes back to wait. */
  const turn = (id) => {
    const s = state(id);
    if (!s.on) {
      put(id, { ...s, turned: !s.turned });
      return;
    }
    const next = { ...lying(parts[id], !s.turned), x: s.x, y: s.y };
    const moved = snap({ ...next, x: Math.min(next.x, BOARD.w - next.w), y: Math.min(next.y, BOARD.h - next.h) }, onBoard(id), 30);
    if (fits(moved, onBoard(id))) put(id, { x: moved.x, y: moved.y, turned: !s.turned, on: true });
    else put(id, { turned: !s.turned, on: false });
  };
  /** First free place from the top left. */
  const autoPlace = (id) => {
    const others = onBoard(id);
    const s = state(id);
    const xs = [0, ...others.map((o) => o.x + o.w)];
    const ys = [0, ...others.map((o) => o.y + o.h)];
    for (const turned of [s.turned, !s.turned]) {
      const size = lying(parts[id], turned);
      const all = ys.flatMap((y) => xs.map((x) => ({ x, y, ...size }))).filter((q) => fits(q, others)).sort((a, b) => a.y - b.y || a.x - b.x);
      if (all.length) {
        put(id, { x: all[0].x, y: all[0].y, turned, on: true });
        return;
      }
    }
  };

  const down = (e, id) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    const s = state(id);
    const size = lying(parts[id], s.turned);
    const from = s.on ? { x: s.x, y: s.y, w: size.w, h: size.h } : tray.get(id);
    // the grip point keeps its place on the part when it grows to full size
    setDrag({ id, gx: (p.x - from.x) / from.w, gy: (p.y - from.y) / from.h, sx: e.clientX, sy: e.clientY, x: from.x, y: from.y, moved: false });
    setChosen(id);
  };
  const move = (e) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5;
    if (!moved) return;
    const p = at(e);
    const size = lying(parts[drag.id], state(drag.id).turned);
    setDrag({ ...drag, moved, x: p.x - drag.gx * size.w, y: p.y - drag.gy * size.h });
  };
  const up = (e) => {
    if (!drag) return;
    setDrag(null);
    if (e.type === 'pointercancel') return;
    if (!drag.moved) {
      turn(drag.id);
      return;
    }
    const { turned } = state(drag.id);
    const size = lying(parts[drag.id], turned);
    const spot = snap({ x: drag.x, y: drag.y, ...size }, onBoard(drag.id), 70);
    const middle = { x: drag.x + size.w / 2, y: drag.y + size.h / 2 };
    if (fits(spot, onBoard(drag.id))) put(drag.id, { x: spot.x, y: spot.y, turned, on: true });
    else if (middle.x > BOARD.w || middle.y > BOARD.h) put(drag.id, { turned, on: false });
  };
  const keys = (e, id) => {
    const s = state(id);
    const by = e.shiftKey ? 100 : 10;
    const way = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
    if (e.key === 'r' || e.key === 'R') turn(id);
    else if ((e.key === 'Enter' || e.key === ' ') && !s.on) autoPlace(id);
    else if (e.key === 'Delete' || e.key === 'Backspace') put(id, { turned: s.turned, on: false });
    else if (way && s.on) {
      const next = { x: s.x + way[0], y: s.y + way[1], ...lying(parts[id], s.turned) };
      if (fits(next, onBoard(id))) put(id, { ...s, x: next.x, y: next.y });
    } else return;
    e.preventDefault();
  };

  const runMachine = () => {
    cancelAnimationFrame(frame.current);
    const solver = createSolver(parts, 1 + Math.floor(Math.random() * 1e6));
    let batch = 1;
    const step = () => {
      const until = performance.now() + 10;
      let left = Math.min(Math.ceil(batch), MAX_TRIES - solver.tries);
      while (left > 0 && performance.now() < until) {
        solver.run(Math.min(20, left));
        left -= 20;
      }
      batch *= 1.12; // slow at first, so the early jumps can be followed
      const busy = solver.tries < MAX_TRIES && solver.best.used < boardArea;
      setMachine({ placed: solver.best.placed, used: solver.best.used, tries: solver.tries, busy });
      if (busy) frame.current = requestAnimationFrame(step);
    };
    step();
  };
  const showPerfect = () => {
    cancelAnimationFrame(frame.current);
    setMachine((m) => ({
      ...m, busy: false, perfect: !m?.perfect,
    }));
  };

  const shown = machine?.perfect ? parts.map((p) => ({ id: p.id, x: p.home.x, y: p.home.y, ...lying(p, p.home.turned) })) : machine?.placed ?? [];
  const n1 = (v) => intl.formatNumber(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const saved = machine?.tries && used > 0 ? boardsSaved(boards, percent(used) / 100, percent(machine.used) / 100) : null;
  const power = logVariants(count);
  const years = 10 ** power / 1e6 / 31557600; // a million a second
  const order = drag?.moved ? [...parts].sort((a, b) => (a.id === drag.id) - (b.id === drag.id)) : parts;

  return (
    <Page theme={THEME}>
      <header>
        <Head title="csTitle" lead="csLead" />
        <div className={`${WRAP} pb-6`}>
          <svg ref={svgRef} viewBox={`-20 -20 ${view[0] + 40} ${view[1] + 40}`} role="group" aria-label={intl.formatMessage({ id: 'csBoardLabel' })} className="block w-full select-none font-sans">
            <BoardBack />
            <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke="var(--line)" strokeWidth="6" strokeDasharray="30 24" />
            {waiting.length === 0 && <text x={box.x + box.w / 2} y={box.y + box.h / 2} fontSize="100" textAnchor="middle" fill="var(--soft)">{intl.formatMessage({ id: 'csAllPlaced' })}</text>}
            {order.map((p) => {
              const s = state(p.id);
              const size = lying(p, s.turned);
              const live = drag?.id === p.id && drag.moved;
              const spot = live ? { x: drag.x, y: drag.y, ...size } : s.on ? { x: s.x, y: s.y, ...size } : tray.get(p.id);
              const over = live && spot.x + spot.w / 2 < BOARD.w && spot.y + spot.h / 2 < BOARD.h;
              const bad = over && !fits(snap(spot, onBoard(p.id), 70), onBoard(p.id));
              return (
                <g key={p.id} role="button" tabIndex={0} style={{ touchAction: 'none' }}
                  aria-label={intl.formatMessage({ id: s.on ? 'csPartOn' : 'csPartOff' }, { w: size.w, h: size.h, x: s.x ?? 0, y: s.y ?? 0 })}
                  onPointerDown={(e) => down(e, p.id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                  onKeyDown={(e) => keys(e, p.id)} onFocus={() => setChosen(p.id)}
                  className="cursor-grab outline-none focus-visible:[&>rect]:stroke-(--ink) active:cursor-grabbing">
                  <PartFace spot={spot} id={p.id} part={p} bad={bad} on={chosen === p.id} />
                </g>
              );
            })}
          </svg>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {SIZES.map((n) => <Toggle key={n} on={count === n} onClick={() => reset(n)} label="csParts" values={{ n }} />)}
            <button type="button" onClick={() => reset(count, 1 + Math.floor(Math.random() * 1e6))} className={BTN}><FormattedMessage id="csNew" /></button>
            <button type="button" onClick={() => { setSpots({}); setChosen(null); }} className={BTN}><FormattedMessage id="csClear" /></button>
            <button type="button" disabled={chosen === null} onClick={() => turn(chosen)} className={BTN}><FormattedMessage id="csTurn" /></button>
          </div>
        </div>
      </header>

      <section aria-label={intl.formatMessage({ id: 'csMachineTitle' })} className="bg-(--panel)">
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 py-[clamp(28px,5vw,56px)] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="csMachineTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="csMachineText" /></p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" disabled={machine?.busy} onClick={runMachine} className={MAIN}><FormattedMessage id="csRun" /></button>
              <Toggle on={Boolean(machine?.perfect)} onClick={showPerfect} label="csPerfect" />
            </div>
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4">
              <Figure label="csYourWaste">{n1(percent(used))}%</Figure>
              <Figure label="csMachineWaste">{machine?.tries ? `${n1(percent(machine.used))}%` : '…'}</Figure>
            </dl>
            <p aria-live="polite" className="mt-4 min-h-[3.2em] max-w-[52ch] text-(--soft)">
              {machine?.tries && !machine.busy && (
                <FormattedMessage id={used === 0 ? 'csVerdictNone' : used > machine.used ? 'csVerdictYou' : used === machine.used ? 'csVerdictTie' : 'csVerdictMachine'} />
              )}
            </p>
          </div>
          <div className="min-w-0">
            <svg viewBox={`-10 -10 ${BOARD.w + 20} ${BOARD.h + 20}`} role="img" aria-label={intl.formatMessage({ id: 'csMachineLabel' })} className="block w-full font-sans">
              <BoardBack />
              {shown.map((p) => <PartFace key={p.id} spot={p} id={p.id} part={parts[p.id]} />)}
            </svg>
            <p className="mt-2 text-sm text-(--soft) tabular-nums">
              {machine?.perfect ? <FormattedMessage id="csPerfectNote" /> : <FormattedMessage id="csTries" values={{ n: intl.formatNumber(machine?.tries ?? 0) }} />}
            </p>
          </div>
        </div>
      </section>

      <Section>
        <Words title="csHardTitle" texts={['csHard1', 'csHard2']} />
        <div className="min-w-0">
          <p className="text-[clamp(34px,6vw,68px)] font-semibold leading-none tabular-nums">
            {count}! · 2<sup className="text-[0.55em]">{count}</sup>
          </p>
          <p className="mt-4 text-xl font-semibold tabular-nums"><FormattedMessage id="csVariants" values={{ a: n1(10 ** (power % 1)), e: Math.floor(power), sup: (x) => <sup>{x}</sup> }} /></p>
          <p className={SOFT}>
            {years < 1 ? <FormattedMessage id="csTimeDays" values={{ n: intl.formatNumber(years * 365.25 * (years * 365.25 < 1 ? 86400 : 1), { maximumFractionDigits: 0 }), unit: years * 365.25 < 1 ? 'sec' : 'day' }} />
              : <FormattedMessage id="csTimeYears" values={{ n: intl.formatNumber(Number(years.toPrecision(2)), { maximumFractionDigits: 0 }) }} />}
          </p>
        </div>
      </Section>

      <section aria-labelledby="cs-real" className={`bg-[#d9c8ff] text-[#1e1140] ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 [--bg:#ffffff] [--hot:#5b21b6] [--ink:#1e1140] [--soft:#43327a] [--on-hot:#ffffff] md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="cs-real" className={H2}><FormattedMessage id="csRealTitle" /></h2>
            <p className="mt-4 max-w-[62ch]"><FormattedMessage id="csReal1" /></p>
            <div className="mt-6 max-w-[420px]">
              <Slider id="cs-boards" label="csBoards" out={boards} min={10} max={500} step={10} value={boards} onChange={setBoards} />
              <p aria-live="polite" className="mt-2 text-lg font-semibold">
                <FormattedMessage id={saved === null ? 'csSavedNone' : saved > 0.5 ? 'csSaved' : 'csSavedZero'} values={{ n: Math.round(saved ?? 0) }} />
              </p>
            </div>
          </div>
          <div className="max-w-[62ch]">
            <p><FormattedMessage id="csReal2" values={{ cutoptim: outside(CUTOPTIM[lang] ?? CUTOPTIM.en), engine: outside(ENGINE[lang] ?? ENGINE.en) }} /></p>
            <a href={CUTOPTIM[lang] ?? CUTOPTIM.en} target="_blank" rel="noopener" className={`${MAIN} mt-6 inline-flex items-center`}><FormattedMessage id="csCutoptimLink" /></a>
          </div>
        </div>
      </section>

      <Section>
        <Words title="csHowTitle" texts={['csHow1', 'csHow2']} />
        <Guide title="csGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="csMadeTitle" texts={['csMade1', 'csMade2']} />
        <Words title="csSimpleTitle" texts={['csSimple1', 'csSimple2']} />
      </Section>
    </Page>
  );
}
