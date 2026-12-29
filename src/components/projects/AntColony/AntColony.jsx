import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { FIELDS, GRID, SPOT, createColony, paint, shortest } from './ants';
import { LOOK, createField, drawTrips } from './draw';
import { Figure, Guide, H2, Head, Key, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, media, useLoop } from '../lab/kit';

const THEME = '[--bg:#f7f1e3] [--alt:#ece3ce] [--panel:#fffdf8] [--ink:#231a10] [--soft:#5f5340] [--line:#978769] [--hot:#3f6212] [--on-hot:#ffffff]'
  + ' dark:[--bg:#14110c] dark:[--alt:#1b1711] dark:[--panel:#201b14] dark:[--ink:#f7f0e1] dark:[--soft:#c0b49e] dark:[--line:#695d4a] dark:[--hot:#a3e635] dark:[--on-hot:#141a05]';
const EXPERIMENTS = ['bridge', 'empty', 'maze', 'shortcut'];
const GAP = [96, 34, 102, 48]; // the near gap that opens later
const PACES = [1, 3, 8]; // steps a frame
const BRUSH = 3;
const GUIDE = ['acGuideWall', 'acGuideMove', 'acGuideCount', 'acGuideFade', 'acGuideScent'];

function createSim() {
  const sim = { colony: null, way: null, list: [], ui: { exp: 'bridge', open: false, play: !calm(), pace: 3, ants: 500, fade: 4, tool: media('(pointer: coarse)') ? null : 'wall', scents: true, best: true } };
  sim.start = (wall) => {
    sim.colony = createColony({ ants: sim.ui.ants, evaporation: sim.ui.fade / 1000, wall, seed: 1 + Math.floor(Math.random() * 1e6) });
    sim.list = [];
    sim.route();
  };
  sim.route = () => { sim.way = shortest(sim.colony.wall, sim.colony.nest, sim.colony.food); };
  sim.steps = (n) => {
    for (let i = 0; i < n; i++) {
      sim.colony.step();
      if (sim.colony.t % 40 === 0) {
        sim.list.push({ t: sim.colony.t, mean: sim.colony.recent(), best: sim.way?.length });
        if (sim.list.length > 800) sim.list = sim.list.filter((_, k) => k % 2 === 0);
      }
    }
  };
  sim.start(FIELDS.bridge());
  return sim;
}

export default function AntColony() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const fieldRef = useRef(null);
  const chartRef = useRef(null);
  const [sim] = useState(createSim);
  const [draw] = useState(() => (typeof document === 'undefined' ? null : createField()));
  const [ui, setUi] = useState(sim.ui);
  const [now, setNow] = useState({ mean: null, best: null, delivered: 0, t: 0 });

  const patch = (p) => {
    sim.ui = { ...sim.ui, ...p };
    setUi(sim.ui);
  };
  const experiment = (id) => {
    patch({ exp: id, open: false, play: true });
    sim.start(FIELDS[id]());
  };
  const openGap = () => {
    paint(sim.colony.wall, ...GAP, 0);
    sim.route();
    patch({ open: true, play: true });
  };

  useLoop([fieldRef, chartRef], (dt, seen) => {
    if (sim.ui.play) {
      const until = performance.now() + 14;
      for (let i = 0; i < sim.ui.pace && performance.now() < until; i++) sim.steps(1);
    }
    if (seen(fieldRef)) draw(fieldRef.current, sim.colony, { dark, way: sim.ui.best ? sim.way : null, scents: sim.ui.scents });
    if (seen(chartRef)) drawTrips(chartRef.current, sim.list, { dark });
  });
  useEffect(() => {
    const read = () => setNow({ mean: sim.colony.recent(), best: sim.way?.length ?? null, delivered: sim.colony.delivered, t: sim.colony.t });
    read();
    const timer = setInterval(read, 300);
    return () => clearInterval(timer);
  }, [sim]);

  // Dragging the nest or the food moves it; anywhere else a wall is drawn or wiped.
  const grip = useRef(null);
  const cell = (e) => {
    const b = fieldRef.current.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * GRID.w, ((e.clientY - b.top) / b.height) * GRID.h];
  };
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < SPOT + 3;
  const wallAt = (from, to) => {
    const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1])));
    const { colony } = sim;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(from[0] + ((to[0] - from[0]) * i) / n);
      const y = Math.round(from[1] + ((to[1] - from[1]) * i) / n);
      if (sim.ui.tool === 'wall' && [colony.nest, colony.food].some((q) => Math.hypot(x - q[0], y - q[1]) < SPOT + BRUSH + 1)) continue;
      paint(colony.wall, x - BRUSH + 1, y - BRUSH + 1, x + BRUSH, y + BRUSH, sim.ui.tool === 'wall' ? 1 : 0);
    }
  };
  const down = (e) => {
    if (e.button !== 0) return;
    const p = cell(e);
    const { colony } = sim;
    const what = near(p, colony.food) ? 'food' : near(p, colony.nest) ? 'nest' : ui.tool ? 'wall' : null;
    if (!what) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { what, last: p };
    if (what === 'wall') wallAt(p, p);
  };
  const move = (e) => {
    const hold = grip.current;
    if (!hold) return;
    const p = cell(e);
    const { colony } = sim;
    if (hold.what === 'wall') {
      wallAt(hold.last, p);
      hold.last = p;
      return;
    }
    const q = [Math.min(GRID.w - SPOT - 2, Math.max(SPOT + 2, p[0])), Math.min(GRID.h - SPOT - 2, Math.max(SPOT + 2, p[1]))];
    const other = hold.what === 'food' ? colony.nest : colony.food;
    if (Math.hypot(q[0] - other[0], q[1] - other[1]) < 4 * SPOT) return;
    if (colony.wall[Math.floor(q[1]) * GRID.w + Math.floor(q[0])]) return;
    colony[hold.what] = q;
  };
  const up = () => {
    if (!grip.current) return;
    grip.current = null;
    sim.route();
    sim.colony.remeasure();
  };

  const number = (v) => intl.formatNumber(Math.round(v));
  const over = now.mean && now.best ? Math.round((now.mean / now.best - 1) * 100) : null;
  const c = dark ? LOOK.dark : LOOK.light;

  return (
    <Page theme={THEME}>
      <header>
        <Head title="acTitle" lead="acLead" />
        <div className={`${WRAP} pb-6`}>
          <canvas ref={fieldRef} role="img" aria-label={intl.formatMessage({ id: 'acCanvasLabel' })}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            className={`mx-auto block aspect-[200/112] w-full max-w-[calc(64svh*200/112)] select-none rounded-xl ${ui.tool ? 'cursor-crosshair touch-none' : 'touch-pan-y'}`} />
        </div>
      </header>

      <section aria-label={intl.formatMessage({ id: 'acControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Figure label="acMean">{now.mean ? number(now.mean) : '…'}</Figure>
            <Figure label="acBest">{now.best ? number(now.best) : <FormattedMessage id="acNoWay" />}</Figure>
            <Figure label="acOver">{over === null ? '…' : `${over > 0 ? '+' : ''}${over}%`}</Figure>
            <Figure label="acDelivered">{number(now.delivered)}</Figure>
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {EXPERIMENTS.map((id) => <Toggle key={id} on={ui.exp === id} onClick={() => experiment(id)} label={`acExp_${id}`} />)}
            {ui.exp === 'shortcut' && <button type="button" disabled={ui.open} onClick={openGap} className={MAIN}><FormattedMessage id="acOpen" /></button>}
          </div>
          <p aria-live="polite" className="mt-3 max-w-[80ch] text-(--soft) sm:min-h-[3.2em]"><FormattedMessage id={ui.exp === 'shortcut' && ui.open ? 'acExp_openText' : `acExp_${ui.exp}Text`} /></p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <Toggle on={ui.play} onClick={() => patch({ play: !ui.play })} label="acPlay" />
            {PACES.map((p, i) => <Toggle key={p} on={ui.pace === p} onClick={() => patch({ pace: p })} label={`acPace${i + 1}`} />)}
            <Toggle on={ui.tool === 'wall'} onClick={() => patch({ tool: ui.tool === 'wall' ? null : 'wall' })} label="acWall" />
            <Toggle on={ui.tool === 'wipe'} onClick={() => patch({ tool: ui.tool === 'wipe' ? null : 'wipe' })} label="acWipe" />
            <Toggle on={ui.scents} onClick={() => patch({ scents: !ui.scents })} label="acScents" />
            <Toggle on={ui.best} onClick={() => patch({ best: !ui.best })} label="acShowBest" />
            <Toggle on={false} onClick={() => { sim.colony.clear(); sim.list = []; }} label="acForget" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-2 md:grid-cols-2">
            <Slider id="ac-n" label="acCount" out={ui.ants} min={20} max={1000} step={20} value={ui.ants} onChange={(ants) => { patch({ ants }); sim.colony.resize(ants); }} />
            <Slider id="ac-fade" label="acFade" out={`${intl.formatNumber(ui.fade / 10)}%`} min={0} max={30} step={1} value={ui.fade} onChange={(fade) => { patch({ fade }); sim.colony.evaporation = fade / 1000; }} />
          </div>
        </div>
      </section>

      <section aria-labelledby="ac-learn" className={PAD}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div className="min-w-0">
            <h2 id="ac-learn" className={H2}><FormattedMessage id="acLearnTitle" /></h2>
            <p className={SOFT}><FormattedMessage id="acLearn1" /></p>
            <p className={SOFT}><FormattedMessage id="acLearn2" /></p>
          </div>
          <div className="min-w-0">
            <canvas ref={chartRef} role="img" aria-label={intl.formatMessage({ id: 'acChartLabel' })} className="h-[clamp(200px,26vw,320px)] w-full" />
            <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              <Key colour={c.line}><FormattedMessage id="acKeyMean" /></Key>
              <Key colour={c.best} dashed><FormattedMessage id="acKeyBest" /></Key>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="ac-rule" className={`bg-[#c9e88f] text-[#1a2407] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="ac-rule" className={H2}><FormattedMessage id="acRuleTitle" /></h2>
          <ol className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`acRule${i}`} /></h3>
                <p className="mt-2 max-w-[42ch]"><FormattedMessage id={`acRule${i}Text`} /></p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Section>
        <Words title="acAboutTitle" texts={['acAbout1', 'acAbout2', 'acAbout3']} values={{ goss: cited('https://doi.org/10.1007/BF00462870'), path: inside(projectPath(lang, 'pathfinder')) }} />
        <Guide title="acGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="acMadeTitle" texts={['acMade1', 'acMade2']} />
        <div className="min-w-0">
          <h2 className={H2}><FormattedMessage id="acSimpleTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="acSimple1" /></p>
          <p className={SOFT}><FormattedMessage id="acSimple2" /></p>
        </div>
      </Section>
    </Page>
  );
}
