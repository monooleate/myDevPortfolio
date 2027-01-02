import { useEffect, useMemo, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { EPOCH, KNOWN, SPAN, apart, apply, bestNight, facing, poleOfEquator, round, sceneOf, slideOf, starAt, tiltOf, yearsOf, zoomOf } from './astro';
import { createSky } from './renderer';
import { bodyUnder, drawSky, middle, starUnder } from './overlay';
import { PLANETS, solarSystem } from './planets';
import { CONSTELLATIONS, constellation, starName } from './names';
import { ALIASES, plain, search } from './search';
import Finder from './Finder';
import META from './stars.json';
import starsUrl from './stars.bin?url';
import { fit } from '../lab/canvas';
import { BTN, FOCUS, Figure, Guide, H2, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#f2f4fa] [--alt:#e4e8f3] [--panel:#ffffff] [--ink:#121829] [--soft:#4a546e] [--line:#8089a3] [--hot:#3346b8] [--on-hot:#ffffff]'
  + ' dark:[--bg:#090b16] dark:[--alt:#11152a] dark:[--panel:#171c33] dark:[--ink:#eef1fc] dark:[--soft:#b3bbd4] dark:[--line:#5a6585] dark:[--hot:#ffc46b] dark:[--on-hot:#2a1800]';
const NIGHTLY = '[--bg:#090b16] [--alt:#11152a] [--panel:#171c33] [--ink:#eef1fc] [--soft:#b3bbd4] [--line:#5a6585] [--hot:#ffc46b] [--on-hot:#2a1800]'; // the controls over the sky
const BODIES = ['sun', 'moon', ...PLANETS];
const KM = 149597870.7; // in an astronomical unit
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
const GUIDE = ['stGuideDrag', 'stGuideYear', 'stGuideStops', 'stGuideNight', 'stGuideFind', 'stGuideStar', 'stGuideBodies', 'stGuideAlm', 'stGuidePlace'];
const WIKI = 'https://en.wikipedia.org/wiki/';
const LINKS = {
  jpl: cited('https://ssd.jpl.nasa.gov/planets/approx_pos.html'),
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
const ROUND = 'cursor-pointer rounded-full border border-white/50 bg-black/55 text-white hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'; // a button on the sky
const SHRINK = 'transition-all duration-300 motion-reduce:transition-none'; // the title, when it steps aside
const ease = (t) => t * t * (3 - 2 * t);
const turn = (a) => ((a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; // the short way round
const dayOf = (date) => MONTHS.slice(0, date.getMonth()).reduce((a, b) => a + b, 0) + Math.min(date.getDate(), MONTHS[date.getMonth()]) - 1;
// real dates, and with them the Moon and the planets, only near our age and while the years stand still
const timeOf = (sim) => ({ year: sim.thisYear + sim.shift, day: sim.day + (sim.clock / 60 - sim.zone) / 24, east: sim.east, latitude: sim.latitude, az: sim.az, alt: sim.alt,
  exact: Math.abs(sim.thisYear + sim.shift) <= KNOWN && sim.play !== 'past' && sim.play !== 'future' });
/** The scene of the moment with the Sun, the Moon and the planets in it, where they can be told. */
function sceneNow(sim) {
  const scene = sceneOf(timeOf(sim));
  scene.bodies = scene.days === null ? null : solarSystem(scene, sim.latitude);
  if (scene.bodies) scene.sun = apply(scene.ground, scene.bodies[0].to); // the true Sun, not the mean one of the clock
  return scene;
}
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
  const seekRef = useRef(null);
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
  const [planets, setPlanets] = useState(true);
  const [body, setBody] = useState(''); // the chosen one of the Sun, the Moon and the planets
  const [open, setOpen] = useState(false); // the controls on the full screen
  const [small, setSmall] = useState(false); // the title steps aside while the sky is explored, until it is asked back
  const [seeking, setSeeking] = useState(false); // the search box over the sky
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
  const aim = (follow, scene) => (follow.pole ? scene.pole : follow.body ? scene.bodies?.find((b) => b.id === follow.body)?.to ?? scene.pole
    : follow.con ? middle(sim.stars, figureOf(follow.con), scene.years) : starAt(sim.stars, follow.star, scene.years).to);
  const lookAt = (to, follow = null, field = sim.field) => {
    sim.follow = follow;
    sim.glide = { from: [sim.az, sim.alt, sim.field], to: [...to, field], t: calm() ? 1 : 0, ms: 900 };
    sim.dirty = true;
  };
  /** Turns to what is followed; opens the ground if it is under the horizon. */
  const turnTo = (follow, field) => {
    const scene = sceneNow(sim);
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
    setBody('');
    setCon('');
    setGhost(false);
    setThrough(false);
    setSmall(false);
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
    setBody('');
    setPick(s.star ?? -1);
    setCon(s.con ?? '');
    setGhost(Boolean(s.ghost));
    setThrough(false);
    turnTo(s.pole ? { pole: true } : { con: s.con }, s.field);
    sync();
    headRef.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    return undefined;
  };
  const toSky = () => headRef.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  const find = (id) => { // a constellation, or '@' and a body
    free();
    const one = id.startsWith('@') ? id.slice(1) : '';
    setBody(one);
    setCon(one ? '' : id);
    setPick(-1);
    setSmall(true);
    if (one ? turnTo({ body: one }) : turnTo({ con: id }, Math.max(55, Math.min(80, sim.field)))) setNote('stBelow'); // the whole figure fits in
    sync();
    toSky();
  };
  const best = () => {
    free();
    setStop('');
    const follow = pick >= 0 ? { star: pick } : { con };
    const scene = sceneNow(sim);
    if (toNight(aim(follow, scene))) turnTo(follow);
    else setNote('stNever');
    sync();
  };
  const show = (i) => { // a star of the almanac
    free();
    setBody('');
    setPick(i);
    setSmall(true);
    setCon(META.cons[META.of[i]] ?? '');
    if (turnTo({ star: i }, Math.min(sim.field, 70))) setNote('stBelow');
    sync();
    toSky();
  };
  const choose = (item) => { // from the search
    setOpen(false);
    if (item.star === undefined) find(item.key);
    else show(item.star);
  };
  const endSeek = (back) => {
    setSeeking(false);
    if (back) requestAnimationFrame(() => seekRef.current?.focus({ preventScroll: true }));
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
    const sky = headRef.current; // with the controls
    if (document.fullscreenElement) document.exitFullscreen();
    else if (!full && sky.requestFullscreen) {
      const fill = () => setFull(true); // refused or never answered (an embedded browser): the window will do
      sky.requestFullscreen().then(fill, fill);
      setTimeout(fill, 600);
    } else setFull(!full);
  };
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === headRef.current);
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
    setSmall(true);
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
        setSmall(true);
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
    const one = planets && sim.env.scene.bodies ? bodyUnder(sim.env, sim.env.scene.bodies, x, y, !through) : '';
    const i = one ? -1 : starUnder(sim.env, x, y, { limit: limitOf(sim.env.zoom), solid: !through });
    setBody(one);
    sim.follow = null;
    setPick(i);
    setCon(i >= 0 ? META.cons[META.of[i]] ?? '' : '');
    setNote('');
  };
  const keys = (e) => {
    const by = { ArrowLeft: [-0.07, 0], ArrowRight: [0.07, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] }[e.key];
    if (e.target !== e.currentTarget) return; // a button on the sky has the keys
    if (by) {
      setSmall(true);
      sim.follow = null;
      sim.glide = null;
      sim.az = (sim.az + by[0] + 2 * Math.PI) % (2 * Math.PI);
      sim.alt = Math.max(-1.5, Math.min(1.56, sim.alt + by[1]));
      sim.dirty = true;
    } else if (e.key === '+' || e.key === '=') zoomBy(0.87);
    else if (e.key === '-') zoomBy(1.15);
    else if (e.key === '/' && ready) setSeeking(true);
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
      setSmall(true);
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
    sim.look = { lines, names, ghost, solid: !through, pick, con, lang, planets, body, pickName: pick >= 0 ? nameOf(pick) : '', today: sim.thisYear - EPOCH,
      words: { n: t('stN'), e: t('stE'), s: t('stS'), w: t('stW'), north: t('stPoleN'), south: t('stPoleS'), bodies: Object.fromEntries(BODIES.map((id) => [id, t(`stBody_${id}`)])) } };
  });
  useEffect(() => { sim.dirty = true; }, [sim, lines, names, ghost, through, pick, con, lang, planets, body, full, open, small]);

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
    let scene = sceneNow(sim);
    if (sim.follow?.body && !scene.bodies) sim.follow = null; // the years have run away with it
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
      scene = sceneNow(sim);
    }
    const canvas = sceneRef.current;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const zoom = zoomOf(sim.field, w, h);
    const limit = limitOf(zoom);
    sim.env = { scene, zoom, w, h, stars: sim.stars, meta: META };
    sim.gl.show(scene, { zoom, earth: sim.look.solid ? 1 : 0.4, limit });
    const box = canvas.getBoundingClientRect();
    const kept = [titleRef, panelRef].map((ref) => ref.current.getBoundingClientRect()).map((r) => [r.left - box.left - 8, r.top - box.top - 8, r.right - box.left + 8, r.bottom - box.top + 4]);
    drawSky(fit(topRef.current).g, sim.env, { ...sim.look, limit, kept, bodies: sim.look.planets ? scene.bodies : null, count: sim.field > 95 ? 22 : sim.field > 55 ? 60 : 200 });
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
  const sky = ready ? sceneNow(sim) : null;
  const high = (to) => Math.asin(apply(sky.ground, to)[2]) * DEG; // over the horizon, in degrees
  const height = () => high(middle(sim.stars, figureOf(con), sky.years));
  const one = planets && body ? sky?.bodies?.find((b) => b.id === body) : null;
  const off = Math.abs(when) > KNOWN; // too far for the Moon and the planets
  const withBodies = planets && Boolean(sky?.bodies);
  const things = useMemo(() => { // what the search knows
    const say = (id) => intl.formatMessage({ id });
    const cons = META.figures.map(({ id }) => {
      const aliases = ALIASES[id] ?? [];
      const [latin, english] = CONSTELLATIONS[id];
      return { key: id, name: constellation(id, lang), detail: `${say('stFindCon')} · ${lang === 'hu' ? latin : english}`, aliases, names: [...CONSTELLATIONS[id], english.replace(/^the /, ''), id, ...aliases] };
    }).sort((a, b) => a.name.localeCompare(b.name, lang));
    const bodies = withBodies ? BODIES.map((id) => ({ key: `@${id}`, name: say(`stBody_${id}`), detail: say('stSolar'), names: [say(`stBody_${id}`), id] })) : [];
    const stars = META.names.map(([i, name]) => {
      const con = META.cons[META.of[i]];
      return { key: `*${i}`, star: i, name: starName(name, lang), detail: `${say('stFindStar')}${con ? ` · ${constellation(con, lang)}` : ''}`, names: [starName(name, lang), name] };
    });
    return { browse: [...bodies, ...cons], cons, all: [...cons, ...bodies, ...stars] };
  }, [intl, lang, withBodies]);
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
  const figures = search(things.cons, query, 6); // the constellations that answer the search of the almanac

  return (
    <Page theme={THEME}>
      <header ref={headRef} className={full ? 'fixed inset-0 z-[9999] bg-[#03040b]' : 'relative flex scroll-mt-16 flex-col'}>
        <div ref={skyRef} role="group" tabIndex={0} aria-label={t('stSkyLabel')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => touch.current.at.delete(e.pointerId)} onKeyDown={keys}
          className={`${full ? 'absolute inset-0' : 'relative h-[min(128vw,66svh)] min-h-[430px] lg:h-[max(520px,calc(100svh-17rem))]'} isolate cursor-grab touch-none select-none overflow-hidden bg-[#03040b] active:cursor-grabbing ${FOCUS} focus-visible:-outline-offset-2 focus-visible:outline-white`}>
          <canvas ref={sceneRef} role="img" aria-label={t('stCanvasLabel')} className="absolute inset-0 block h-full w-full" />
          <canvas ref={topRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
          <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-[linear-gradient(#000a,#0005_55%,#0000)] transition-opacity duration-300 motion-reduce:transition-none ${small ? 'opacity-40' : ''}`} />
          <div className="pointer-events-none absolute inset-x-0 top-0 text-white [text-shadow:0_1px_3px_#000a,0_0_22px_#000c]">
            <div className={WRAP}>
              <div ref={titleRef} onTransitionEnd={() => { sim.dirty = true; }} className="w-fit">
              <Link to={projectPath(lang)} className={`pointer-events-auto block w-fit overflow-hidden underline underline-offset-[3px] ${SHRINK} ${small ? 'invisible mt-2 max-h-0 py-0 opacity-0' : 'mt-4 max-h-11 py-2'} ${FOCUS} focus-visible:outline-current`}><FormattedMessage id="navProjects" /></Link>
              <div className="flex items-center gap-1">
                <h1 className={`font-semibold leading-tight ${SHRINK} ${small ? 'text-[14px]' : 'text-[clamp(20px,2vw,28px)]'}`}><FormattedMessage id="stTitle" /></h1>
                <button type="button" aria-label={t('stTitleSize')} aria-expanded={!small} onClick={() => setSmall(!small)} className="pointer-events-auto -my-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-white">
                  <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 fill-none stroke-current stroke-2 transition-transform duration-300 motion-reduce:transition-none ${small ? '' : 'rotate-180'}`}><path d="m3 6 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
              <p className={`font-semibold leading-[.95] tracking-tight tabular-nums ${SHRINK} ${small ? 'mt-0.5 text-[24px]' : 'mt-2 text-[clamp(44px,6.4vw,92px)]'}`}>{yearText(now.shift)}</p>
              <p className={`mt-1 font-medium ${SHRINK} ${small ? 'text-[14px]' : 'text-[17px]'}`}>
                {Math.abs(now.shift) < 0.5 ? t('stNowLine') : t(now.shift < 0 ? 'stAgo' : 'stAhead', { count: round(now.shift), years: n(round(now.shift)) })}{' · '}{dateText(now.day)}, {clockText(now.clock)}
              </p>
              </div>
              <div ref={panelRef} aria-live="polite" className={`mt-3 w-fit max-w-[32ch] text-[15px] leading-snug ${full ? '' : 'lg:absolute lg:right-[max(40px,calc(50%-580px))] lg:top-20 lg:mt-0 lg:w-[30ch] lg:text-base'}`}>
                {one ? (
                  <>
                    <h2 className="text-[clamp(20px,2.1vw,28px)] font-semibold leading-[1.12]"><FormattedMessage id={`stBody_${one.id}`} /></h2>
                    {one.id === 'moon' && <p className="mt-1"><FormattedMessage id="stLit" values={{ pct: n(one.lit * 100) }} /></p>}
                    {one.mag !== undefined && <p className="mt-1"><FormattedMessage id="stBright" values={{ mag: mag(one.mag) }} /></p>}
                    <p>{one.id === 'moon' ? t('stKm', { km: n(Math.round((one.au * KM) / 100) * 100) }) : t('stMkm', { mkm: n((one.au * KM) / 1e6, one.au < 1.5 ? 1 : 0) })}</p>
                    <p>{high(one.to) > 0 ? t('stUp', { deg: n(high(one.to)) }) : t('stDown')}</p>
                  </>
                ) : chosen ? (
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
                ) : ready && !small && <p><FormattedMessage id="stHint" /></p>}
                {note && !(full && open) && <p className={`mt-1 ${full ? '' : 'lg:hidden'}`}><FormattedMessage id={note} /></p>}
                {(one || chosen || (con && ready)) && (
                  <p className="pointer-events-auto mt-2 flex flex-wrap gap-2 [text-shadow:none]">
                    {!one && <button type="button" onClick={best} className={`min-h-9 px-3.5 text-[15px] font-medium ${ROUND}`}><FormattedMessage id="stBest" /></button>}
                    <button type="button" onClick={() => { setPick(-1); setBody(''); setCon(''); sim.follow = null; setNote(''); }} className={`min-h-9 px-3.5 text-[15px] font-medium ${ROUND}`}><FormattedMessage id="stClose" /></button>
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className={`absolute flex flex-col gap-2 ${full ? 'bottom-20 left-3' : 'bottom-3 right-3'}`}>
            {full && (
              <button type="button" aria-label={t('stSettings')} aria-pressed={open} onClick={() => setOpen(!open)} className={`grid size-11 place-items-center aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black ${ROUND}`}>
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2"><path d="M1 4h7M12 4h3M1 12h3M8 12h7" strokeLinecap="round" /><circle cx="10" cy="4" r="2" /><circle cx="6" cy="12" r="2" /></svg>
              </button>
            )}
            <button type="button" aria-label={t(full ? 'stFullOff' : 'stFull')} aria-pressed={full} onClick={toFull} className={`grid size-11 place-items-center ${ROUND}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2"><path d={full ? 'M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5' : 'M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5'} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            {[['+', 0.8, 'stNearer'], ['−', 1.25, 'stFarther']].map(([sign, factor, label]) => (
              <button key={label} type="button" aria-label={t(label)} onClick={() => zoomBy(factor)} className={`size-11 text-xl font-semibold leading-none ${ROUND}`}>{sign}</button>
            ))}
          </div>
          {full && !open && ( // on the full screen the years stay at hand
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-[linear-gradient(#0000,#000c)] px-3 pb-3 pt-8">
              <button type="button" aria-pressed={now.play === 'past'} onClick={() => play('past')} className={`min-h-11 shrink-0 px-4 font-medium aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black ${ROUND}`}><FormattedMessage id="stPastShort" /></button>
              <input type="range" aria-label={t('stYear')} aria-valuetext={yearText(now.shift)} min={-1000} max={1000} value={Math.round(slideOf(now.shift) * 1000)} onChange={(e) => setShift(Math.round(yearsOf(Number(e.target.value) / 1000)))} className="m-0 h-11 min-w-0 flex-1 cursor-pointer accent-[#ffc46b]" />
              <button type="button" aria-pressed={now.play === 'future'} onClick={() => play('future')} className={`min-h-11 shrink-0 px-4 font-medium aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black ${ROUND}`}><FormattedMessage id="stFutureShort" /></button>
            </div>
          )}
          {!ready && !failed && <p className="absolute inset-x-4 bottom-8 mx-auto w-fit text-white"><FormattedMessage id="stLoading" /></p>}
          {failed && <p className="absolute inset-x-4 bottom-6 mx-auto w-fit max-w-[44ch] rounded-xl bg-(--panel) p-5"><FormattedMessage id="stNoGl" /></p>}
        </div>

        {/* beside the sky, not in it: here the wheel, the keys and the fingers belong to the list */}
        <div className={`absolute z-[5] flex justify-end ${NIGHTLY} ${seeking ? 'w-[min(24rem,calc(100%-24px))]' : ''} ${full ? 'right-3 top-3' : 'right-3 top-4 lg:right-[max(40px,calc(50%-580px))]'}`}>
          {seeking ? (
            <Finder items={things.all} browse={things.browse} label={t('stFind')} onLeave={endSeek} onChoose={(item) => { setSeeking(false); choose(item); skyRef.current.focus({ preventScroll: true }); }} />
          ) : (
            <button ref={seekRef} type="button" aria-label={t('stFind')} disabled={!ready} onClick={() => setSeeking(true)} className={`flex h-11 min-w-11 items-center justify-center gap-2 font-medium disabled:opacity-50 sm:px-4 ${ROUND}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2"><circle cx="7" cy="7" r="5" /><path d="m11 11 4 4" strokeLinecap="round" /></svg>
              <span className="hidden sm:inline"><FormattedMessage id="stFind" /></span>
            </button>
          )}
        </div>

        <section aria-label={t('stControls')} className={full
          ? `${open ? 'grid' : 'hidden'} absolute inset-x-0 bottom-0 z-10 max-h-[62%] grid-cols-1 gap-y-5 overflow-y-auto rounded-t-2xl border border-(--line)/70 bg-[#0c1020f2] p-4 text-(--ink) sm:inset-y-0 sm:left-auto sm:max-h-none sm:w-[25rem] sm:rounded-none ${NIGHTLY}`
          : `${WRAP} grid w-full grid-cols-1 gap-x-12 gap-y-6 pb-8 pt-5 lg:grid-cols-[1fr_1.1fr]`}>
          {full && (
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold"><FormattedMessage id="stSettings" /></h2>
              <button type="button" onClick={() => setOpen(false)} className={BTN}><FormattedMessage id="stClose" /></button>
            </div>
          )}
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
            <div className="mt-2 max-w-[26rem]">
              <p aria-hidden="true" className="mb-1 font-medium"><FormattedMessage id="stFind" /></p>
              <Finder items={things.all} browse={things.browse} label={t('stFind')} disabled={!ready} onChoose={choose} />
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
              <Toggle on={planets} onClick={() => setPlanets(!planets)} label="stBodies" />
            </div>
            {planets && off && <p className="mt-2 max-w-[62ch] text-sm text-(--soft)"><FormattedMessage id="stNoBodies" /></p>}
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
          {figures.length > 0 && (
            <div role="group" aria-label={t('stCons')} className="mt-5 flex flex-wrap items-center gap-2">
              <span className="font-medium"><FormattedMessage id="stCons" /></span>
              {figures.map((f) => <button key={f.key} type="button" disabled={!ready} onClick={() => find(f.key)} className={BTN}>{f.name}</button>)}
            </div>
          )}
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
            {ready && !rows.length && !figures.length && <p className="p-4 text-(--soft)"><FormattedMessage id="stAlmNone" /></p>}
          </div>
        </div>
      </section>

      <Section alt>
        <Words title="stAboutTitle" texts={['stLead', 'stAbout1', 'stAbout2']} values={{ ...LINKS, road: inside(projectPath(lang, 'sixty-kilometres')) }} />
        <Guide title="stGuideTitle" items={GUIDE} />
      </Section>
      <Section>
        <Words title="stMadeTitle" texts={['stMade1', 'stMade2', 'stMade3', 'stMade4']} values={LINKS} />
        <Words title="stSimpleTitle" texts={['stSimple1', 'stSimple2', 'stSimple3', 'stSimple4']} values={LINKS} />
      </Section>
    </Page>
  );
}
