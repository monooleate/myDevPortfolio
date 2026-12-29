import { useCallback, useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { horizon, isco } from './kerrMath';
import { drawRayFan } from './rayFan';

// The live view is a picture of space, so it is black in both themes: full
// width under the title on the dark page, a framed picture on the light one.
const THEME = '[--bg:#f5f7fd] [--alt:#e8edf9] [--panel:#ffffff] [--ink:#0b1020] [--soft:#47536f] [--line:#8291b5]'
  + ' dark:[--bg:#030409] dark:[--alt:#070b16] dark:[--panel:#0b1020] dark:[--ink:#eef3ff] dark:[--soft:#a9b7d6] dark:[--line:#4a5c88]';

const PAPER_URL = 'https://arxiv.org/abs/1502.03808';

const START = { spin: 0.9, tilt: 64, dist: 27, temp: 15000, bend: true, shift: true, disk: true, grid: false };
const START_PHI = 0.6;

const SLIDERS = [
  { key: 'spin', labelKey: 'bhSpin', min: 0, max: 0.998, step: 0.002 },
  { key: 'tilt', labelKey: 'bhTilt', min: 1, max: 179, step: 0.5 },
  { key: 'dist', labelKey: 'bhDist', min: 7, max: 60, step: 0.5 },
  { key: 'temp', labelKey: 'bhTemp', min: 3000, max: 20000, step: 250 },
];
const TOGGLES = [
  { key: 'bend', labelKey: 'bhBend' },
  { key: 'shift', labelKey: 'bhShift' },
  { key: 'disk', labelKey: 'bhDisk' },
  { key: 'grid', labelKey: 'bhGrid' },
  { key: 'play', labelKey: 'bhPlay' },
];
const GUIDE = ['bhGuideSpin', 'bhGuideTilt', 'bhGuideDist', 'bhGuideTemp', 'bhGuideBend', 'bhGuideShift', 'bhGuideGrid'];
const RENDER_STEPS = ['bhRender1', 'bhRender2', 'bhRender3', 'bhRender4', 'bhRender5'];

const WRAP = 'mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)]';
const H2 = 'text-[clamp(26px,3.6vw,40px)] font-semibold leading-[1.05] tracking-tight text-balance';
const SOFT = 'mt-4 max-w-[62ch] text-(--soft)';
const BTN = 'min-h-11 cursor-pointer rounded-full border border-(--line) px-[18px] font-medium text-(--ink) transition-colors hover:border-blue-500 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-(--ink) aria-pressed:border-blue-500 aria-pressed:bg-blue-500 aria-pressed:text-[#030409]';
// No `block` utility here: it would override the `display: block math` that
// <math display="block"> needs, and stack every term vertically.
const MATH = 'mb-3.5 overflow-x-auto overflow-y-hidden py-1.5 text-left text-[1.12rem]';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Rich-text tags used inside the bh* i18n messages.
const rich = {
  b: (chunks) => <strong className="font-semibold text-(--ink)">{chunks}</strong>,
  a: (chunks) => (
    <a href={PAPER_URL} target="_blank" rel="nofollow noopener noreferrer" className="text-(--ink) underline underline-offset-[3px]">
      {chunks}
    </a>
  ),
};

// The three geodesic equations, as MathML (rendered natively by browsers).
function Equations() {
  return (
    <div className="mt-9 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-3">
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <msup><mi>w</mi><mo>″</mo></msup><mo>=</mo><mo>(</mo><msup><mi>a</mi><mn>2</mn></msup><mo>−</mo><mi>K</mi><mo>)</mo><mi>w</mi>
          <mo>+</mo><mn>3</mn><mi>C</mi><msup><mi>w</mi><mn>2</mn></msup><mo>−</mo><mn>2</mn><msup><mi>a</mi><mn>2</mn></msup><mi>q</mi><msup><mi>w</mi><mn>3</mn></msup>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="bhEq1Text" /></p>
      </div>
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <msup><mi className="font-bold">n</mi><mo>″</mo></msup><mo>=</mo><msup><mi>a</mi><mn>2</mn></msup><mi>u</mi><mi className="font-bold">z</mi>
          <mo>−</mo><mo>(</mo><mi>K</mi><mo>+</mo><mn>2</mn><msup><mi>a</mi><mn>2</mn></msup><msup><mi>u</mi><mn>2</mn></msup><mo>)</mo><mi className="font-bold">n</mi>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="bhEq2Text" /></p>
      </div>
      <div className="min-w-0">
        <math display="block" className={MATH}>
          <msup><mi>χ</mi><mo>′</mo></msup><mo>=</mo>
          <mfrac>
            <mrow><mi>a</mi><mo>(</mo><mn>2</mn><mi>r</mi><mo>−</mo><mi>a</mi><mi>b</mi><mo>)</mo></mrow>
            <mrow><msup><mi>r</mi><mn>2</mn></msup><mo>−</mo><mn>2</mn><mi>r</mi><mo>+</mo><msup><mi>a</mi><mn>2</mn></msup></mrow>
          </mfrac>
        </math>
        <p className="max-w-[62ch]"><FormattedMessage id="bhEq3Text" /></p>
      </div>
    </div>
  );
}

export default function BlackHole() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const viewRef = useRef(null);
  const fanRef = useRef(null);
  const pointers = useRef(new Map());

  // Render state lives in a mutable object the animation loop reads every
  // frame (no React re-render per frame). `ui` mirrors the user-facing part
  // of it for the controls.
  const sim = useRef(null);
  if (sim.current === null) {
    sim.current = { ...START, play: !prefersReducedMotion(), phi: START_PHI, t: 20, dirty: true };
  }
  const [ui, setUi] = useState(() => ({ ...START, play: !prefersReducedMotion() }));
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const patch = useCallback((p) => {
    Object.assign(sim.current, p, { dirty: true });
    setUi((u) => ({ ...u, ...p }));
  }, []);
  const orbit = useCallback((dx, dy) => {
    sim.current.phi -= dx;
    patch({ tilt: clamp(sim.current.tilt - dy, 1, 179) });
  }, [patch]);
  const zoom = useCallback((f) => {
    patch({ dist: clamp(sim.current.dist * f, 7, 60) });
  }, [patch]);
  const reset = () => {
    sim.current.phi = START_PHI;
    patch({ ...START, play: !prefersReducedMotion() });
  };

  // three.js renderer: loaded lazily, client-side only, torn down on unmount.
  useEffect(() => {
    let cancelled = false;
    let handle = null;
    import('./renderer')
      .then(({ createBlackHoleRenderer }) => {
        if (cancelled) return;
        handle = createBlackHoleRenderer(viewRef.current, {
          state: sim.current,
          isDragging: () => pointers.current.size > 0,
        });
        setStatus('ready');
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
      handle?.dispose();
    };
  }, []);

  // Ray diagram: redraw on resize and whenever the spin or the theme changes.
  useEffect(() => {
    const canvas = fanRef.current;
    const observer = new ResizeObserver(() => drawRayFan(canvas, sim.current.spin, dark));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [dark]);
  useEffect(() => {
    drawRayFan(fanRef.current, ui.spin, dark);
  }, [ui.spin, dark]);

  // Wheel zoom needs a non-passive listener (React's onWheel is passive).
  // Only zooms with Ctrl held or the picture focused, so the page still scrolls.
  useEffect(() => {
    const view = viewRef.current;
    const onWheel = (e) => {
      if (!e.ctrlKey && document.activeElement !== view) return;
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.001));
    };
    view.addEventListener('wheel', onWheel, { passive: false });
    return () => view.removeEventListener('wheel', onWheel);
  }, [zoom]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const onPointerMove = (e) => {
    const ptr = pointers.current;
    const p = ptr.get(e.pointerId);
    if (!p) return;
    const gap = () => {
      const [a, b] = [...ptr.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const before = ptr.size === 2 ? gap() : 0;
    const dx = e.clientX - p[0];
    const dy = e.clientY - p[1];
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) zoom(before / Math.max(gap(), 1));
    else orbit(dx * 0.006, dy * 0.3);
  };
  const onPointerEnd = (e) => pointers.current.delete(e.pointerId);
  const onKeyDown = (e) => {
    const move = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
    if (move) {
      e.preventDefault();
      orbit(...move);
    }
    if (e.key === '+' || e.key === '=') zoom(0.92);
    if (e.key === '-') zoom(1.08);
  };

  const num = (v, digits) =>
    intl.formatNumber(v, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const display = {
    spin: num(ui.spin, 3),
    tilt: `${Math.round(ui.tilt)}°`,
    dist: `${num(ui.dist, 1)} M`,
    temp: `${num(Math.round(ui.temp), 0)} K`,
  };

  return (
    <article className={`${THEME} bg-(--bg) text-base leading-[1.6] text-(--ink)`}>

      {/* Live view */}
      <header className="dark:relative dark:h-[min(82svh,860px)] dark:min-h-[480px] dark:overflow-hidden">
        <div className="py-[clamp(20px,4vw,40px)] dark:pointer-events-none dark:absolute dark:inset-x-0 dark:top-0 dark:z-10 dark:bg-gradient-to-b dark:from-[#030409d9] dark:to-[#03040900]">
          <div className={WRAP}>
            <Link
              to={projectPath(lang)}
              className="pointer-events-auto inline-block py-2 text-(--soft) underline underline-offset-[3px] hover:text-(--ink)"
            >
              <FormattedMessage id="navProjects" />
            </Link>
            <h1 className="max-w-[18ch] text-[clamp(30px,5vw,52px)] font-semibold leading-[1.05] tracking-tight text-balance">
              <FormattedMessage id="bhTitle" />
            </h1>
            <p className="mt-3 max-w-[40ch] text-(--soft)"><FormattedMessage id="bhLead" /></p>
          </div>
        </div>
        <div className={`${WRAP} pb-[clamp(20px,4vw,40px)] dark:contents`}>
          <div className="relative h-[min(68svh,760px)] min-h-[360px] overflow-hidden rounded-2xl bg-[#030409] dark:static dark:h-full dark:rounded-none">
            <canvas
              ref={viewRef}
              tabIndex={0}
              role="img"
              aria-label={intl.formatMessage({ id: 'bhCanvasLabel' })}
              className="absolute inset-0 block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onKeyDown={onKeyDown}
            />
            <p role="status" className="absolute inset-x-0 bottom-6 mx-auto max-w-[62ch] px-4 text-center text-[#a9b7d6]">
              {status === 'loading' && <FormattedMessage id="bhLoading" />}
              {status === 'error' && <FormattedMessage id="bhError" />}
            </p>
          </div>
        </div>
      </header>

      {/* Controls */}
      <section aria-label={intl.formatMessage({ id: 'bhControls' })} className="bg-(--panel)">
        <div className={`${WRAP} grid grid-cols-2 gap-x-5 gap-y-3 py-6 md:grid-cols-4 md:gap-x-8 md:gap-y-5`}>
          {SLIDERS.map((s) => (
            <label key={s.key} htmlFor={`bh-${s.key}`} className="block min-w-0 font-medium">
              <span className="flex justify-between gap-2">
                <FormattedMessage id={s.labelKey} />
                <output htmlFor={`bh-${s.key}`} className="whitespace-nowrap text-(--soft) tabular-nums">{display[s.key]}</output>
              </span>
              <input
                id={`bh-${s.key}`}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={ui[s.key]}
                onChange={(e) => patch({ [s.key]: Number(e.target.value) })}
                className="m-0 h-11 w-full cursor-pointer accent-blue-500"
              />
            </label>
          ))}
          <div className="col-span-full flex flex-wrap gap-2.5">
            {TOGGLES.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={ui[t.key]}
                onClick={() => patch({ [t.key]: !sim.current[t.key] })}
                className={BTN}
              >
                <FormattedMessage id={t.labelKey} />
              </button>
            ))}
            <button type="button" onClick={reset} className={BTN}>
              <FormattedMessage id="bhReset" />
            </button>
          </div>
          <p className="col-span-full text-(--soft) tabular-nums">
            <FormattedMessage id="bhFacts" values={{ horizon: num(horizon(ui.spin), 2), isco: num(isco(ui.spin), 2) }} />
          </p>
        </div>
      </section>

      {/* Description + controls guide */}
      <section aria-labelledby="bh-about" className="py-[clamp(48px,8vw,96px)]">
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 id="bh-about" className={H2}><FormattedMessage id="bhAboutTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="bhAboutText1" /></p>
            <p className={SOFT}><FormattedMessage id="bhAboutText2" /></p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="bhGuideTitle" /></h2>
            <ul className="mt-4 max-w-[62ch] space-y-2.5 text-(--soft)">
              {GUIDE.map((key) => (
                <li key={key}><FormattedMessage id={key} values={rich} /></li>
              ))}
            </ul>
            <p className={SOFT}><FormattedMessage id="bhGuideMove" /></p>
          </div>
        </div>
      </section>

      {/* Ray diagram */}
      <section aria-labelledby="bh-rays" className="bg-(--alt) py-[clamp(48px,8vw,96px)]">
        <div className={`${WRAP} grid grid-cols-1 items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div className="min-w-0">
            <h2 id="bh-rays" className={H2}><FormattedMessage id="bhRaysTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="bhRaysText1" /></p>
            <p className={SOFT}><FormattedMessage id="bhRaysText2" /></p>
            <p className={SOFT}><FormattedMessage id="bhRaysText3" /></p>
          </div>
          <canvas
            ref={fanRef}
            role="img"
            aria-label={intl.formatMessage({ id: 'bhFanLabel' })}
            className="block aspect-[4/3] w-full"
          />
        </div>
      </section>

      {/* Equations */}
      <section aria-labelledby="bh-maths" className="bg-[#1a47b8] text-[#eef3ff] py-[clamp(48px,8vw,96px)]">
        <div className={WRAP}>
          <h2 id="bh-maths" className={H2}><FormattedMessage id="bhMathTitle" /></h2>
          <Equations />
          <p className="mt-8 max-w-[62ch]"><FormattedMessage id="bhMathNote" /></p>
        </div>
      </section>

      {/* Implementation notes */}
      <section aria-labelledby="bh-render" className="py-[clamp(48px,8vw,96px)]">
        <div className={WRAP}>
          <h2 id="bh-render" className={H2}><FormattedMessage id="bhRenderTitle" /></h2>
          <ul className="mt-6 grid grid-cols-1 gap-x-14 gap-y-5 text-(--soft) md:grid-cols-2">
            {RENDER_STEPS.map((key) => (
              <li key={key} className="max-w-[62ch]"><FormattedMessage id={key} values={rich} /></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Source + caveats */}
      <section className="bg-(--alt) py-[clamp(48px,8vw,88px)]">
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2`}>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="bhPaperTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="bhPaperCite" values={rich} /></p>
            <p className={SOFT}><FormattedMessage id="bhPaperIndependent" /></p>
          </div>
          <div className="min-w-0">
            <h2 className={H2}><FormattedMessage id="bhSimpleTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="bhSimpleText1" /></p>
            <p className={SOFT}><FormattedMessage id="bhSimpleText2" /></p>
          </div>
        </div>
      </section>
    </article>
  );
}
