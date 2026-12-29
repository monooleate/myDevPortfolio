import { useCallback, useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { DT, createRing, evenSpeed, growthRate } from './idm';
import { createRecorder } from './recorder';
import { createDisc, HIST_IN } from './disc';
import { drawMap, drawPaths, mapSettings, MAP } from './charts';
import { scaleCss } from './colours';

// Day and night on the same road. The canvases get their colours from colours.js
// and disc.js, everything else from these variables; road-sign amber #ffc44d is
// the accent in both (--hot: a darker one where amber would fade on white).
const THEME = '[--bg:#f6f7fb] [--alt:#e9edf5] [--panel:#ffffff] [--ink:#12161f] [--soft:#4a5468] [--line:#8791a6] [--rule:#ccd3e0] [--hot:#b26b00] [--calm:#b4c9f7] [--jam:#de1848]'
  + ' dark:[--bg:#0a0d14] dark:[--alt:#0e121b] dark:[--panel:#121722] dark:[--ink:#f3f5fa] dark:[--soft:#aab3c5] dark:[--line:#4d566b] dark:[--rule:#2a3142] dark:[--hot:#ffc44d] dark:[--calm:#182c5c] dark:[--jam:#f43f6e]';

const KMH = 3.6;
const SOURCES = {
  idm: 'https://arxiv.org/abs/cond-mat/0002177',
  ring: 'https://doi.org/10.1088/1367-2630/10/3/033001',
  smart: 'https://arxiv.org/abs/1705.01693',
};

const DEFAULTS = { n: 22, v0: 40, T: 1, a: 0.6 };
const SLIDERS = [
  { key: 'n', labelKey: 'tjCars', min: MAP.n0, max: MAP.n1, step: 1 },
  { key: 'v0', labelKey: 'tjWish', min: 20, max: 60, step: 1 },
  { key: 'T', labelKey: 'tjHeadway', min: MAP.T0, max: MAP.T1, step: 0.05 },
  { key: 'a', labelKey: 'tjAccel', min: 0.3, max: 2, step: 0.05 },
];
// warm: seconds simulated before the picture starts
const EXPERIMENTS = [
  { id: 'phantom', n: 22, warm: 0, titleKey: 'tjExp1', textKey: 'tjExp1Text' },
  { id: 'tap', n: 16, warm: 0, tap: true, titleKey: 'tjExp2', textKey: 'tjExp2Text' },
  { id: 'smart', n: 22, warm: 260, smart: true, titleKey: 'tjExp3', textKey: 'tjExp3Text' },
];
const PACES = [1, 5, 15];
const GUIDE = ['tjGuideCars', 'tjGuideWish', 'tjGuideHeadway', 'tjGuideAccel', 'tjGuideTap', 'tjGuideSmart'];
const MODELS = [1, 2, 3, 4];

const WRAP = 'mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)]';
const H2 = 'text-[clamp(26px,3.6vw,40px)] font-semibold leading-[1.05] tracking-tight text-balance';
const SOFT = 'mt-4 max-w-[62ch] text-(--soft)';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-(--ink)';
const BTN = `min-h-11 cursor-pointer rounded-full border border-(--line) px-[18px] font-medium text-(--ink) transition-colors hover:border-(--hot) ${FOCUS} aria-pressed:border-(--hot) aria-pressed:bg-[#ffc44d] aria-pressed:text-[#0a0d14]`;
const PAD = 'py-[clamp(48px,8vw,96px)]';
// No `block` utility: it would override the `display: block math` MathML needs.
const MATH = 'mb-3.5 w-fit max-w-full overflow-x-auto overflow-y-hidden py-1.5 text-[1.3rem] [font-family:"Cambria_Math","STIX_Two_Math",math]';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const toParams = ({ v0, T, a }) => ({ v0: v0 / KMH, T, a });

const link = (href) => function SourceLink(chunks) {
  return <a href={href} target="_blank" rel="nofollow noopener noreferrer" className={`text-(--ink) underline underline-offset-[3px] ${FOCUS}`}>{chunks}</a>;
};
const rich = {
  b: (chunks) => <strong className="font-semibold text-(--ink)">{chunks}</strong>,
  idm: link(SOURCES.idm),
  ring: link(SOURCES.ring),
  smart: link(SOURCES.smart),
};

// The simulation lives outside React: the animation loop reads and changes it
// every frame, the controls only patch it.
function createWorld() {
  const world = { ring: null, rec: createRecorder(), carry: 0, dark: false, ui: { ...DEFAULTS, smart: false, play: !prefersReducedMotion(), pace: 5, exp: null } };
  world.start = (settings, { warm = 0, tap = false, smart = false } = {}) => {
    world.rec.clear();
    world.ring = createRing(settings.n, toParams(settings), { seed: 1 });
    world.carry = 0;
    if (tap) world.ring.tapBrake(world.ring.cars[0].id);
    world.advance(warm);
    world.ring.smart = smart;
  };
  world.advance = (seconds) => {
    world.carry += seconds;
    while (world.carry >= DT) {
      world.ring.step();
      world.rec.push(world.ring);
      world.carry -= DT;
    }
  };
  world.start(DEFAULTS, { warm: 260 });
  return world;
}

// Live numbers, refreshed four times a second without re-rendering the page.
function Live({ world, read }) {
  const [text, setText] = useState(() => read(world));
  useEffect(() => {
    const timer = setInterval(() => setText(read(world)), 250);
    return () => clearInterval(timer);
  }, [world, read]);
  return text;
}

function Equations() {
  return (
    <div className="mt-9 grid grid-cols-1 gap-x-12 gap-y-9 lg:grid-cols-3">
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <mover><mi>v</mi><mo>˙</mo></mover><mo>=</mo><mi>a</mi>
          <mo>[</mo><mn>1</mn><mo>−</mo>
          <msup><mrow><mo>(</mo><mfrac><mi>v</mi><msub><mi>v</mi><mn>0</mn></msub></mfrac><mo>)</mo></mrow><mn>4</mn></msup>
          <mo>−</mo>
          <msup><mrow><mo>(</mo><mfrac><msup><mi>s</mi><mo>*</mo></msup><mi>s</mi></mfrac><mo>)</mo></mrow><mn>2</mn></msup><mo>]</mo>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="tjEq1Text" /></p>
      </div>
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <msup><mi>s</mi><mo>*</mo></msup><mo>=</mo><msub><mi>s</mi><mn>0</mn></msub><mo>+</mo><mi>v</mi><mi>T</mi><mo>+</mo>
          <mfrac><mrow><mi>v</mi><mspace width="0.15em" /><mi>Δv</mi></mrow><mrow><mn>2</mn><msqrt><mi>a</mi><mi>b</mi></msqrt></mrow></mfrac>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="tjEq2Text" /></p>
      </div>
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <msub><mi>f</mi><mi>s</mi></msub><mo>&gt;</mo>
          <mfrac><mrow><msubsup><mi>f</mi><mi>v</mi><mn>2</mn></msubsup><mo>−</mo><msubsup><mi>f</mi><mi>l</mi><mn>2</mn></msubsup></mrow><mn>2</mn></mfrac>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="tjEq3Text" /></p>
      </div>
    </div>
  );
}

export default function TrafficJam() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const glRef = useRef(null);
  const roadRef = useRef(null);
  const pathsRef = useRef(null);
  const mapRef = useRef(null);
  const discRef = useRef(null);
  const [world] = useState(createWorld);

  const [ui, setUi] = useState(world.ui);

  const num = useCallback((v, digits = 0) =>
    intl.formatNumber(v, { minimumFractionDigits: digits, maximumFractionDigits: digits }), [intl]);

  /** Changes settings while the traffic keeps running. */
  const patch = useCallback((p) => {
    const next = { ...world.ui, exp: null, ...p };
    world.ui = next;
    world.ring.setCount(next.n);
    Object.assign(world.ring.params, toParams(next));
    world.ring.smart = next.smart;
    setUi(next);
  }, [world]);

  const startExperiment = (e) => {
    const settings = { ...DEFAULTS, n: e.n };
    world.start(settings, e);
    patch({ ...settings, smart: Boolean(e.smart), play: true, exp: e.id });
  };
  const restart = () => {
    world.start(ui, { smart: ui.smart });
    patch({ exp: world.ui.exp });
  };
  const tap = (car) => {
    const { ring } = world;
    ring.tapBrake((car ?? ring.cars.reduce((a, b) => (b.v > a.v ? b : a))).id);
    patch({ play: true, exp: world.ui.exp });
  };

  // The loop below reads the theme every frame, so a switch shows at once.
  useEffect(() => {
    world.dark = dark;
  }, [world, dark]);

  // One animation loop for the disc and the path diagram. It stops while
  // neither is on screen.
  useEffect(() => {
    const disc = createDisc(glRef.current, roadRef.current);
    discRef.current = disc;
    const seen = new Set();
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (world.ui.play) world.advance(dt * world.ui.pace);
      if (seen.has(roadRef.current)) disc.draw(world.ring, world.rec, world.dark);
      if (seen.has(pathsRef.current)) drawPaths(pathsRef.current, world.ring, world.rec, world.dark);
      frame = seen.size ? requestAnimationFrame(tick) : 0;
    };
    const onSeen = new IntersectionObserver((entries) => {
      for (const e of entries) seen[e.isIntersecting ? 'add' : 'delete'](e.target);
      if (seen.size && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    onSeen.observe(roadRef.current);
    onSeen.observe(pathsRef.current);
    const onSize = new ResizeObserver(() => {
      disc.resize();
      disc.draw(world.ring, world.rec, world.dark);
    });
    onSize.observe(roadRef.current);
    return () => {
      cancelAnimationFrame(frame);
      onSeen.disconnect();
      onSize.disconnect();
      disc.dispose();
    };
  }, [world]);

  useEffect(() => {
    const canvas = mapRef.current;
    const draw = () => drawMap(canvas, toParams(ui), ui.n, dark);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ui, dark]);

  const onRoadClick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const car = discRef.current?.carAt(world.ring, e.clientX - box.left, e.clientY - box.top);
    if (car) tap(car);
  };
  const onMapPointer = (e) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.buttons) return;
    const box = e.currentTarget.getBoundingClientRect();
    patch(mapSettings((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
  };

  const display = {
    n: num(ui.n),
    v0: `${num(ui.v0)} km/h`,
    T: `${num(ui.T, 2)} s`,
    a: `${num(ui.a, 2)} m/s²`,
  };
  const params = toParams(ui);
  const rate = growthRate(ui.n, params);
  const even = num(evenSpeed(ui.n, params) * KMH);
  const active = EXPERIMENTS.find((e) => e.id === ui.exp);
  const readSpeed = useCallback((w) => num(w.ring.meanSpeed() * KMH), [num]);

  return (
    <article className={`${THEME} bg-(--bg) text-base leading-[1.6] text-(--ink)`}>

      {/* Live view */}
      <header>
        <div className={`${WRAP} grid grid-cols-1 gap-x-12 gap-y-7 py-[clamp(20px,3vw,40px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}>
          <div className="min-w-0 self-end">
            <Link
              to={projectPath(lang)}
              className={`inline-block py-2 text-(--soft) underline underline-offset-[3px] hover:text-(--ink) ${FOCUS}`}
            >
              <FormattedMessage id="navProjects" />
            </Link>
            <h1 className="mt-1 text-[clamp(32px,4.6vw,56px)] font-semibold leading-[1.03] tracking-tight text-balance">
              <FormattedMessage id="tjTitle" />
            </h1>
            <p className="mt-4 max-w-[46ch] text-(--soft)"><FormattedMessage id="tjLead" /></p>
          </div>

          {/* below the ring on phones, under the title on wide screens */}
          <div className="min-w-0 max-lg:order-last">
            <h2 className="font-semibold"><FormattedMessage id="tjExpTitle" /></h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {EXPERIMENTS.map((e) => (
                <button key={e.id} type="button" aria-pressed={ui.exp === e.id} onClick={() => startExperiment(e)} className={BTN}>
                  <FormattedMessage id={e.titleKey} />
                </button>
              ))}
            </div>
            <p aria-live="polite" className="mt-4 max-w-[52ch] lg:min-h-[7.5em]">
              <FormattedMessage id={active ? active.textKey : 'tjExpNone'} />
            </p>
          </div>

          <div className="mx-auto w-full max-w-[min(100%,calc(100svh-150px))] min-w-0 self-center max-lg:max-w-[560px] lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="relative aspect-square">
              <canvas ref={glRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
              <canvas
                ref={roadRef}
                role="img"
                aria-label={intl.formatMessage({ id: 'tjCanvasLabel' })}
                onClick={onRoadClick}
                className="absolute inset-0 h-full w-full cursor-pointer"
              />
              <div
                className="pointer-events-none absolute inset-0 m-auto flex flex-col items-center justify-center text-center"
                style={{ width: `${HIST_IN * 92}%`, height: `${HIST_IN * 92}%` }}
              >
                <span className="text-[clamp(30px,5vw,60px)] font-semibold leading-none tabular-nums"><Live world={world} read={readSpeed} /></span>
                <span className="mt-1 text-[clamp(12px,1.2vw,15px)] leading-tight text-(--soft)"><FormattedMessage id="tjNow" /></span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 text-sm text-(--soft)">
              <span><FormattedMessage id="tjScaleSlow" /></span>
              <span aria-hidden="true" className="h-2 flex-1 rounded-full" style={{ background: scaleCss(dark) }} />
              <span className="tabular-nums">{display.v0}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Controls */}
      <section aria-label={intl.formatMessage({ id: 'tjControls' })} className="bg-(--panel)">
        <div className={`${WRAP} grid grid-cols-2 gap-x-5 gap-y-3 py-6 md:grid-cols-4 md:gap-x-8 md:gap-y-5`}>
          {SLIDERS.map((s) => (
            <label key={s.key} htmlFor={`tj-${s.key}`} className="flex min-w-0 flex-col justify-end font-medium">
              <span className="flex flex-wrap justify-between gap-x-2">
                <FormattedMessage id={s.labelKey} />
                <output htmlFor={`tj-${s.key}`} className="whitespace-nowrap text-(--soft) tabular-nums">{display[s.key]}</output>
              </span>
              <input
                id={`tj-${s.key}`}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={ui[s.key]}
                onChange={(e) => patch({ [s.key]: Number(e.target.value) })}
                className="m-0 h-11 w-full cursor-pointer accent-(--hot)"
              />
            </label>
          ))}
          <div className="col-span-full flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => tap()} className={BTN}><FormattedMessage id="tjTap" /></button>
            <button type="button" aria-pressed={ui.smart} onClick={() => patch({ smart: !ui.smart })} className={BTN}><FormattedMessage id="tjSmart" /></button>
            <button type="button" onClick={restart} className={BTN}><FormattedMessage id="tjRestart" /></button>
            <button type="button" aria-pressed={ui.play} onClick={() => patch({ play: !ui.play, exp: world.ui.exp })} className={BTN}><FormattedMessage id="tjPlay" /></button>
            <div role="group" aria-label={intl.formatMessage({ id: 'tjPace' })} className="flex items-center gap-2.5">
              {PACES.map((p) => (
                <button key={p} type="button" aria-pressed={ui.pace === p} onClick={() => patch({ pace: p, exp: world.ui.exp })} className={`${BTN} tabular-nums`}>
                  {p}×
                </button>
              ))}
            </div>
          </div>
          <p className="col-span-full max-w-[80ch] text-(--soft)">
            <FormattedMessage id={rate > 0 ? 'tjVerdictJam' : 'tjVerdictCalm'} values={{ even, twice: num(Math.log(2) / Math.abs(rate) || 0) }} />
            {ui.smart && <>{' '}<FormattedMessage id="tjVerdictSmart" /></>}
          </p>
        </div>
      </section>

      {/* Description + controls guide */}
      <section aria-labelledby="tj-about" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="tj-about" className={H2}><FormattedMessage id="tjAboutTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="tjAboutText1" /></p>
            <p className={SOFT}><FormattedMessage id="tjAboutText2" /></p>
            <p className={SOFT}><FormattedMessage id="tjAboutText3" /></p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="tjGuideTitle" /></h2>
            <ul className="mt-4 max-w-[62ch] space-y-2.5 text-(--soft)">
              {GUIDE.map((key) => <li key={key}><FormattedMessage id={key} values={rich} /></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Space-time diagram */}
      <section aria-labelledby="tj-paths" className={`bg-(--alt) ${PAD}`}>
        <div className={WRAP}>
          <div className="grid grid-cols-1 gap-x-14 md:grid-cols-2">
            <h2 id="tj-paths" className={H2}><FormattedMessage id="tjPathsTitle" /></h2>
            <div className="min-w-0 max-md:mt-4">
              <p className="max-w-[62ch] text-(--soft)"><FormattedMessage id="tjPathsText1" /></p>
              <p className={SOFT}><FormattedMessage id="tjPathsText2" /></p>
            </div>
          </div>
          <figure className="mt-9">
            <canvas ref={pathsRef} role="img" aria-label={intl.formatMessage({ id: 'tjPathsLabel' })} className="h-[clamp(260px,38vw,460px)] w-full border-b border-l border-(--line)" />
            <figcaption className="mt-2 flex justify-between gap-4 text-sm text-(--soft)">
              <span><FormattedMessage id="tjPathsAgo" /></span>
              <span className="text-center"><FormattedMessage id="tjPathsAxis" /></span>
              <span><FormattedMessage id="tjPathsNow" /></span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Stability map */}
      <section aria-labelledby="tj-map" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div className="min-w-0">
            <h2 id="tj-map" className={H2}><FormattedMessage id="tjMapTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="tjMapText1" /></p>
            <p className={SOFT}><FormattedMessage id="tjMapText2" /></p>
            <p className={SOFT}><FormattedMessage id="tjMapText3" /></p>
          </div>
          <figure className="min-w-0">
            <figcaption className="mb-2 flex justify-between gap-4 text-sm text-(--soft)">
              <span><FormattedMessage id="tjMapY" /></span>
              <span className="flex flex-wrap justify-end gap-x-4">
                <span><i aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-sm bg-(--calm)" /><FormattedMessage id="tjMapCalm" /></span>
                <span><i aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-sm bg-(--jam)" /><FormattedMessage id="tjMapJam" /></span>
              </span>
            </figcaption>
            <canvas
              ref={mapRef}
              role="img"
              aria-label={intl.formatMessage({ id: 'tjMapLabel' })}
              onPointerDown={onMapPointer}
              onPointerMove={onMapPointer}
              className="aspect-[3/2] w-full cursor-crosshair touch-pan-y"
            />
            <div className="mt-2 flex justify-between gap-4 text-sm text-(--soft) tabular-nums">
              <span>{MAP.n0}</span>
              <span><FormattedMessage id="tjMapX" /></span>
              <span>{MAP.n1}</span>
            </div>
          </figure>
        </div>
      </section>

      {/* Equations */}
      <section aria-labelledby="tj-maths" className={`bg-[#ffc44d] text-[#0a0d14] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="tj-maths" className={H2}><FormattedMessage id="tjMathTitle" /></h2>
          <Equations />
          <p className="mt-8 max-w-[70ch]"><FormattedMessage id="tjMathNote" /></p>
        </div>
      </section>

      {/* Model comparison */}
      <section aria-labelledby="tj-models" className={PAD}>
        <div className={WRAP}>
          <h2 id="tj-models" className={H2}><FormattedMessage id="tjModelsTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="tjModelsText" /></p>
          <dl className="mt-8 grid grid-cols-1 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            {MODELS.map((i) => (
              <div key={i} className="contents">
                <dt className="border-t border-(--rule) pt-4 font-semibold"><FormattedMessage id={`tjModel${i}`} /></dt>
                <dd className="pb-5 text-(--soft) md:border-t md:border-(--rule) md:pt-4"><span className="inline-block max-w-[68ch]"><FormattedMessage id={`tjModel${i}Text`} /></span></dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Experiments + caveats */}
      <section className={`bg-(--alt) ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="tjRealTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="tjReal1" values={rich} /></p>
            <p className={SOFT}><FormattedMessage id="tjReal2" values={rich} /></p>
            <p className={SOFT}><FormattedMessage id="tjReal3" values={rich} /></p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="tjSimpleTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="tjSimple1" /></p>
            <p className={SOFT}><FormattedMessage id="tjSimple2" /></p>
            <p className={SOFT}><FormattedMessage id="tjSimple3" /></p>
          </div>
        </div>
      </section>
    </article>
  );
}
