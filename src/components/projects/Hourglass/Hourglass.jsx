import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { END, ERAS, GRAIN, PER_SECOND, inYear, mixAhead, stillAlive, whenBorn, whenDead, younger, yearOf } from './people';
import { GLASS, createSand, findTop } from './sand';
import { createFlow } from './flow';
import { createGlass } from './renderer';
import { createSound } from './sound';
import { HOME, MOST, NECK, between, clampCamera, zoomAt } from './camera';
import { BTN, FOCUS, Figure, Guide, H2, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#f6ecdf] [--alt:#eddfcd] [--panel:#fffaf3] [--ink:#2a1a14] [--soft:#66503f] [--line:#9c8370] [--hot:#9a4a12] [--on-hot:#ffffff]'
  + ' dark:[--bg:#0d0a0c] dark:[--alt:#171114] dark:[--panel:#1c1518] dark:[--ink:#f8eee2] dark:[--soft:#c9b8a8] dark:[--line:#6b5647] dark:[--hot:#ffb454] dark:[--on-hot:#241203]';
const BG = { light: [246 / 255, 236 / 255, 223 / 255], dark: [13 / 255, 10 / 255, 12 / 255] };
const STORY = 34; // seconds from the first people to today
const AHEAD = 28; // and from today to the end of the future
const SLICES = 16; // of the sand of the future, see mixAhead
const CLOSE = 3; // from this near one falling grain is one person
const ROUND = `grid h-11 w-11 place-items-center rounded-full border border-(--line) bg-(--panel) text-xl leading-none text-(--ink) disabled:opacity-45 ${FOCUS}`;
const FIRST = 1920; // earliest year of birth we ask for
const GUIDE = ['hgGuideTime', 'hgGuideAhead', 'hgGuideNear', 'hgGuideZoom', 'hgGuideTouch', 'hgGuideYou', 'hgGuidePrint', 'hgGuideSound'];
const FACTS = [1, 2, 3];
const OWID = 'https://ourworldindata.org/the-future-is-vast';
const PRB = 'https://www.prb.org/articles/how-many-people-have-ever-lived-on-earth/';
const UN = 'https://ourworldindata.org/births-and-deaths';

// history cut into four, for the two bars
const CUTS = [-190000, -8000, 1, 1750];
const TINTS = ['#7a3a5c', '#c4562f', '#e09a3c', '#f6d48a'];

function createSim() {
  const sand = createSand();
  const today = inYear(yearOf(new Date()));
  const sim = {
    sand, today, flow: createFlow(sand), gl: null, dirty: true, mine: null, time: 0, story: false,
    camera: HOME, flight: null, close: false, fingers: new Map(),
    at: 1, // up to 1 = today: share of all births so far; from 1 to 2: the years from today to END
    ahead: false, // are we on the way into the future?
    mixed: mixAhead(today, SLICES),
    last: inYear(END).dead,
    state: today,
    ui: { play: !calm(), names: true, sound: false },
  };
  sim.go = (at) => {
    sim.at = Math.min(sim.ahead ? 2 : 1, Math.max(sim.ahead ? 1 : 0, at));
    sim.state = sim.at === 1 ? today : sim.at > 1 ? inYear(today.year + (END - today.year) * (sim.at - 1)) : whenBorn(Math.max(2, today.born * sim.at));
    sim.dirty = true;
  };
  sim.still = () => (sim.at > 1 ? stillAlive(sim.state.year - today.year) * today.alive : today.alive);
  sim.ours = () => (sim.at > 1 ? sim.mixed[Math.min(SLICES - 1, Math.floor(((sim.state.dead - today.dead) / (sim.last - today.dead)) * SLICES))] : null);
  sim.grains = () => ({ alive: Math.max(1, Math.round(sim.state.alive / GRAIN)), dead: Math.round(sim.state.dead / GRAIN) });
  sim.flying = () => ({ ...sim.grains(), near: sim.close, height: 372 / Math.max(CLOSE, sim.camera.k), rates: PER_SECOND, ours: sim.ours() });
  sim.look = (camera) => {
    sim.camera = camera;
    sim.flight = null;
    sim.dirty = true;
  };
  sim.fly = (to, seconds = 0.35) => {
    if (calm()) sim.look(to);
    else sim.flight = { from: sim.camera, to, t: 0, seconds };
  };
  for (let i = 0; i < 240; i++) sim.flow.step(1 / 60, sim.flying()); // the sand is already falling when the page opens
  sim.flow.born = 0;
  sim.flow.died = 0;
  return sim;
}

/** Where the glass stands on the canvas, and how close we are to it. */
function viewOf(canvas, { k, cx, cy }) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const wide = w >= 1024; // the texts are beside the glass, in the right half of the page
  const column = wide ? (Math.min(1240, w) - 80 - 56) / 2 : w;
  const unit = Math.min((h * 0.95) / 885, (column * (wide ? 1 : 0.95)) / 566);
  return { x: wide ? w / 2 - 28 - column / 2 : w / 2, y: h * 0.485, cx, cy, unit, zoom: unit * k, end: wide && k > 1.05 ? w / 2 : w };
}

const turn = inYear(yearOf(new Date())).dead; // where the sand of the future begins
const middles = [...[...ERAS.map((e) => e.dead), Infinity].map((end, i) => {
  const from = i ? ERAS[i - 1].dead : 0;
  return { need: Math.min(end, from + 7e9), mid: end === Infinity ? from + 6.2e9 : (from + end) / 2 };
}), { need: turn + 5e9, mid: turn + 3.4e9 }];

export default function Hourglass() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const canvasRef = useRef(null);
  const namesRef = useRef(null);
  const sound = useRef(null);
  const [sim] = useState(createSim);
  const [ui, setUi] = useState(sim.ui);
  const [now, setNow] = useState({ at: 1, state: sim.today, born: 0, died: 0, story: false, k: 1, ahead: false, still: 0 });
  const [failed, setFailed] = useState(false);
  const [tip, setTip] = useState(null);
  const [birth, setBirth] = useState('');
  const [printing, setPrinting] = useState('');

  const read = () => setNow({ at: sim.at, state: sim.state, born: sim.flow.born, died: sim.flow.died, story: sim.story, ahead: sim.ahead, still: sim.still(), k: (sim.flight?.to ?? sim.camera).k });
  const hush = () => sound.current?.level(!sim.ui.play ? 0 : sim.close ? 0.002 : 0.016);
  const patch = (p) => {
    sim.ui = { ...sim.ui, ...p };
    sim.dirty = true;
    setUi(sim.ui);
    hush();
  };
  const travel = (at, ahead = sim.ahead) => {
    sim.story = false;
    sim.ahead = ahead;
    sim.go(at);
    read();
  };
  const story = () => {
    if (sim.story) sim.story = false;
    else {
      if (sim.ahead ? sim.at === 2 : sim.at === 1) sim.go(sim.ahead ? 1 : 0);
      sim.story = true;
      if (sim.camera.k > 1) sim.fly(HOME, 1.6);
    }
    read();
  };
  const future = () => {
    travel(1, !sim.ahead);
    setTip(null);
    if (sim.ahead) story();
  };
  const near = () => {
    if (now.k > CLOSE) sim.fly(HOME, 1.6);
    else {
      travel(1, false); // only today has a real pace
      sim.fly(NECK, 2.2);
    }
    setTip(null);
    read();
  };
  const zoom = (factor, x, y) => { // x, y: where on the canvas; the middle without them
    const from = sim.flight?.to ?? sim.camera;
    const view = viewOf(canvasRef.current, from);
    sim.fly(zoomAt(from, factor, (x ?? view.x) - view.x, (y ?? view.y) - view.y, view.unit));
    setTip(null);
    read();
  };
  const pan = (dx, dy) => {
    const { zoom: size } = viewOf(canvasRef.current, sim.camera);
    sim.look(clampCamera({ ...sim.camera, cx: sim.camera.cx - dx / size, cy: sim.camera.cy - dy / size }));
  };
  const toggleSound = () => {
    if (ui.sound) {
      sound.current?.close();
      sound.current = null;
    } else sound.current = createSound();
    patch({ sound: !ui.sound });
  };
  useEffect(() => () => sound.current?.close(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    let gl;
    try {
      gl = createGlass(canvas, sim.sand.order);
    } catch {
      setFailed(true);
      return undefined;
    }
    sim.gl = gl;
    sim.dirty = true;
    const watch = new ResizeObserver(() => { sim.dirty = true; });
    watch.observe(canvas);
    const lost = (e) => {
      e.preventDefault();
      sim.gl = null;
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    // Ctrl + wheel, which is also what a pinch on a touchpad sends. The bare wheel scrolls the page.
    const wheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const box = canvas.getBoundingClientRect();
      const view = viewOf(canvas, sim.camera);
      const turn = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1)));
      sim.look(zoomAt(sim.camera, Math.exp(-turn * 0.008), e.clientX - box.left - view.x, e.clientY - box.top - view.y, view.unit));
    };
    const pinch = (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('touchmove', pinch, { passive: false });
    return () => {
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('touchmove', pinch);
      sim.gl = null;
      gl.dispose();
    };
  }, [sim]);
  useEffect(() => { sim.dirty = true; }, [sim, dark, lang]);

  useLoop([canvasRef], (ms) => {
    const { gl, ui: s } = sim;
    if (!gl) return;
    const dt = ms / 1000;
    const { flight } = sim;
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.seconds);
      sim.camera = between(flight.from, flight.to, flight.t);
      if (flight.t === 1) sim.flight = null;
    }
    if (sim.story) {
      sim.go(sim.at + dt / (sim.ahead ? AHEAD : STORY));
      if (sim.at === (sim.ahead ? 2 : 1)) sim.story = false;
    }
    const close = sim.camera.k > CLOSE && sim.at === 1;
    if (close !== sim.close) {
      sim.close = close;
      sim.flow.clear();
      hush();
    }
    if (s.play) {
      sim.time += dt;
      sim.flow.step(dt, { ...sim.flying(), onEvent: (kind) => sound.current?.tone(kind) });
    }
    if (!s.play && !sim.dirty && !flight) return;
    sim.dirty = false;
    const canvas = canvasRef.current;
    const view = viewOf(canvas, sim.camera);
    const { alive, dead } = sim.grains();
    // today's people change colour in the first three years
    const future = { ahead: sim.at > 1 ? Math.min(1, (sim.state.year - sim.today.year) / 3) : 0, still: Math.round(sim.still() / GRAIN), turn: sim.today.dead / GRAIN, last: sim.last / GRAIN, mixed: sim.mixed };
    gl.show(view, { future, alive, dead, eras: ERAS.map((e) => e.dead / GRAIN), mine: sim.at === 1 ? sim.mine : null, bg: dark ? BG.dark : BG.light, dark, time: sim.time }, sim.flow.list());
    // the names of the layers stand on the layers
    [...namesRef.current.children].forEach((node, i) => {
      const row = sim.sand.lowSurface(middles[i].mid / GRAIN, 0);
      node.style.transform = `translate(-50%, -50%) translate(${view.x + (HOME.cx - view.cx) * view.zoom}px, ${view.y + (row - view.cy) * view.zoom}px)`;
      node.style.opacity = s.names && sim.camera.k <= CLOSE && sim.state.dead > middles[i].need ? 1 : 0;
    });
  });
  useEffect(() => {
    const timer = setInterval(read, 125);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim]);

  const yearText = (y) => {
    if (Math.abs(y) < 50) return intl.formatMessage({ id: 'hgEpoch' });
    const step = y < -10000 ? 1000 : y < 0 ? 100 : y < 1700 ? 10 : 1;
    const v = Math.abs(Math.round(y / step) * step);
    return y < 0 ? intl.formatMessage({ id: 'hgBc' }, { y: intl.formatNumber(v, { useGrouping: v >= 10000 }) }) : String(v);
  };
  const people = (n) => {
    if (n >= 1e9) return intl.formatMessage({ id: 'hgBillion' }, { n: intl.formatNumber(n / 1e9, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
    if (n >= 1e6) return intl.formatMessage({ id: 'hgMillion' }, { n: Math.round(n / 1e6) });
    return intl.formatNumber(n < 1000 ? Math.round(n) : Math.round(n / 1000) * 1000);
  };

  // pointing at a grain tells when that person lived
  const place = (e) => {
    const box = canvasRef.current.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const point = (e) => {
    const [x, y] = place(e);
    const view = viewOf(canvasRef.current, sim.camera);
    const row = Math.floor((y - view.y) / view.zoom + view.cy);
    const col = Math.floor((x - view.x) / view.zoom + view.cx + (row % 2 ? 0.25 : -0.25));
    const n = x < view.end && col >= 0 && col < GLASS.w && row >= 0 && row < GLASS.h ? sim.sand.order[row * GLASS.w + col] : 0;
    const { alive, dead } = sim.grains();
    let text = null;
    if (n > 0 && n <= dead) text = intl.formatMessage({ id: n * GRAIN > sim.today.dead ? 'hgTipWillDie' : 'hgTipDead' }, { year: yearText(whenDead(n * GRAIN)) });
    else if (n < 0 && -n <= alive) text = intl.formatMessage({ id: sim.at < 1 ? 'hgTipThen' : -n * GRAIN <= sim.still() ? 'hgTipAlive' : 'hgTipLater' });
    setTip(text && { x, y, text });
  };
  const down = (e) => {
    sim.fingers.set(e.pointerId, place(e));
    e.currentTarget.setPointerCapture(e.pointerId);
    if (sim.fingers.size === 1) point(e);
    else setTip(null);
  };
  const move = (e) => {
    const was = sim.fingers.get(e.pointerId);
    if (!was) {
      point(e);
      return;
    }
    const is = place(e);
    if (sim.fingers.size === 1 && sim.camera.k === 1) {
      point(e);
    } else if (Math.hypot(is[0] - was[0], is[1] - was[1]) < 2) return; // a tap may tremble
    else {
      setTip(null);
      const other = [...sim.fingers].find(([id]) => id !== e.pointerId)?.[1];
      if (other) { // two fingers: zoom around their middle, and follow it
        const span = (p) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]));
        const view = viewOf(canvasRef.current, sim.camera);
        sim.look(zoomAt(sim.camera, span(is) / span(was), (was[0] + other[0]) / 2 - view.x, (was[1] + other[1]) / 2 - view.y, view.unit));
        pan((is[0] - was[0]) / 2, (is[1] - was[1]) / 2);
      } else pan(is[0] - was[0], is[1] - was[1]);
    }
    sim.fingers.set(e.pointerId, is);
  };
  const up = (e) => sim.fingers.delete(e.pointerId);
  const arrows = (e) => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (!step || now.k === 1) return;
    e.preventDefault();
    pan(...step);
  };

  const thisYear = new Date().getFullYear();
  const born = Number(birth);
  const known = birth !== '' && Number.isInteger(born) && born >= FIRST && born <= thisYear;
  const wrong = birth.length >= 4 && !known;
  const setYear = (value) => {
    setBirth(value);
    const y = Number(value);
    sim.mine = null;
    if (Number.isInteger(y) && y >= FIRST && y <= thisYear) {
      const age = Math.max(0, yearOf(new Date()) - y - 0.5);
      sim.mine = findTop(sim.sand.order, Math.max(80, (sim.today.alive / GRAIN) * (1 - younger(age))), 22);
      travel(1, false);
    }
    sim.dirty = true;
  };
  const print = async (paper) => {
    setPrinting('Busy');
    await new Promise((done) => setTimeout(done, 60)); // first let the page say that it is working
    try {
      const { savePoster } = await import('./poster');
      await savePoster({ paper, lang, sand: sim.sand, born: known ? born : 0, title: intl.formatMessage({ id: 'hgTitle' }), name: intl.formatMessage({ id: 'hgPosterFile' }), words: (id, values) => intl.formatMessage({ id }, values), number: billion });
      setPrinting('Done');
    } catch (e) {
      console.error(e);
      setPrinting('Fail');
    }
  };
  const order = known ? inYear(Math.min(born + 0.5, sim.today.year)).born : 0;
  const billion = (n) => intl.formatNumber(n / 1e9, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const parts = CUTS.map((from, i) => {
    const to = i < 3 ? inYear(CUTS[i + 1]) : sim.today;
    return { from, years: to.year - from, people: to.born - inYear(from).born };
  });
  const total = { years: sim.today.year - CUTS[0], people: sim.today.born };
  const today = now.at === 1;
  const then = today ? '' : now.at > 1 ? 'Ahead' : 'Then';
  const when = today ? intl.formatMessage({ id: 'hgToday' }) : yearText(now.state.year);
  const state = now.at < 1 ? 'hgStatePast' : now.at > 1 ? (now.still < GRAIN / 2 ? 'hgStateGone' : now.state.year > 2100.5 ? 'hgStateFar' : 'hgStateAhead') : now.k > CLOSE ? 'hgStateNear' : 'hgStateNow';

  return (
    <Page theme={THEME}>
      <header className="relative isolate overflow-hidden lg:min-h-[max(720px,calc(100svh-4rem))] lg:content-center lg:py-6">
        <div className={`${WRAP} pointer-events-none relative z-10 pt-6 lg:pt-0`}>
          <div className="pointer-events-auto lg:ml-[calc(50%+28px)]">
            <Link to={projectPath(lang)} className={`inline-block py-2 text-(--soft) underline underline-offset-[3px] hover:text-(--ink) ${FOCUS}`}><FormattedMessage id="navProjects" /></Link>
            <h1 className="text-[clamp(34px,4.6vw,60px)] font-semibold leading-[1.02] tracking-tight text-balance"><FormattedMessage id="hgTitle" /></h1>
            <p className="mt-4 max-w-[46ch] text-(--soft)"><FormattedMessage id="hgLead" /></p>
          </div>
        </div>

        <div className="relative h-[min(150vw,82svh)] min-h-[440px] lg:absolute lg:inset-0 lg:h-auto">
          <canvas ref={canvasRef} role="img" aria-label={intl.formatMessage({ id: 'hgCanvasLabel' })}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setTip(null); }}
            onDoubleClick={(e) => zoom(2, ...place(e))} className={`block h-full w-full select-none ${now.k > 1 ? 'cursor-grab touch-none active:cursor-grabbing' : 'touch-pan-y'}`} />
          <div ref={namesRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-[13px] font-semibold text-white [text-shadow:0_1px_2px_#2a1208,0_0_8px_#2a1208,0_0_3px_#2a1208]">
            {middles.map((m, i) => <span key={m.need} className="absolute left-0 top-0 whitespace-nowrap opacity-0 transition-opacity duration-500"><FormattedMessage id={i === 4 && now.at > 1 ? 'hgEra5Ahead' : `hgEra${i + 1}`} /></span>)}
          </div>
          {/* from near the sand reaches under the texts: they get a quiet ground */}
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,transparent_38%,var(--bg)_51%)] transition-opacity duration-500 lg:block ${now.k > 1.05 ? 'opacity-100' : 'opacity-0'}`} />
          {!failed && (
            <div role="group" aria-label={intl.formatMessage({ id: 'hgZoom' })} onKeyDown={arrows} className="absolute left-3 top-[48.5%] z-10 flex -translate-y-1/2 flex-col gap-2 lg:left-[max(16px,calc(50%-580px))]">
              <button type="button" onClick={() => zoom(1.7)} disabled={now.k >= MOST} aria-label={intl.formatMessage({ id: 'hgZoomIn' })} className={ROUND}>+</button>
              <button type="button" onClick={() => zoom(1 / 1.7)} disabled={now.k === 1} aria-label={intl.formatMessage({ id: 'hgZoomOut' })} className={ROUND}>−</button>
            </div>
          )}
          {tip && <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] whitespace-nowrap rounded-lg bg-(--ink) px-3 py-1.5 text-sm font-medium text-(--bg)" style={{ left: Math.max(100, tip.x), top: Math.max(48, tip.y) }}>{tip.text}</span>}
          {failed && <p className="absolute inset-0 m-auto h-fit w-fit max-w-[44ch] rounded-xl bg-(--panel) p-5"><FormattedMessage id="hgNoGl" /></p>}
        </div>

        <section aria-label={intl.formatMessage({ id: 'hgControls' })} className={`${WRAP} pointer-events-none relative z-10 pb-8 pt-4 lg:pb-0 lg:pt-7`}>
          <div className="pointer-events-auto lg:ml-[calc(50%+28px)]">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Figure label={`hgAlive${then}`}>{people(now.state.alive)}</Figure>
              <Figure label={`hgDead${then}`}>{people(now.state.dead)}</Figure>
              {now.ahead ? (
                <>
                  <Figure label="hgStill">{people(now.still)}</Figure>
                  <Figure label="hgLater">{people(Math.max(0, now.state.alive - now.still))}</Figure>
                </>
              ) : (
                <>
                  <Figure label="hgBornSince">{intl.formatNumber(now.born)}</Figure>
                  <Figure label="hgDiedSince">{intl.formatNumber(now.died)}</Figure>
                </>
              )}
            </dl>
            <div className="mt-5">
              <Slider id="hg-time" label={now.ahead ? 'hgTimeAhead' : 'hgTime'} out={when} aria-valuetext={when}
                min={now.ahead ? 1000 : 0} max={now.ahead ? 2000 : 1000} value={Math.round(now.at * 1000)} onChange={(v) => travel(v / 1000)} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={story} className={`${MAIN} min-w-[148px]`}><FormattedMessage id={now.story ? 'hgStop' : now.ahead ? (now.at === 2 ? 'hgAgain' : 'hgOnward') : now.at < 1 ? 'hgOn' : 'hgPlay'} /></button>
              <button type="button" onClick={future} className={BTN}><FormattedMessage id={now.ahead ? 'hgBack' : 'hgAhead'} /></button>
              <Toggle on={now.k > CLOSE} onClick={near} label="hgNear" />
              <Toggle on={ui.names} onClick={() => patch({ names: !ui.names })} label="hgNames" />
              <Toggle on={ui.play} onClick={() => patch({ play: !ui.play })} label="hgMove" />
              <Toggle on={ui.sound} onClick={toggleSound} label="hgSound" />
              <a href="#hg-print" className={`${BTN} inline-flex items-center`}><FormattedMessage id="hgPrintLink" /></a>
            </div>
            <p aria-live="polite" className="mt-4 min-h-[3.2em] max-w-[52ch] text-(--soft)"><FormattedMessage id={state} /></p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <label htmlFor="hg-birth" className="font-medium"><FormattedMessage id="hgBirth" /></label>
              <input id="hg-birth" inputMode="numeric" autoComplete="off" maxLength={4} value={birth} onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))} aria-describedby="hg-you" aria-invalid={wrong}
                className={`h-11 w-24 rounded-xl border border-(--line) bg-(--panel) px-3 text-center tabular-nums text-(--ink) ${FOCUS}`} />
            </div>
            <p id="hg-you" aria-live="polite" className="mt-3 min-h-[3.2em] max-w-[52ch]">
              {known && now.at === 1 && <FormattedMessage id="hgYou" values={{ n: billion(order), m: billion(sim.today.born - order) }} />}
              {wrong && <FormattedMessage id="hgBirthWrong" values={{ from: String(FIRST), to: String(thisYear) }} />}
            </p>
          </div>
        </section>
      </header>

      <section aria-labelledby="hg-share" className={`bg-(--alt) ${PAD}`}>
        <div className={WRAP}>
          <div className="grid grid-cols-1 gap-x-14 md:grid-cols-2">
            <h2 id="hg-share" className={H2}><FormattedMessage id="hgShareTitle" /></h2>
            <p className="mt-4 max-w-[62ch] text-(--soft) md:mt-0"><FormattedMessage id="hgShareText" /></p>
          </div>
          <div aria-hidden="true" className="mt-9 space-y-5">
            {['years', 'people'].map((key) => (
              <div key={key}>
                <p className="mb-2 font-medium"><FormattedMessage id={key === 'years' ? 'hgShareYears' : 'hgSharePeople'} /></p>
                <div className="flex h-[clamp(48px,7vw,84px)] gap-[3px]">
                  {parts.map((p, i) => <span key={p.from} className="min-w-[3px] rounded-[3px] shadow-[inset_0_0_0_1px_#00000040]" style={{ flex: `${p[key] / total[key]} 0 0`, background: TINTS[i] }} />)}
                </div>
              </div>
            ))}
          </div>
          <table className="mt-7 w-full max-w-[760px] text-left tabular-nums">
            <thead className="text-sm text-(--soft)"><tr>{['hgColEra', 'hgColYears', 'hgColPeople'].map((id, i) => <th key={id} scope="col" className={`py-2 font-medium ${i ? 'pl-3 text-right' : ''}`}><FormattedMessage id={id} /></th>)}</tr></thead>
            <tbody>
              {parts.map((p, i) => (
                <tr key={p.from} className="border-t border-(--line)/40">
                  <th scope="row" className="py-2.5 font-medium"><span className="mr-3 inline-block h-3.5 w-3.5 rounded-[3px] align-[-1px]" style={{ background: TINTS[i] }} /><FormattedMessage id={`hgPart${i + 1}`} /></th>
                  <td className="py-2.5 pl-3 text-right">{intl.formatNumber(i < 2 ? Math.round(p.years / 1000) * 1000 : Math.round(p.years))}</td>
                  <td className="py-2.5 pl-3 text-right">{people(p.people)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="hg-print" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-6 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="hg-print" className={`${H2} scroll-mt-24`}><FormattedMessage id="hgPrintTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="hgPrintText" /></p>
          </div>
          <div className="min-w-0 md:self-center">
            <div className="flex flex-wrap gap-3">
              {['a4', 'a3'].map((paper) => <button key={paper} type="button" disabled={printing === 'Busy'} onClick={() => print(paper)} data-umami-event="hourglass-poster" data-umami-event-paper={paper} className={MAIN}><FormattedMessage id={`hgPrint_${paper}`} /></button>)}
            </div>
            <p aria-live="polite" className="mt-3 min-h-[3.2em] max-w-[52ch] text-(--soft)"><FormattedMessage id={`hgPrint${printing || (known ? 'You' : 'Hint')}`} /></p>
          </div>
        </div>
      </section>

      <section aria-labelledby="hg-facts" className={`bg-[#ffc98a] text-[#2b1405] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="hg-facts" className={H2}><FormattedMessage id="hgFactTitle" /></h2>
          <ul className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {FACTS.map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`hgFact${i}`} /></h3>
                <p className="mt-2 max-w-[42ch]"><FormattedMessage id={`hgFact${i}Text`} /></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section>
        <Words title="hgAboutTitle" texts={['hgAbout1', 'hgAbout2', 'hgAbout3']} values={{ owid: cited(OWID), prb: cited(PRB), un: cited(UN) }} />
        <Guide title="hgGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="hgMadeTitle" texts={['hgMade1', 'hgMade2']} values={{ zebra: inside(projectPath(lang, 'turing-patterns')) }} />
        <div className="min-w-0">
          <h2 className={H2}><FormattedMessage id="hgSimpleTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="hgSimple1" /></p>
          <p className={SOFT}><FormattedMessage id="hgSimple2" /></p>
          <p className={SOFT}><FormattedMessage id="hgSimple3" /></p>
          <p className={SOFT}><FormattedMessage id="hgSimple4" /></p>
        </div>
      </Section>
    </Page>
  );
}
