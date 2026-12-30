import { Fragment, useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { AGE, END, FUTURE, KM, LINE, PAST, REST, THIS_YEAR, TOWNS, VIEW, atOf, back, bendAt, foldOf, heading, inUnit, kmAt, pointAt, scaleAt, sideAt, stationAt, yearsLeft } from './road';
import { AHEAD_OF_CUT, CUT, LABEL, LENS, LONG, SHORT, boardOf, inverse, poseOf } from './board';
import { SOURCES, STOPS, around, placeOf } from './stops';
import { moodAt, ramp } from './mood';
import { createRoad } from './renderer';
import { drawBoard, drawThings } from './things';
import { createSound } from './sound';
import { fit } from '../lab/canvas';
import { BTN, FOCUS, Guide, H2, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#f1f3f8] [--alt:#e3e7f0] [--panel:#ffffff] [--ink:#131a2c] [--soft:#4c5670] [--line:#838da6] [--hot:#a8420f] [--on-hot:#ffffff]'
  + ' dark:[--bg:#0a0c17] dark:[--alt:#12162a] dark:[--panel:#181d33] dark:[--ink:#eff2fc] dark:[--soft:#b4bcd4] dark:[--line:#5b6685] dark:[--hot:#ffb066] dark:[--on-hot:#2a1300]';
const STORY = 73; // seconds from the Big Bang to today, the last six for the last 40 cm
const AHEAD = 40; // and from today to the lake
const PACES = [['walk', 5], ['bike', 18], ['car', 80]]; // km/h
const FILM = 7; // half road widths per km: the bends of many kilometres are seen together
const REAL = 250; // at a real pace the road has its real width
const LOOP = 4420; // whole number of dashes and of posts
const DATED = ['writing', 'one', 'crown', 'print', 'steam', 'lifetime', 'next', 'board', 'switch', 'you']; // told by a date, not by a number of years
const FIRST = 1920; // earliest year of birth we ask for
const PARTS = [['space', 0, PAST.find((s) => s.id === 'earth').km, '#8f7bff'], ['bare', PAST.find((s) => s.id === 'earth').km, PAST.find((s) => s.id === 'life').km, '#ff7a3c'],
  ['cells', PAST.find((s) => s.id === 'life').km, PAST.find((s) => s.id === 'cambrian').km, '#2f9fd6'], ['life', PAST.find((s) => s.id === 'cambrian').km, KM, '#3fae57'], ['ahead', KM, END, '#9aa2b5']];
const OWN = ['earth', 'life', 'cambrian', 'impact', 'homo', 'sapiens', 'farming', 'writing', 'steam', 'lifetime'];
const GUIDE = ['skGuidePlay', 'skGuideStep', 'skGuideTown', 'skGuidePace', 'skGuideEnd', 'skGuideYou', 'skGuideAhead', 'skGuideSound'];
const WIKI = 'https://en.wikipedia.org/wiki/';
const LINKS = {
  film: cited('https://www.thisiscolossal.com/2023/05/to-scale-time/'),
  osm: cited('https://www.openstreetmap.org/copyright'),
  age: cited(`${WIKI}Age_of_the_universe`), earth: cited(`${WIKI}Age_of_Earth`), life: cited(`${WIKI}Earliest_known_life_forms`),
  people: cited(`${WIKI}Jebel_Irhoud`), sun: cited(`${WIKI}Future_of_Earth`), hand: cited(`${WIKI}Cave_painting`), stone: cited(`${WIKI}Zero_Kilometre_Stone`),
};

function createSim() {
  const sim = { gl: null, dirty: true, at: 0, km: 0, ahead: false, moving: !calm(), pace: 'film', base: FILM, odo: 0, time: 0, mine: 0, box: null, pick: '', beat: 0, glide: null };
  if (calm()) sim.at = atOf(0.05);
  sim.km = kmAt(sim.at);
  sim.go = (at) => {
    sim.at = Math.min(sim.ahead ? 2 : 1, Math.max(sim.ahead ? 1.000001 : 0, at));
    sim.km = kmAt(sim.at);
    sim.dirty = true;
  };
  sim.ended = () => sim.at >= (sim.ahead ? 2 : 1);
  return sim;
}

function viewOf(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const wide = w > 900;
  const hz = h * (wide ? 0.55 : 0.6);
  return { w, h, hz, cx: w * (wide ? 0.57 : 0.55), rw: w * (wide ? 0.3 : 0.52), fall: (h - hz) * 1.12 };
}

// the map: the line of the road, 1 unit = 1 km
const XS = LINE.map((p) => p[0]);
const YS = LINE.map((p) => p[1]);
const BOX = [Math.min(...XS) - 7, Math.min(...YS) - 7, Math.max(...XS) - Math.min(...XS) + 24, Math.max(...YS) - Math.min(...YS) + 13];
const path = (from, to) => LINE.slice(Math.round(from * 10), Math.round(to * 10) + 1).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');
const ON_MAP = { Budapest: [1.8, 0.8, 'start'], Érd: [1.6, 1.6, 'start'], Martonvásár: [1.6, 1.8, 'start'], Gárdony: [0.6, 3.6, 'start'], Székesfehérvár: [0, -2.4, 'middle'], Polgárdi: [1.6, 1.8, 'start'], Balatonvilágos: [2, 1.4, 'start'] };

/** One step to the stop before or after. */
function Step({ to, back: before, onGo }) {
  const arrow = <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 fill-none stroke-current stroke-2"><path d={before ? 'M8 1 3 6l5 5' : 'M4 1l5 5-5 5'} strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <button type="button" disabled={!to} onClick={() => onGo(to)} className={`${BTN} inline-flex items-center gap-2`}>
      {before && arrow}<FormattedMessage id={before ? 'skPrev' : 'skNext'} />{!before && arrow}
    </button>
  );
}

/** The names over and under the two strips; each one tells its story when pressed. */
function Marks({ box, fold, pick, onPick, label }) {
  const row = (list, up) => list.map((m, i) => {
    const strip = up ? box.y0 : box.y3;
    const away = 7 + m.row * LABEL;
    const seen = fold >= (up ? 0.7 : 0.86) + i * 0.02;
    const colour = m.id === 'you' ? 'text-[#a6ecff]' : 'text-[#fff3de]';
    return (
      <li key={m.id} className={`transition-opacity duration-300 motion-reduce:transition-none ${seen ? '' : 'opacity-0'}`}>
        <span aria-hidden="true" className={`absolute w-0.5 -translate-x-1/2 bg-current ${colour}`} style={{ left: m.x, top: up ? strip - away : strip, height: away }} />
        <button type="button" data-mark={m.id} aria-pressed={pick === m.id} onClick={() => onPick(pick === m.id ? '' : m.id)}
          className={`pointer-events-auto absolute z-1 flex cursor-pointer flex-col items-center justify-center rounded-lg bg-[#120d14e0] text-[13px] leading-[1.25] sm:text-[14px] ${colour} hover:bg-[#3a2418] aria-pressed:bg-[#ffb45e] aria-pressed:text-[#241000] ${FOCUS} focus-visible:outline-white`}
          style={{ left: m.left, width: m.wide, height: LABEL - 3, top: up ? strip - away - LABEL + 3 : strip + away }}>
          <span className="whitespace-nowrap font-semibold">{m.text}</span>
          <span className="whitespace-nowrap tabular-nums opacity-85">{m.size}</span>
        </button>
      </li>
    );
  });
  return <ul aria-label={label} className="pointer-events-none absolute inset-0 m-0 list-none p-0">{row(box.up, true)}{row(box.down, false)}</ul>;
}

export default function SixtyKilometres() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const sceneRef = useRef(null);
  const topRef = useRef(null);
  const headRef = useRef(null);
  const sound = useRef(null);
  const [sim] = useState(createSim);
  const read = () => ({ at: sim.at, km: sim.km, ahead: sim.ahead, moving: sim.moving, pace: sim.pace, ended: sim.ended(), fold: foldOf(sim.at) });
  const [now, setNow] = useState(read);
  const [failed, setFailed] = useState(false);
  const [loud, setLoud] = useState(false);
  const [birth, setBirth] = useState('');
  const [length, setLength] = useState(KM);
  const [scene, setScene] = useState([0, 0]);
  const [pick, setPick] = useState('');
  const sync = () => {
    sim.dirty = true;
    setNow(read());
  };

  const t = (id, values) => intl.formatMessage({ id }, values);
  const size = (km) => {
    const { unit, value, digits } = inUnit(km);
    return `${intl.formatNumber(value, { minimumFractionDigits: value < 10 ? digits : 0, maximumFractionDigits: digits })} ${unit}`;
  };
  const years = (y) => {
    const n = (v, d) => intl.formatNumber(v, { maximumFractionDigits: d });
    if (y >= 0.9995e9) return t('skBillion', { n: n(y / 1e9, 1) });
    if (y >= 1e6) return t('skMillion', { n: n(y / 1e6, y < 1e7 ? 1 : 0) });
    const step = y >= 1e4 ? 1000 : y >= 1000 ? 100 : y >= 100 ? 10 : 1;
    return t('skYears', { n: n(Math.round(y / step) * step, 0) });
  };

  const exact = (y) => { // three or four digits, where years() rounds
    const v = Math.abs(y);
    const n = (x, d) => intl.formatNumber(x, { maximumFractionDigits: d });
    return v >= 1e9 ? t('skBillion', { n: n(v / 1e9, 2) }) : v >= 1e6 ? t('skMillion', { n: n(v / 1e6, 1) }) : t('skYears', { n: n(Math.round(v / 100) * 100, 0) });
  };

  const play = () => {
    setPick('');
    sim.glide = null;
    if (sim.moving) sim.moving = false;
    else {
      if (sim.ended()) sim.go(sim.ahead ? 1.0001 : 0);
      sim.moving = true;
    }
    sync();
  };
  const jump = (at, ahead) => {
    setPick('');
    sim.glide = null;
    sim.ahead = ahead;
    sim.moving = false;
    sim.go(at);
    sync();
  };
  const stepTo = (s) => { // the road glides there, unless the reader wants no movement
    const from = sim.at;
    const to = placeOf(s);
    const near = sim.ahead === s.ahead && !calm();
    jump(near ? from : to, s.ahead);
    if (near && from !== to) {
      sim.glide = { from, to, t: 0, ms: Math.min(1800, 800 + 2500 * Math.abs(to - from)) + (foldOf(to) > foldOf(from) ? 1400 : 0) };
      sync();
    }
    setPick(s.id);
  };
  const visit = (s) => {
    stepTo(STOPS.find((x) => x.id === s.id));
    headRef.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  };
  const beyond = () => {
    jump(sim.ahead ? 1 : 1.0001, !sim.ahead);
    if (sim.ahead) {
      sim.pace = 'film';
      sim.moving = !calm();
    }
    sync();
  };
  const setPace = (pace) => {
    setPick('');
    sim.glide = null;
    sim.pace = pace;
    if (sim.ended()) sim.go(sim.ahead ? 1.0001 : 0);
    sim.moving = true;
    sync();
  };
  const toggleSound = () => {
    if (loud) {
      sound.current?.close();
      sound.current = null;
    } else sound.current = createSound();
    setLoud(!loud);
  };
  useEffect(() => () => sound.current?.close(), []);

  const born = Number(birth);
  const known = birth !== '' && Number.isInteger(born) && born >= FIRST && born <= THIS_YEAR;
  const wrong = birth.length >= 4 && !known;
  const life = known ? back(Math.max(1, THIS_YEAR - born)) : 0;
  useEffect(() => {
    sim.mine = life;
    sim.dirty = true;
  }, [sim, life]);
  const named = (m) => ({ ...m, text: t(`skMark_${m.id}`), size: size(m.km) });
  const box = scene[0] ? boardOf(...scene, LONG.map(named), [...SHORT, ...(known ? [{ id: 'you', km: life, at: 1 - life / LENS }] : [])].map(named)) : null;

  useEffect(() => {
    const canvas = sceneRef.current;
    let gl;
    try {
      gl = createRoad(canvas);
    } catch (e) {
      console.error(e);
      setFailed(true);
      return undefined;
    }
    sim.gl = gl;
    sim.dirty = true;
    const watch = new ResizeObserver(() => {
      sim.dirty = true;
      setScene([canvas.clientWidth, canvas.clientHeight]);
    });
    watch.observe(canvas);
    const lost = (e) => {
      e.preventDefault();
      sim.gl = null;
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      sim.gl = null;
      gl.dispose();
    };
  }, [sim]);
  useEffect(() => {
    sim.box = box;
    sim.pick = pick;
  });
  useEffect(() => { sim.dirty = true; }, [sim, dark, lang, scene, pick]);

  useLoop([sceneRef], (ms) => {
    if (!sim.gl) return;
    const dt = ms / 1000;
    const before = sim.km;
    const real = sim.pace !== 'film';
    if (sim.moving) {
      sim.time += dt;
      const left = KM - sim.km;
      if (real && (sim.ahead || left > REST * 1.01)) { // it brakes before the last piece
        const step = (PACES.find(([id]) => id === sim.pace)[1] / 3600) * dt;
        sim.go(atOf(sim.km + (sim.ahead ? step : Math.min(step, (left - REST) * Math.min(1, 1.6 * dt) + 1e-7))));
      } else sim.go(sim.at + dt / (sim.ahead ? AHEAD : STORY));
      if (sim.ended()) sim.moving = false;
    }
    if (sim.glide) {
      const way = sim.glide;
      way.t = Math.min(1, way.t + ms / way.ms);
      sim.go(way.t < 1 ? way.from + (way.to - way.from) * ramp(way.t, 0, 1) : way.to);
      if (way.t >= 1) sim.glide = null;
    }
    const base = real ? REAL : FILM;
    if (Math.abs(sim.base / base - 1) > 0.002) {
      sim.base *= (base / sim.base) ** Math.min(1, dt * 2.5);
      sim.dirty = true;
    }
    if (!sim.moving && !sim.dirty) return;
    sim.dirty = false;
    const { km } = sim;
    const scale = scaleAt(km, sim.base);
    sim.odo += Math.max(-3, Math.min(3, (km - before) * scale));
    if (sim.odo > LOOP) sim.odo -= LOOP;
    if (sim.odo < 0) sim.odo += LOOP;
    const canvas = sceneRef.current;
    const view = viewOf(canvas);
    const mood = moodAt(km);
    const bend = bendAt(km, scale);
    const reach = 1.2 / scale;
    const turn = heading(km, km + 6 * reach) - heading(km - 6 * reach, km);
    const calmly = heading(km - 6, km + 6);
    const more = { stop: (END + 0.6 - km) * scale, bend, odo: sim.odo, time: sim.time, roll: Math.max(-0.05, Math.min(0.05, turn * 0.045)), shift: Math.max(-0.6, Math.min(0.6, (heading(km - 0.3, km + 0.3) - calmly) * 0.4)) };
    // the last 40 cm: first they glow, then they are lifted out, then their last centimetre is enlarged
    const fold = foldOf(sim.at);
    const box = sim.box;
    more.mark = box ? ramp(fold, 0, 0.12) : 0;
    more.fly = box ? ramp(fold, 0.14, 0.62) : 0;
    more.lens = box ? ramp(fold, 0.62, 0.82) : 0;
    if (more.mark > 0) {
      const long = box.x1 - box.x0;
      Object.assign(more, { box, from: box.x1 - (LENS / CUT) * long, gap: [VIEW * (1 - 1 / AHEAD_OF_CUT), VIEW], life: (back(80) / LENS) * long, mine: (sim.mine / LENS) * long,
        flat: inverse(poseOf(more.fly, view, box, VIEW, sideAt(bend, VIEW) / VIEW)) });
    } else Object.assign(more, { life: 0, mine: 0 });
    sim.gl.show(view, mood, more);
    const { g } = fit(topRef.current);
    drawThings(g, view, mood, { ...more, km, scale, ahead: sim.ahead, real, say: size });
    if (more.lens > 0) drawBoard(g, box, { long: ramp(fold, 0.62, 0.72), short: ramp(fold, 0.8, 0.9), pick: sim.pick });
    sound.current?.mood({ ...mood, fly: more.fly }, sim.moving);
    sim.beat += ms;
    if (sim.beat > 110 || (!sim.moving && !sim.glide)) {
      sim.beat = 0;
      setNow(read());
    }
  });

  const left = KM - now.km;
  const station = stationAt(now.km + 1e-9, now.ahead);
  const town = TOWNS.findLast((s) => s.km <= now.km + 0.05);
  const bright = now.km < 0.004;
  const here = pointAt(now.km);
  const time = (hours) => (hours >= 1 ? t('skHours', { h: Math.floor(hours + 1e-9), m: Math.round((hours % 1) * 60) }) : t('skMinutes', { m: Math.round(hours * 60) }));
  const speed = PACES.find(([id]) => id === now.pace)?.[1];
  const people = KM - PAST.find((s) => s.id === 'sapiens').km;
  const folded = now.fold > 0;
  const story = pick || (folded ? (now.fold < 0.6 ? 'switch' : 'board') : station.id);
  const { i: index, prev, next } = around(story, pick === 'you' ? KM - life : folded ? KM - CUT : now.km, now.ahead);
  const stop = STOPS[index];
  const told = story === 'switch' ? 'board' : story;
  const when = DATED.includes(story) ? t(`skD_${told}`)
    : stop.ahead ? t('skIn', { years: exact(stop.years) })
      : AGE - stop.years < 1e9 ? (story === 'start' ? t('skAgo', { years: exact(AGE) }) : t('skSinceBang', { years: exact(AGE - stop.years) }))
        : t('skAgo', { years: exact(stop.years) });
  const place = town ? t('skAfter', { town: town.name }) : t('skStone');

  return (
    <Page theme={THEME}>
      <header ref={headRef} className="flex scroll-mt-16 flex-col lg:min-h-[max(680px,calc(100svh-4rem))]">
        <div className="relative isolate h-[min(165vw,80svh)] min-h-[570px] overflow-hidden bg-black lg:h-auto lg:min-h-[480px] lg:flex-1">
          <canvas ref={sceneRef} role="img" aria-label={t('skCanvasLabel')} className="absolute inset-0 block h-full w-full" />
          <canvas ref={topRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
          <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[58%] bg-[linear-gradient(#0008,#0005_60%,#0000)] transition-opacity duration-700 lg:h-[46%] ${bright ? 'opacity-0' : 'opacity-100'}`} />
          <div className={`pointer-events-none absolute inset-x-0 top-0 transition-colors duration-700 ${bright ? 'text-[#3a1d08]' : 'text-white [text-shadow:0_1px_3px_#0008,0_0_22px_#0009]'}`}>
            <div className={WRAP}>
              <Link to={projectPath(lang)} className={`pointer-events-auto mt-4 inline-block py-2 underline underline-offset-[3px] ${FOCUS} focus-visible:outline-current`}><FormattedMessage id="navProjects" /></Link>
              <h1 className="text-[clamp(20px,2vw,28px)] font-semibold leading-tight"><FormattedMessage id="skTitle" /></h1>
              <p className="mt-3 text-[clamp(50px,7.4vw,104px)] font-semibold leading-[.95] tracking-tight tabular-nums">{now.ahead && '+'}{size(folded ? CUT : Math.abs(left))}</p>
              <p className="mt-1 text-[17px] font-medium"><FormattedMessage id={folded ? 'skWhole' : now.ahead ? 'skPast' : 'skLeft'} values={{ years: years(folded ? yearsLeft(KM - CUT) : Math.abs(yearsLeft(now.km))) }} /></p>
              <div className="mt-4 max-w-[34ch] lg:absolute lg:right-[max(40px,calc(50%-580px))] lg:top-6 lg:mt-0 lg:w-[31ch]">
                <h2 className="text-[clamp(21px,2.2vw,30px)] font-semibold leading-[1.12]"><FormattedMessage id={`skS_${story}`} /></h2>
                <p className="mt-1.5 text-[17px] leading-snug"><FormattedMessage id={`skT_${story}`} /></p>
              </div>
            </div>
          </div>
          {now.fold > 0.8 && box && !failed && (
            <p className="pointer-events-none absolute flex items-center justify-between text-[12px] font-medium text-[#fff3de] [text-shadow:0_1px_3px_#000] sm:text-[14px]" style={{ left: box.x0, right: box.x0, top: box.y1, height: box.y2 - box.y1 }}>
              <span><FormattedMessage id="skLens" /></span><span className="pr-2 font-semibold"><FormattedMessage id="skToday" /></span>
            </p>
          )}
          {now.fold > 0.6 && box && !failed && <Marks box={box} fold={now.fold} pick={pick} onPick={setPick} label={t('skBoardLabel')} />}
          {failed && <p className="absolute inset-x-4 bottom-6 mx-auto w-fit max-w-[44ch] rounded-xl bg-(--panel) p-5"><FormattedMessage id="skNoGl" /></p>}
        </div>

        <section aria-label={t('skControls')} className={`${WRAP} grid w-full grid-cols-1 gap-x-12 gap-y-5 pb-6 pt-4 lg:grid-cols-[1fr_1.1fr]`}>
          <div role="group" aria-label={t('skStory')} className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Step to={prev} back onGo={stepTo} />
              <Step to={next} onGo={stepTo} />
              {stop && <span className="ml-auto text-sm text-(--soft) tabular-nums"><FormattedMessage id="skCount" values={{ n: index + 1, all: STOPS.length }} /></span>}
            </div>
            <div aria-live={now.moving ? 'off' : 'polite'} className="mt-3 min-h-[14em] sm:min-h-[10em]">
              <p className="font-semibold text-(--hot)">{when}</p>
              <p className="mt-0.5 max-w-[62ch]"><FormattedMessage id={`skN_${told}`} /></p>
              {SOURCES[story] && (
                <p className="mt-1.5 text-sm text-(--soft)">
                  <FormattedMessage id="skSource" />{' '}{SOURCES[story].map(([name, href], i) => <Fragment key={href}>{i > 0 && '; '}{cited(href)(name)}</Fragment>)}
                </p>
              )}
            </div>
          </div>
          <div className="min-w-0">
          <Slider id="sk-where" label="skWhere" out={`${t('skKm', { km: intl.formatNumber(Math.min(END, now.km), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}, ${place}`} aria-valuetext={`${size(folded ? CUT : Math.abs(left))}, ${t(`skS_${story}`)}`}
            min={now.ahead ? 1000 : 0} max={now.ahead ? 2000 : 1000} value={Math.round(now.at * 1000)} onChange={(v) => jump(v / 1000, sim.ahead)} />
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button type="button" onClick={play} className={`${MAIN} min-w-[132px]`}><FormattedMessage id={now.moving ? 'skStop' : now.ended ? 'skAgain' : 'skGo'} /></button>
            <button type="button" onClick={beyond} className={BTN}><FormattedMessage id={now.ahead ? 'skBackToday' : 'skBeyond'} /></button>
            <div role="group" aria-label={t('skPace')} className="flex flex-wrap items-center gap-2">
              {['film', ...PACES.map(([id]) => id)].map((id) => <Toggle key={id} on={now.pace === id} onClick={() => setPace(id)} label={`skPace_${id}`} />)}
            </div>
            <Toggle on={loud} onClick={toggleSound} label="skSound" />
            <div className="flex items-center gap-3">
              <label htmlFor="sk-birth" className="font-medium"><FormattedMessage id="skBirth" /></label>
              <input id="sk-birth" inputMode="numeric" autoComplete="off" maxLength={4} value={birth} onChange={(e) => setBirth(e.target.value.replace(/\D/g, ''))} aria-describedby="sk-note" aria-invalid={wrong}
                className={`h-11 w-24 rounded-xl border border-(--line) bg-(--panel) px-3 text-center tabular-nums text-(--ink) ${FOCUS}`} />
            </div>
          </div>
          <p id="sk-note" aria-live="polite" className="mt-3 min-h-[1.6em] text-(--soft)">
            {wrong ? t('skBirthWrong', { from: String(FIRST), to: String(THIS_YEAR) }) : known ? t('skYou', { size: size(life) })
              : speed ? t('skPaceNote', { all: time(KM / speed), s: intl.formatNumber((people / speed) * 3600, { maximumSignificantDigits: 1 }) }) : t(now.ahead ? 'skAheadNote' : 'skFilmNote')}
          </p>
          </div>
        </section>
      </header>

      <section aria-labelledby="sk-map" className={`bg-(--alt) ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr]`}>
          <div className="min-w-0">
            <h2 id="sk-map" className={H2}><FormattedMessage id="skMapTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="skMapText" values={LINKS} /></p>
            <svg viewBox={BOX.map((v) => v.toFixed(1)).join(' ')} role="img" aria-label={t('skMapLabel')} className="mt-6 w-full">
              {PARTS.map(([id, from, to, colour]) => <path key={id} d={path(from, to)} fill="none" stroke={colour} strokeWidth={id === 'ahead' ? 0.7 : 1.3} strokeDasharray={id === 'ahead' ? '1.4 1.1' : undefined} strokeLinejoin="round" />)}
              {TOWNS.filter((s) => ON_MAP[s.name]).map(({ name, km }) => {
                const [x, y] = pointAt(name === 'Budapest' ? 0 : km);
                const [dx, dy, anchor] = ON_MAP[name];
                return (
                  <g key={name}>
                    <circle cx={x} cy={y} r="0.75" fill="var(--panel)" stroke="var(--ink)" strokeWidth="0.35" />
                    <text x={x + dx} y={y + dy} textAnchor={anchor} fontSize="2.7" fontWeight="500" fill="var(--ink)">{name}</text>
                  </g>
                );
              })}
              <g transform={`translate(${pointAt(KM).join(' ')})`}>
                <path d="M0 0V4.6" stroke="var(--hot)" strokeWidth="0.45" />
                <text x="0" y="7.2" textAnchor="middle" fontSize="2.9" fontWeight="700" fill="var(--hot)"><FormattedMessage id="skToday" /></text>
              </g>
              <circle cx={here[0]} cy={here[1]} r="1.5" fill="var(--hot)" stroke="var(--panel)" strokeWidth="0.5" />
            </svg>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-(--soft)">
              {PARTS.map(([id, , , colour]) => <li key={id} className="inline-flex items-center gap-2"><span className="h-1.5 w-6 rounded-full" style={{ background: colour }} /><FormattedMessage id={`skPart_${id}`} /></li>)}
            </ul>
          </div>
          <ol className="min-w-0 self-start">
            {[...PAST.filter((s) => !['light', 'dark', 'mammals', 'lifetime'].includes(s.id)), ...FUTURE.filter((s) => ['ocean', 'swallow', 'balaton'].includes(s.id))].map((s) => (
              <li key={s.id} className="border-t border-(--line)/40 first:border-0">
                <button type="button" onClick={() => visit(s)} className={`grid w-full cursor-pointer grid-cols-[7.2em_1fr] gap-x-3 py-[7px] text-left hover:text-(--hot) ${FOCUS}`}>
                  <span className="tabular-nums text-(--soft)">{s.km > KM ? '+' : s.id === 'start' ? '' : '−'}{size(Math.abs(KM - s.km))}</span>
                  <span className="font-medium"><FormattedMessage id={`skS_${s.id}`} /></span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="sk-own" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="sk-own" className={H2}><FormattedMessage id="skOwnTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="skOwnText" /></p>
            <div className="mt-6 max-w-[30rem]">
              <Slider id="sk-length" label="skOwnLength" out={size(length)} min={0} max={300} value={Math.round(Math.log10(length) * 100)} onChange={(v) => setLength(Number((10 ** (v / 100)).toPrecision(2)))} />
            </div>
            <p className="mt-2 max-w-[52ch] font-medium"><FormattedMessage id="skOwnMillion" values={{ size: size(back(1e6, length)) }} /></p>
          </div>
          <table className="w-full self-start text-left tabular-nums">
            <thead className="text-sm text-(--soft)"><tr>{['skColWhat', 'skColLeft'].map((id, i) => <th key={id} scope="col" className={`py-2 font-medium ${i ? 'pl-3 text-right' : ''}`}><FormattedMessage id={id} /></th>)}</tr></thead>
            <tbody>
              {OWN.map((id) => (
                <tr key={id} className="border-t border-(--line)/40">
                  <th scope="row" className="py-2 font-medium"><FormattedMessage id={`skS_${id}`} /></th>
                  <td className="whitespace-nowrap py-2 pl-3 text-right">{size(back(PAST.find((s) => s.id === id).years, length))}</td>
                </tr>
              ))}
              {known && <tr className="border-t border-(--line)/40 text-(--hot)"><th scope="row" className="py-2 font-semibold"><FormattedMessage id="skOwnYou" /></th><td className="whitespace-nowrap py-2 pl-3 text-right font-semibold">{size(back(Math.max(1, THIS_YEAR - born), length))}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="sk-facts" className={`bg-[#1c2450] text-[#f2f4ff] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="sk-facts" className={H2}><FormattedMessage id="skFactTitle" /></h2>
          <ul className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`skFact${i}`} /></h3>
                <p className="mt-2 max-w-[42ch]"><FormattedMessage id={`skFact${i}Text`} /></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section>
        <Words title="skAboutTitle" texts={['skLead', 'skAbout1', 'skAbout2']} values={{ ...LINKS, glass: inside(projectPath(lang, 'humanity-hourglass')) }} />
        <Guide title="skGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="skMadeTitle" texts={['skMade1', 'skMade2']} values={LINKS} />
        <Words title="skSimpleTitle" texts={['skSimple1', 'skSimple2', 'skSimple3', 'skSimple4']} values={LINKS} />
      </Section>
    </Page>
  );
}
