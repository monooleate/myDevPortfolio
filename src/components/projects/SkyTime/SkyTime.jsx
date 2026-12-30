import { useEffect, useMemo, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { EPOCH, SPAN, apart, apply, bestNight, facing, poleOfEquator, round, sceneOf, slideOf, starAt, tiltOf, yearsOf, zoomOf } from './astro';
import { createSky } from './renderer';
import { drawSky, middle, starUnder } from './overlay';
import { CONSTELLATIONS, constellation, starName } from './names';
import META from './stars.json';
import starsUrl from './stars.bin?url';
import { fit } from '../lab/canvas';
import { BTN, FOCUS, Figure, Guide, H2, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#f2f4fa] [--alt:#e4e8f3] [--panel:#ffffff] [--ink:#121829] [--soft:#4a546e] [--line:#8089a3] [--hot:#3346b8] [--on-hot:#ffffff]'
  + ' dark:[--bg:#090b16] dark:[--alt:#11152a] dark:[--panel:#171c33] dark:[--ink:#eef1fc] dark:[--soft:#b3bbd4] dark:[--line:#5a6585] dark:[--hot:#ffc46b] dark:[--on-hot:#2a1800]';
const HOME = { latitude: 47.5, east: 19.04 }; // Budapest
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const PACE = [150, 0.4]; // the years run at least 150 a second, and 40% of their distance from today: 18 seconds to the end
const NIGHT = 36; // seconds for a whole day of sky
const LY = 3.26156; // light-years in a parsec
const DEG = 180 / Math.PI;
const NAMES = new Map(META.names);
const LETTERS = new Map(META.bayer);
const STAR = Object.fromEntries(META.names.map(([i, name]) => [name, i]));
const figureOf = (id) => META.figures.find((f) => f.id === id);
// stops in time; `year` 0 is 1 BC, `shift` counts from today
const STOPS = [
  { id: 'today' },
  { id: 'thuban', year: -2599, star: STAR.Thuban, pole: true, field: 62 },
  { id: 'cross', year: -4999, con: 'Cru', field: 80, home: true },
  { id: 'vega', year: 13600, star: STAR.Vega, pole: true, field: 70 },
  { id: 'before', shift: -100000, con: 'UMa', field: 78, ghost: true },
  { id: 'after', shift: 100000, con: 'UMa', field: 78, ghost: true },
];
const LOOKS = [['n', 0, 0.5], ['e', 0.5, 0.5], ['s', 1, 0.5], ['w', 1.5, 0.5], ['up', 1, 1.56]];
const GUIDE = ['stGuideDrag', 'stGuideYear', 'stGuideStops', 'stGuideNight', 'stGuideFind', 'stGuideStar', 'stGuideAlm', 'stGuidePlace'];
const WIKI = 'https://en.wikipedia.org/wiki/';
const LINKS = {
  hyg: cited('https://www.astronexus.com/projects/hyg'),
  stel: cited('https://github.com/Stellarium/stellarium-skycultures'),
  prec: cited('https://doi.org/10.1051/0004-6361/201117274'),
  erfa: cited('https://github.com/liberfa/erfa'),
  axial: cited(`${WIKI}Axial_precession`), motion: cited(`${WIKI}Proper_motion`), group: cited(`${WIKI}Ursa_Major_moving_group`), thuban: cited(`${WIKI}Thuban`),
};

// the colour of a star from its B-V index, as the shader paints it, and the word for it
const blend = (a, b, x, from, to) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return `rgb(${a.map((v, k) => Math.round(255 * (v + (b[k] - v) * t * t * (3 - 2 * t)))).join(' ')})`;
};
const colourOf = (ci) => (ci < 0.3 ? blend([0.6, 0.73, 1], [1, 0.98, 0.95], ci, -0.3, 0.3) : ci < 1 ? blend([1, 0.98, 0.95], [1, 0.86, 0.6], ci, 0.3, 1) : blend([1, 0.86, 0.6], [1, 0.64, 0.4], ci, 1, 1.8));
const hueOf = (ci) => [-0.02, 0.3, 0.58, 0.81, 1.4].filter((edge) => ci >= edge).length; // the classes B, A, F, G, K, M
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); // a search does not mind accents
const ROUND = 'cursor-pointer rounded-full border border-white/50 bg-black/55 text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'; // a button on the sky
const ease = (t) => t * t * (3 - 2 * t);
const turn = (a) => ((a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; // the short way round
const dayOf = (date) => MONTHS.slice(0, date.getMonth()).reduce((a, b) => a + b, 0) + Math.min(date.getDate(), MONTHS[date.getMonth()]) - 1;
const timeOf = (sim) => ({ year: sim.thisYear + sim.shift, day: sim.day + (sim.clock / 60 - sim.zone) / 24, east: sim.east, latitude: sim.latitude, az: sim.az, alt: sim.alt, exact: sim.shift === 0 });
const limitOf = (zoom) => Math.min(6.6, Math.max(4.7, 5.3 + 2.2 * Math.log10(zoom / 350)));

function createSim() {
  const now = new Date();
  const year = now.getFullYear();
  const winter = -Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset()) / 60;
  const home = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Budapest';
  const sim = { gl: null, stars: null, env: null, dirty: true, thisYear: year, shift: 0, day: 0, clock: 0, zone: -now.getTimezoneOffset() / 60, latitude: HOME.latitude, east: home ? HOME.east : winter * 15,
    az: Math.PI, alt: 0.62, field: 110, play: '', follow: null, glide: null, beat: 0, look: {} };
  sim.toNow = () => {
    const date = new Date();
    Object.assign(sim, { shift: 0, day: dayOf(date), clock: date.getHours() * 60 + date.getMinutes() });
    if (sceneOf(timeOf(sim)).sun[2] > -0.2) sim.clock = 22 * 60; // by day we show the coming night
  };
  sim.toNow();
  return sim;
}

/** What that year's sky is known for. */
function factsOf(stars, when) {
  const pole = poleOfEquator(when);
  let north = null;
  let top = null;
  for (let i = 0; i < 700; i++) {
    const s = starAt(stars, i, when - EPOCH);
    if (!top || s.mag < top.mag) top = { i, mag: s.mag };
    if (s.mag > 3.6) continue;
    const off = apart(s.to, pole);
    if (!north || off < north.off) north = { i, off };
  }
  return { north, top, tilt: tiltOf(when) * DEG };
}

export default function SkyTime() {
  const intl = useIntl();
  const { lang } = useParams();
  const sceneRef = useRef(null);
  const topRef = useRef(null);
  const headRef = useRef(null);
  const skyRef = useRef(null);
  const titleRef = useRef(null);
  const panelRef = useRef(null);
  const touch = useRef({ at: new Map(), moved: 0 });
  const [sim] = useState(createSim);
  const read = () => ({ shift: sim.shift, day: sim.day, clock: sim.clock, latitude: sim.latitude, field: sim.field, play: sim.play });
  const [now, setNow] = useState(read);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lines, setLines] = useState(true);
  const [names, setNames] = useState(true);
  const [ghost, setGhost] = useState(false);
  const [through, setThrough] = useState(false);
  const [pick, setPick] = useState(-1);
  const [con, setCon] = useState('');
  const [stop, setStop] = useState('today');
  const [note, setNote] = useState('');
  const [full, setFull] = useState(false); // the sky fills the screen
  const [query, setQuery] = useState('');
  const sync = () => {
    sim.dirty = true;
    setNow(read());
  };

  const t = (id, values) => intl.formatMessage({ id }, values);
  const n = (v, digits = 0) => intl.formatNumber(v, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const yearText = (shift) => {
    const year = sim.thisYear + shift;
    const far = Math.abs(shift);
    const step = far >= 100000 ? 1000 : far >= 10000 ? 100 : far >= 1000 ? 10 : 1;
    const whole = (v) => Math.round(v / step) * step;
    return year > 0.5 ? (whole(year) < 10000 ? String(whole(year)) : t('stYearAD', { n: n(whole(year)) })) : t('stYearBC', { n: n(whole(1 - year)) });
  };
  const dateText = (day) => intl.formatDate(Date.UTC(2001, 0, 1 + day), { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const clockText = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
  const nameOf = (i) => (NAMES.has(i) ? starName(NAMES.get(i), lang) : LETTERS.has(i) ? `${LETTERS.get(i)} ${CONSTELLATIONS[META.cons[META.of[i]]][0]}` : '');

  // ---- moving about ------------------------------------------------------------
  const aim = (follow, scene) => (follow.pole ? scene.pole : follow.con ? middle(sim.stars, figureOf(follow.con), scene.years) : starAt(sim.stars, follow.star, scene.years).to);
  const lookAt = (to, follow = null, field = sim.field) => {
    sim.follow = follow;
    sim.glide = { from: [sim.az, sim.alt, sim.field], to: [...to, field], t: calm() ? 1 : 0, ms: 900 };
    sim.dirty = true;
  };
  /** Turns to what is followed; opens the ground if it is under the horizon. */
  const turnTo = (follow, field) => {
    const scene = sceneOf(timeOf(sim));
    const to = facing(apply(scene.ground, aim(follow, scene)));
    const under = to[1] < 0.03;
    if (under) setThrough(true);
    lookAt(to, follow, field);
    return under;
  };
  const free = () => {
    sim.play = '';
    sim.glide = null;
    setNote('');
  };
  const setShift = (shift) => {
    free();
    setStop('');
    sim.shift = Math.max(-SPAN, Math.min(SPAN, shift));
    sync();
  };
  const play = (kind) => {
    const on = sim.play !== kind;
    free();
    if (kind !== 'night') setStop('');
    if (on && kind === 'past' && sim.shift <= -SPAN) sim.shift = 0;
    if (on && kind === 'future' && sim.shift >= SPAN) sim.shift = 0;
    sim.play = on ? kind : '';
    sync();
  };
  const toNow = () => {
    free();
    sim.toNow();
    sim.follow = null;
    setStop('today');
    setPick(-1);
    setCon('');
    setGhost(false);
    setThrough(false);
    lookAt([Math.PI, 0.62], null, 110);
    sync();
  };
  const toNight = (to) => { // the date and hour when a direction is best seen
    const night = bestNight({ year: sim.thisYear + sim.shift, east: sim.east, latitude: sim.latitude, zone: sim.zone }, to);
    if (night) Object.assign(sim, { day: night.day, clock: night.minutes });
    return night;
  };
  const goStop = (s) => {
    if (s.id === 'today') return toNow();
    free();
    if (s.home) Object.assign(sim, HOME);
    sim.shift = s.shift ?? s.year - sim.thisYear;
    const years = sim.thisYear + sim.shift - EPOCH;
    toNight(s.con ? middle(sim.stars, figureOf(s.con), years) : starAt(sim.stars, s.star, years).to);
    setStop(s.id);
    setPick(s.star ?? -1);
    setCon(s.con ?? '');
    setGhost(Boolean(s.ghost));
    setThrough(false);
    turnTo(s.pole ? { pole: true } : { con: s.con }, s.field);
    sync();
    headRef.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    return undefined;
  };
  const find = (id) => {
    free();
    setCon(id);
    setPick(-1);
    if (id && turnTo({ con: id })) setNote('stBelow');
    sync();
  };
  const best = () => {
    free();
    setStop('');
    const follow = pick >= 0 ? { star: pick } : { con };
    const scene = sceneOf(timeOf(sim));
    if (toNight(aim(follow, scene))) turnTo(follow);
    else setNote('stNever');
    sync();
  };
  const show = (i) => { // a star of the almanac
    free();
    setPick(i);
    setCon(META.cons[META.of[i]] ?? '');
    if (turnTo({ star: i }, Math.min(sim.field, 70))) setNote('stBelow');
    sync();
    headRef.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  };
  const locate = () => {
    setNote('');
    if (!navigator.geolocation) return setNote('stNoPlace');
    return navigator.geolocation.getCurrentPosition(({ coords }) => {
      Object.assign(sim, { latitude: Math.round(coords.latitude * 10) / 10, east: coords.longitude });
      sync();
    }, () => setNote('stNoPlace'), { maximumAge: 3600000, timeout: 10000 });
  };
  const toFull = () => { // the real full screen where the browser has it (not on iPhones), else the whole window
    const sky = skyRef.current;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (!full && sky.requestFullscreen) {
      const fill = () => setFull(true); // refused or never answered (an embedded browser): the window will do
      sky.requestFullscreen().then(fill, fill);
      setTimeout(fill, 600);
    } else setFull(!full);
  };
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === skyRef.current);
    const leave = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener('fullscreenchange', changed);
    document.addEventListener('keydown', leave);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      document.removeEventListener('keydown', leave);
    };
  }, []);
  const zoomBy = (factor) => {
    sim.field = Math.max(25, Math.min(150, sim.field * factor));
    sync();
  };

  // ---- the pointer ---------------------------------------------------------------
  const place = (e) => {
    const box = sceneRef.current.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const down = (e) => {
    if (e.target.closest('a, button, select, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const hold = touch.current;
    if (!hold.at.size) hold.moved = 0;
    hold.at.set(e.pointerId, place(e));
  };
  const move = (e) => {
    const hold = touch.current;
    const before = hold.at.get(e.pointerId);
    if (!before || !sim.env) return;
    const here = place(e);
    if (hold.at.size === 1) {
      const [dx, dy] = [here[0] - before[0], here[1] - before[1]];
      hold.moved += Math.abs(dx) + Math.abs(dy);
      if (hold.moved > 5) {
        sim.follow = null;
        sim.glide = null;
        sim.az = (sim.az - dx / sim.env.zoom / Math.max(0.3, Math.cos(sim.alt)) + 2 * Math.PI) % (2 * Math.PI);
        sim.alt = Math.max(-1.5, Math.min(1.56, sim.alt + dy / sim.env.zoom));
        sim.dirty = true;
      }
    } else if (hold.at.size === 2) { // two fingers: nearer and farther
      const other = [...hold.at.entries()].find(([id]) => id !== e.pointerId)[1];
      const gap = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]);
      hold.moved += 10;
      if (gap(here) > 20) zoomBy(gap(before) / gap(here));
    }
    hold.at.set(e.pointerId, here);
  };
  const up = (e) => {
    const hold = touch.current;
    if (!hold.at.delete(e.pointerId) || hold.at.size || hold.moved > 5 || !sim.env) return;
    const [x, y] = place(e);
    const i = starUnder(sim.env, x, y, { limit: limitOf(sim.env.zoom), solid: !through });
    setPick(i);
    setCon(i >= 0 ? META.cons[META.of[i]] ?? '' : '');
    setNote('');
  };
  const keys = (e) => {
    const by = { ArrowLeft: [-0.07, 0], ArrowRight: [0.07, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] }[e.key];
    if (by) {
      sim.follow = null;
      sim.glide = null;
      sim.az = (sim.az + by[0] + 2 * Math.PI) % (2 * Math.PI);
      sim.alt = Math.max(-1.5, Math.min(1.56, sim.alt + by[1]));
      sim.dirty = true;
    } else if (e.key === '+' || e.key === '=') zoomBy(0.87);
    else if (e.key === '-') zoomBy(1.15);
    else return;
    e.preventDefault();
  };

  // ---- the picture ---------------------------------------------------------------
  useEffect(() => {
    const canvas = sceneRef.current;
    let gl = null;
    let gone = false;
    fetch(starsUrl).then((answer) => {
      if (!answer.ok) throw new Error(`stars: ${answer.status}`);
      return answer.arrayBuffer();
    }).then((bytes) => {
      if (gone) return;
      sim.stars = new Float32Array(bytes);
      gl = createSky(canvas, sim.stars);
      sim.gl = gl;
      sim.dirty = true;
      setReady(true);
    }).catch((e) => {
      console.error(e);
      setFailed(true);
    });
    const watch = new ResizeObserver(() => { sim.dirty = true; });
    watch.observe(canvas);
    const lost = (e) => {
      e.preventDefault();
      sim.gl = null;
      setFailed(true);
    };
    const wheel = (e) => { // over the sky the wheel brings it nearer (owner's decision); the page scrolls beside it
      e.preventDefault();
      const notch = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; // lines or pixels
      sim.glide = null;
      sim.field = Math.max(25, Math.min(150, sim.field * Math.exp(notch * (e.ctrlKey ? 0.01 : 0.0015)))); // ctrl: a pinch on the touchpad
      sim.dirty = true;
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.parentElement.addEventListener('wheel', wheel, { passive: false });
    return () => {
      gone = true;
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.parentElement.removeEventListener('wheel', wheel);
      sim.gl = null;
      gl?.dispose();
    };
  }, [sim]);
  useEffect(() => {
    sim.look = { lines, names, ghost, solid: !through, pick, con, lang, pickName: pick >= 0 ? nameOf(pick) : '', today: sim.thisYear - EPOCH,
      words: { n: t('stN'), e: t('stE'), s: t('stS'), w: t('stW'), north: t('stPoleN'), south: t('stPoleS') } };
  });
  useEffect(() => { sim.dirty = true; }, [sim, lines, names, ghost, through, pick, con, lang]);

  useLoop([sceneRef], (ms) => {
    if (!sim.gl) return;
    const dt = ms / 1000;
    if (sim.play === 'night') {
      sim.clock += (1440 * dt) / NIGHT;
      if (sim.clock >= 1440) {
        sim.clock -= 1440;
        sim.day = (sim.day + 1) % 365;
      }
      sim.dirty = true;
    } else if (sim.play) {
      const step = Math.max(PACE[0], Math.abs(sim.shift) * PACE[1]) * dt;
      sim.shift = Math.max(-SPAN, Math.min(SPAN, sim.shift + (sim.play === 'past' ? -step : step)));
      if (Math.abs(sim.shift) >= SPAN) sim.play = '';
      sim.dirty = true;
    }
    if (!sim.dirty) return;
    sim.dirty = false;
    let scene = sceneOf(timeOf(sim));
    if (sim.follow || sim.glide) {
      const to = sim.follow ? facing(apply(scene.ground, aim(sim.follow, scene))) : sim.glide.to;
      const way = sim.glide;
      if (way) {
        way.t = Math.min(1, way.t + ms / way.ms);
        const k = ease(way.t);
        sim.az = (way.from[0] + turn(to[0] - way.from[0]) * k + 2 * Math.PI) % (2 * Math.PI);
        sim.alt = way.from[1] + (to[1] - way.from[1]) * k;
        sim.field = way.from[2] + (way.to[2] - way.from[2]) * k;
        if (way.t >= 1) sim.glide = null;
        sim.dirty = true;
      } else [sim.az, sim.alt] = to;
      scene = sceneOf(timeOf(sim));
    }
    const canvas = sceneRef.current;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const zoom = zoomOf(sim.field, w, h);
    const limit = limitOf(zoom);
    sim.env = { scene, zoom, w, h, stars: sim.stars, meta: META };
    sim.gl.show(scene, { zoom, earth: sim.look.solid ? 1 : 0.4, limit });
    const box = canvas.getBoundingClientRect();
    const kept = [titleRef, panelRef].map((ref) => ref.current.getBoundingClientRect()).map((r) => [r.left - box.left - 8, r.top - box.top - 8, r.right - box.left + 8, r.bottom - box.top + 4]);
    drawSky(fit(topRef.current).g, sim.env, { ...sim.look, limit, kept, count: sim.field > 95 ? 22 : sim.field > 55 ? 60 : 200 });
    sim.beat += ms;
    if (sim.beat > 110 || (!sim.play && !sim.glide)) {
      sim.beat = 0;
      setNow(read());
    }
  });

  // ---- what is said about it -----------------------------------------------------
  const when = sim.thisYear + now.shift;
  const years = when - EPOCH;
  const today = sim.thisYear - EPOCH;
  const changed = Math.abs(now.shift) > 300;
  const facts = ready ? factsOf(sim.stars, when) : null;
  const chosen = ready && pick >= 0 ? { then: starAt(sim.stars, pick, years), now: starAt(sim.stars, pick, today), far: Math.hypot(sim.stars[pick * 8], sim.stars[pick * 8 + 1], sim.stars[pick * 8 + 2]) > 9e4 } : null;
  const height = () => { // of the chosen constellation over the horizon, in degrees
    const scene = sceneOf(timeOf(sim));
    return Math.asin(apply(scene.ground, middle(sim.stars, figureOf(con), scene.years))[2]) * DEG;
  };
  const list = META.figures.map((f) => [f.id, constellation(f.id, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang));
  const mag = (v) => n(Math.abs(v) < 0.05 ? 0 : v, 1).replace('-', '−');
  const era = Math.round(years / 50) * 50; // the almanac need not follow every single year
  const almanac = useMemo(() => (ready ? META.names.map(([i, name]) => {
    const s = starAt(sim.stars, i, era);
    const con = META.cons[META.of[i]];
    const own = starName(name, lang);
    return { i, name: own, sign: LETTERS.has(i) && con ? `${LETTERS.get(i)} ${con}` : '', con: con ? constellation(con, lang) : '', mag: s.mag, ly: s.dist > 9e4 ? 0 : s.dist * LY, ci: sim.stars[i * 8 + 7],
      words: plain(`${own} ${name} ${con ? `${CONSTELLATIONS[con].join(' ')} ${con}` : ''}`) };
  }).sort((a, b) => a.mag - b.mag) : []), [ready, era, lang, sim]);
  const rows = almanac.filter((r) => r.words.includes(plain(query.trim())));

  return (
    <Page theme={THEME}>
      <header ref={headRef} className="flex scroll-mt-16 flex-col">
        <div ref={skyRef} role="group" tabIndex={0} aria-label={t('stSkyLabel')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => touch.current.at.delete(e.pointerId)} onKeyDown={keys}
          className={`${full ? 'fixed inset-0 z-[9999] h-full' : 'relative h-[min(128vw,66svh)] min-h-[430px] lg:h-[max(520px,calc(100svh-17rem))]'} isolate cursor-grab touch-none select-none overflow-hidden bg-[#03040b] active:cursor-grabbing ${FOCUS} focus-visible:-outline-offset-2 focus-visible:outline-white`}>
          <canvas ref={sceneRef} role="img" aria-label={t('stCanvasLabel')} className="absolute inset-0 block h-full w-full" />
          <canvas ref={topRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-[linear-gradient(#000a,#0005_55%,#0000)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 text-white [text-shadow:0_1px_3px_#000a,0_0_22px_#000c]">
            <div className={WRAP}>
              <div ref={titleRef} className="w-fit">
              <Link to={projectPath(lang)} className={`pointer-events-auto mt-4 inline-block py-2 underline underline-offset-[3px] ${FOCUS} focus-visible:outline-current`}><FormattedMessage id="navProjects" /></Link>
              <h1 className="text-[clamp(20px,2vw,28px)] font-semibold leading-tight"><FormattedMessage id="stTitle" /></h1>
              <p className="mt-2 text-[clamp(44px,6.4vw,92px)] font-semibold leading-[.95] tracking-tight tabular-nums">{yearText(now.shift)}</p>
              <p className="mt-1 text-[17px] font-medium">
                {Math.abs(now.shift) < 0.5 ? t('stNowLine') : t(now.shift < 0 ? 'stAgo' : 'stAhead', { count: round(now.shift), years: n(round(now.shift)) })}{' · '}{dateText(now.day)}, {clockText(now.clock)}
              </p>
              </div>
              <div ref={panelRef} aria-live="polite" className="mt-3 w-fit max-w-[32ch] text-[15px] leading-snug lg:absolute lg:right-[max(40px,calc(50%-580px))] lg:top-6 lg:mt-0 lg:w-[30ch] lg:text-base">
                {chosen ? (
                  <>
                    <h2 className="text-[clamp(20px,2.1vw,28px)] font-semibold leading-[1.12]">{nameOf(pick) || t('stNoName')}</h2>
                    {META.of[pick] >= 0 && <p className="mt-1"><FormattedMessage id="stIn" values={{ con: constellation(META.cons[META.of[pick]], lang) }} /></p>}
                    <p><FormattedMessage id="stBright" values={{ mag: mag(chosen.then.mag) }} />{changed && Math.abs(chosen.then.mag - chosen.now.mag) >= 0.05 && <> (<FormattedMessage id="stWas" values={{ value: mag(chosen.now.mag) }} />)</>}</p>
                    {chosen.far ? <p><FormattedMessage id="stFar" /></p> : (
                      <p><FormattedMessage id="stDist" values={{ ly: n(chosen.then.dist * LY, chosen.then.dist < 30 ? 1 : 0) }} />{changed && Math.abs(chosen.then.dist / chosen.now.dist - 1) > 0.005 && <> (<FormattedMessage id="stWas" values={{ value: n(chosen.now.dist * LY, chosen.now.dist < 30 ? 1 : 0) }} />)</>}</p>
                    )}
                    {changed && !chosen.far && <p><FormattedMessage id="stMoved" values={{ deg: n(apart(chosen.then.to, chosen.now.to), 1) }} /></p>}
                  </>
                ) : con && ready ? (
                  <>
                    <h2 className="text-[clamp(20px,2.1vw,28px)] font-semibold leading-[1.12]">{constellation(con, lang)}</h2>
                    <p className="mt-1">{CONSTELLATIONS[con][0]}{lang !== 'hu' && `, ${CONSTELLATIONS[con][1]}`}</p>
                    <p>{height() > 0 ? t('stUp', { deg: n(height()) }) : t('stDown')}</p>
                  </>
                ) : ready && <p><FormattedMessage id="stHint" /></p>}
                {(chosen || (con && ready)) && (
                  <p className="pointer-events-auto mt-2 flex flex-wrap gap-2 [text-shadow:none]">
                    <button type="button" onClick={best} className={`min-h-9 px-3.5 text-[15px] font-medium ${ROUND}`}><FormattedMessage id="stBest" /></button>
                    <button type="button" onClick={() => { setPick(-1); setCon(''); sim.follow = null; setNote(''); }} className={`min-h-9 px-3.5 text-[15px] font-medium ${ROUND}`}><FormattedMessage id="stClose" /></button>
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className={`absolute right-3 flex flex-col gap-2 ${full ? 'bottom-20' : 'bottom-3'}`}>
            <button type="button" aria-label={t(full ? 'stFullOff' : 'stFull')} aria-pressed={full} onClick={toFull} className={`grid size-11 place-items-center ${ROUND}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2"><path d={full ? 'M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5' : 'M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5'} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            {[['+', 0.8, 'stNearer'], ['−', 1.25, 'stFarther']].map(([sign, factor, label]) => (
              <button key={label} type="button" aria-label={t(label)} onClick={() => zoomBy(factor)} className={`size-11 text-xl font-semibold leading-none ${ROUND}`}>{sign}</button>
            ))}
          </div>
          {full && ( // on the full screen the years stay at hand
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-[linear-gradient(#0000,#000c)] px-3 pb-3 pt-8">
              <button type="button" aria-pressed={now.play === 'past'} onClick={() => play('past')} className={`min-h-11 shrink-0 px-4 font-medium aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black ${ROUND}`}><FormattedMessage id="stPastShort" /></button>
              <input type="range" aria-label={t('stYear')} aria-valuetext={yearText(now.shift)} min={-1000} max={1000} value={Math.round(slideOf(now.shift) * 1000)} onChange={(e) => setShift(Math.round(yearsOf(Number(e.target.value) / 1000)))} className="m-0 h-11 min-w-0 flex-1 cursor-pointer accent-[#ffc46b]" />
              <button type="button" aria-pressed={now.play === 'future'} onClick={() => play('future')} className={`min-h-11 shrink-0 px-4 font-medium aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black ${ROUND}`}><FormattedMessage id="stFutureShort" /></button>
            </div>
          )}
          {!ready && !failed && <p className="absolute inset-x-4 bottom-8 mx-auto w-fit text-white"><FormattedMessage id="stLoading" /></p>}
          {failed && <p className="absolute inset-x-4 bottom-6 mx-auto w-fit max-w-[44ch] rounded-xl bg-(--panel) p-5"><FormattedMessage id="stNoGl" /></p>}
        </div>

        <section aria-label={t('stControls')} className={`${WRAP} grid w-full grid-cols-1 gap-x-12 gap-y-6 pb-8 pt-5 lg:grid-cols-[1fr_1.1fr]`}>
          <div className="min-w-0">
            <div role="group" aria-label={t('stStops')} className="flex flex-wrap gap-2">
              {STOPS.map((s) => <button key={s.id} type="button" aria-pressed={stop === s.id} disabled={!ready} onClick={() => goStop(s)} className={BTN}><FormattedMessage id={`stStop_${s.id}`} /></button>)}
            </div>
            <div aria-live="polite" className="mt-3 min-h-[9.5em] sm:min-h-[7em]">
              {stop && (
                <>
                  <p className="font-semibold text-(--hot)"><FormattedMessage id={`stS_${stop}`} /></p>
                  <p className="mt-0.5 max-w-[62ch]"><FormattedMessage id={`stT_${stop}`} /></p>
                </>
              )}
              {note && <p className="mt-1 max-w-[62ch] text-(--soft)"><FormattedMessage id={note} /></p>}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <label htmlFor="st-find" className="font-medium"><FormattedMessage id="stFind" /></label>
              <select id="st-find" value={con} disabled={!ready} onChange={(e) => find(e.target.value)} className={`h-11 max-w-full cursor-pointer rounded-xl border border-(--line) bg-(--panel) px-3 text-(--ink) ${FOCUS}`}>
                <option value="">{t('stFindNone')}</option>
                {list.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <div role="group" aria-label={t('stLook')} className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-medium"><FormattedMessage id="stLook" /></span>
              {LOOKS.map(([id, az, alt]) => <button key={id} type="button" onClick={() => { free(); lookAt([az * Math.PI, alt]); }} className={BTN}><FormattedMessage id={`stLook_${id}`} /></button>)}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Toggle on={lines} onClick={() => setLines(!lines)} label="stLines" />
              <Toggle on={names} onClick={() => setNames(!names)} label="stNames" />
              <Toggle on={ghost} onClick={() => setGhost(!ghost)} label="stGhost" />
              <Toggle on={through} onClick={() => setThrough(!through)} label="stThrough" />
            </div>
          </div>
          <div className="min-w-0">
            <Slider id="st-year" label="stYear" out={yearText(now.shift)} aria-valuetext={yearText(now.shift)} min={-1000} max={1000} value={Math.round(slideOf(now.shift) * 1000)} onChange={(v) => setShift(Math.round(yearsOf(v / 1000)))} />
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={now.play === 'past'} onClick={() => play('past')} className={BTN}><FormattedMessage id="stPast" /></button>
              <button type="button" aria-pressed={now.play === 'future'} onClick={() => play('future')} className={BTN}><FormattedMessage id="stFuture" /></button>
              <button type="button" onClick={toNow} className={`${MAIN} min-w-[96px]`}><FormattedMessage id="stToday" /></button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <Slider id="st-date" label="stDate" out={dateText(now.day)} aria-valuetext={dateText(now.day)} min={0} max={364} value={now.day} onChange={(v) => { free(); setStop(''); sim.day = v; sync(); }} />
              <Slider id="st-clock" label="stClock" out={clockText(now.clock)} aria-valuetext={clockText(now.clock)} min={0} max={1435} step={5} value={Math.round(now.clock / 5) * 5} onChange={(v) => { free(); setStop(''); sim.clock = v; sync(); }} />
              <Slider id="st-lat" label="stLat" out={t(now.latitude < 0 ? 'stSouthLat' : 'stNorthLat', { deg: n(Math.abs(now.latitude), 1) })} min={-90} max={90} value={Math.round(now.latitude)} onChange={(v) => { free(); sim.latitude = v; sync(); }} />
              <Slider id="st-field" label="stField" out={`${n(now.field)}°`} min={25} max={150} value={Math.round(now.field)} onChange={(v) => { sim.glide = null; sim.field = v; sync(); }} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={now.play === 'night'} onClick={() => play('night')} className={BTN}><FormattedMessage id="stNight" /></button>
              <button type="button" onClick={locate} className={BTN}><FormattedMessage id="stPlace" /></button>
            </div>
          </div>
        </section>
      </header>

      <section aria-labelledby="st-facts" className={`bg-(--alt) ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.15fr]`}>
          <div className="min-w-0">
            <h2 id="st-facts" className={H2}><FormattedMessage id="stFactsTitle" values={{ year: yearText(now.shift) }} /></h2>
            <p className={SOFT}><FormattedMessage id="stFactsText" /></p>
          </div>
          <dl className="grid grid-cols-1 gap-x-10 gap-y-6 self-center sm:grid-cols-3">
            <Figure label="stFigPole">{facts ? <>{nameOf(facts.north.i) || '–'}<span className="block text-base font-medium text-(--soft)"><FormattedMessage id="stFromPole" values={{ deg: n(facts.north.off, 1) }} /></span></> : '…'}</Figure>
            <Figure label="stFigTop">{facts ? <>{nameOf(facts.top.i) || '–'}<span className="block text-base font-medium text-(--soft)"><FormattedMessage id="stMag" values={{ mag: mag(facts.top.mag) }} /></span></> : '…'}</Figure>
            <Figure label="stFigTilt">{facts ? `${n(facts.tilt, 2)}°` : '…'}<span className="block text-base font-medium text-(--soft)"><FormattedMessage id="stTiltNow" /></span></Figure>
          </dl>
        </div>
      </section>

      <section aria-labelledby="st-three" className={`bg-[#141a44] text-[#f1f3ff] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="st-three" className={H2}><FormattedMessage id="stFactTitle" /></h2>
          <ul className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`stFact${i}`} /></h3>
                <p className="mt-2 max-w-[42ch]"><FormattedMessage id={`stFact${i}Text`} /></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="st-alm" className={PAD}>
        <div className={WRAP}>
          <div className="grid grid-cols-1 items-end gap-x-14 gap-y-5 md:grid-cols-2">
            <div className="min-w-0">
              <h2 id="st-alm" className={H2}><FormattedMessage id="stAlmTitle" /></h2>
              <p className={SOFT}><FormattedMessage id="stAlmText" /></p>
            </div>
            <label htmlFor="st-search" className="block min-w-0 font-medium">
              <FormattedMessage id="stAlmSearch" />
              <input id="st-search" type="search" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} className={`mt-1 block h-11 w-full max-w-[26rem] rounded-xl border border-(--line) bg-(--panel) px-3 font-normal text-(--ink) ${FOCUS}`} />
            </label>
          </div>
          <div role="region" tabIndex={0} aria-labelledby="st-alm" className={`mt-6 max-h-[31rem] overflow-y-auto rounded-xl border border-(--line)/50 ${FOCUS}`}>
            <table className="w-full text-left tabular-nums">
              <thead className="sticky top-0 bg-(--alt) text-sm text-(--soft)">
                <tr>
                  {[['stAlmName', 'pl-3'], ['stAlmSign', 'hidden sm:table-cell'], ['stAlmCon', ''], ['stAlmMag', 'text-right'], ['stAlmDist', 'pr-3 text-right'], ['stAlmHue', 'hidden pr-3 md:table-cell']].map(([id, more]) => <th key={id} scope="col" className={`py-2 font-medium ${more}`}><FormattedMessage id={id} /></th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.i} className={`border-t border-(--line)/40 ${r.i === pick ? 'bg-(--alt)' : ''}`}>
                    <th scope="row" className="py-1 pl-3 font-medium">
                      <button type="button" onClick={() => show(r.i)} className={`inline-flex min-h-9 cursor-pointer items-center gap-2.5 text-left underline-offset-[3px] hover:text-(--hot) hover:underline ${FOCUS}`}>
                        <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-[#0b0e1c] p-[2px] ring-1 ring-(--line)"><span className="block size-full rounded-full" style={{ background: colourOf(r.ci) }} /></span>{r.name}
                      </button>
                    </th>
                    <td className="hidden whitespace-nowrap sm:table-cell">{r.sign}</td>
                    <td>{r.con}</td>
                    <td className="text-right">{mag(r.mag)}</td>
                    <td className="whitespace-nowrap pr-3 text-right">{r.ly ? t('stLy', { ly: n(r.ly, r.ly < 100 ? 1 : 0) }) : '–'}</td>
                    <td className="hidden pr-3 md:table-cell"><FormattedMessage id={`stHue_${hueOf(r.ci)}`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ready && !rows.length && <p className="p-4 text-(--soft)"><FormattedMessage id="stAlmNone" /></p>}
          </div>
        </div>
      </section>

      <Section alt>
        <Words title="stAboutTitle" texts={['stLead', 'stAbout1', 'stAbout2']} values={{ ...LINKS, road: inside(projectPath(lang, 'sixty-kilometres')) }} />
        <Guide title="stGuideTitle" items={GUIDE} />
      </Section>
      <Section>
        <Words title="stMadeTitle" texts={['stMade1', 'stMade2', 'stMade3']} values={LINKS} />
        <Words title="stSimpleTitle" texts={['stSimple1', 'stSimple2', 'stSimple3', 'stSimple4']} values={LINKS} />
      </Section>
    </Page>
  );
}
