import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { createLine } from './line';
import { AGE_SCALE, LOOK, createScene, drawCharts } from './draw';
import { BTN, Figure, Guide, H2, Head, Key, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, outside, useLoop } from '../lab/kit';

const THEME = '[--bg:#f4f6f4] [--alt:#e6ebe7] [--panel:#ffffff] [--ink:#18201d] [--soft:#4d5a55] [--line:#87938d] [--hot:#c2410c] [--on-hot:#ffffff]'
  + ' dark:[--bg:#101513] dark:[--alt:#161c1a] dark:[--panel:#171d1b] dark:[--ink:#f0f4f1] dark:[--soft:#a9b6b0] dark:[--line:#56635d] dark:[--hot:#ff8a3d] dark:[--on-hot:#17100b]';
const OPEREX = { en: 'https://operex.eu/', hu: 'https://operex.eu/hu/' };
const ANALYTICS = { en: 'https://operex.eu/operations-analytics/', hu: 'https://operex.eu/hu/uzemeltetesi-analitika/' };
const NAMES = ['flCut', 'flBend', 'flWeld', 'flPaint', 'flPack'];
const NO_LIMIT = 41; // last stop of the slider
const PACES = [30, 120, 600];
const EXPERIMENTS = [
  { id: 1, cycles: [40, 45, 60, 50, 35], cv: 0.5, limit: 12 },
  { id: 2, cycles: [25, 25, 60, 50, 35], cv: 0.5, limit: NO_LIMIT },
  { id: 3, cycles: [40, 45, 40, 50, 35], cv: 0.5, limit: 12 },
  { id: 4, cycles: [50, 50, 50, 50, 50], cv: 1, limit: 5 },
];
const GUIDE = ['flGuideCycle', 'flGuideLimit', 'flGuideCv', 'flGuideStop', 'flGuideColour'];

const slowestOf = (cycles) => {
  const top = Math.max(...cycles);
  return cycles.filter((c) => c === top).length === 1 ? cycles.indexOf(top) : -1;
};

function createSim() {
  const sim = { line: null, ui: { ...EXPERIMENTS[0], exp: 1, play: !calm(), pace: 120 } };
  sim.start = () => {
    const { cycles, cv, limit } = sim.ui;
    sim.line = createLine({ cycles, cv, limit: limit === NO_LIMIT ? Infinity : limit });
    if (limit === NO_LIMIT) return; // here the growing pile is the point, so it starts empty
    sim.line.advance(3600); // the start-up is over, and there is something measured to show
    sim.line.remeasure();
    sim.line.advance(5400);
  };
  sim.start();
  return sim;
}

export default function FactoryLine() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const sceneRef = useRef(null);
  const rateRef = useRef(null);
  const leadRef = useRef(null);
  const [sim] = useState(createSim);
  const [draw] = useState(createScene);
  const [ui, setUi] = useState(sim.ui);
  const [now, setNow] = useState(null);
  const names = NAMES.map((id) => intl.formatMessage({ id }));
  const slowest = slowestOf(ui.cycles);
  const c = dark ? LOOK.dark : LOOK.light;

  const patch = (p) => {
    sim.ui = { ...sim.ui, ...p };
    setUi(sim.ui);
  };
  /** A setting of the running line changes; measuring starts over. */
  const tune = (p) => {
    patch({ exp: null, ...p });
    const { line, ui: { cycles, cv, limit } } = sim;
    line.stations.forEach((s, i) => { s.cycle = cycles[i]; });
    line.cv = cv;
    line.limit = limit === NO_LIMIT ? Infinity : limit;
    line.remeasure();
    setNow(null);
  };
  const experiment = ({ id, cycles, cv, limit }) => {
    patch({ cycles, cv, limit, exp: id, play: true });
    sim.start();
    setNow(null);
  };

  useLoop([sceneRef, rateRef], (dt, seen) => {
    if (sim.ui.play) sim.line.advance((dt / 1000) * sim.ui.pace);
    if (seen(sceneRef)) draw(sceneRef.current, sim.line, { dark, names, dt: dt || 16, pace: sim.ui.pace, slowest });
  });
  useEffect(() => {
    const read = () => setNow({ ...sim.line.measure(), inside: sim.line.inside, stopped: sim.line.stations.map((s) => s.stopped > 0) });
    read();
    const timer = setInterval(read, 400);
    return () => clearInterval(timer);
  }, [sim]);
  useEffect(() => {
    const paint = () => drawCharts(rateRef.current, leadRef.current, { cycles: ui.cycles, limit: ui.limit, now: now?.rate ? now : null, dark });
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [ui, now, dark]);

  const number = (v, digits = 0) => intl.formatNumber(v, { maximumFractionDigits: digits });
  const wait = <span className="text-(--soft)">…</span>;

  return (
    <Page theme={THEME}>
      <header>
        <Head title="flTitle" lead="flLead" />
        <canvas ref={sceneRef} role="img" aria-label={intl.formatMessage({ id: 'flCanvasLabel' })} className="block h-[clamp(250px,38svh,380px)] w-full" />
      </header>

      <section aria-label={intl.formatMessage({ id: 'flControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Figure label="flRate">{now?.rate ? <FormattedMessage id="flPerHour" values={{ n: number(now.rate) }} /> : wait}</Figure>
            <Figure label="flCapacity"><FormattedMessage id="flPerHour" values={{ n: number(3600 / Math.max(...ui.cycles)) }} /></Figure>
            <Figure label="flInside"><FormattedMessage id="flPieces" values={{ n: number(now?.inside ?? 0) }} /></Figure>
            <Figure label="flLeadTime">{now?.lead ? <FormattedMessage id="flMinutes" values={{ n: number(now.lead / 60) }} /> : wait}</Figure>
          </dl>

          <h2 className="mt-7 font-semibold"><FormattedMessage id="flExpTitle" /></h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {EXPERIMENTS.map((e) => <Toggle key={e.id} on={ui.exp === e.id} onClick={() => experiment(e)} label={`flExp${e.id}`} />)}
          </div>
          <p aria-live="polite" className="mt-3 max-w-[80ch] text-(--soft) sm:min-h-[3.2em]"><FormattedMessage id={ui.exp ? `flExp${ui.exp}Text` : 'flExpOwn'} /></p>

          <h2 className="mt-6 font-semibold"><FormattedMessage id="flMachines" /></h2>
          <div className="mt-3 grid grid-cols-1 gap-x-7 gap-y-3 sm:grid-cols-2 lg:grid-cols-5">
            {ui.cycles.map((cycle, i) => (
              <div key={NAMES[i]} className="min-w-0">
                <Slider id={`fl-m${i}`} label={NAMES[i]} out={<FormattedMessage id="flSeconds" values={{ n: cycle }} />} min={20} max={120} step={5} value={cycle}
                  onChange={(v) => tune({ cycles: ui.cycles.map((x, k) => (k === i ? v : x)) })} />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-(--soft) tabular-nums"><FormattedMessage id="flBusy" values={{ n: now?.busy ? Math.round(now.busy[i] * 100) : '…' }} /></span>
                  <button type="button" disabled={now?.stopped?.[i]} onClick={() => { sim.line.stations[i].stopped = 900; }} className={`${BTN} px-3 text-sm`}
                    aria-label={`${names[i]}: ${intl.formatMessage({ id: 'flStop' })}`}><FormattedMessage id={now?.stopped?.[i] ? 'flStopped' : 'flStop'} /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-3 md:grid-cols-3">
            <Slider id="fl-limit" label="flLimit" out={ui.limit === NO_LIMIT ? <FormattedMessage id="flNoLimit" /> : <FormattedMessage id="flPieces" values={{ n: ui.limit }} />} min={1} max={NO_LIMIT} value={ui.limit} onChange={(limit) => tune({ limit })} />
            <Slider id="fl-cv" label="flCv" out={`${Math.round(ui.cv * 100)}%`} min={0} max={1} step={0.05} value={ui.cv} onChange={(cv) => tune({ cv })} />
            <div className="flex flex-wrap items-center gap-2.5">
              <Toggle on={ui.play} onClick={() => patch({ play: !ui.play })} label="flPlay" />
              {PACES.map((p) => <Toggle key={p} on={ui.pace === p} onClick={() => patch({ pace: p })} label="flPace" values={{ n: p / 60 }} />)}
            </div>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-(--soft)">
            <FormattedMessage id="flFresh" /><span className="h-3 w-32 rounded-full" style={{ background: AGE_SCALE }} /><FormattedMessage id="flOld" />
          </p>
        </div>
      </section>

      <section aria-labelledby="fl-law" className={PAD}>
        <div className={WRAP}>
          <h2 id="fl-law" className={H2}><FormattedMessage id="flLawTitle" /></h2>
          <div className="grid grid-cols-1 gap-x-14 md:grid-cols-2">
            <p className={SOFT}><FormattedMessage id="flLaw1" /></p>
            <p className={SOFT}><FormattedMessage id="flLaw2" /></p>
          </div>
          <p className="mt-6 text-[clamp(19px,2.4vw,28px)] font-semibold tabular-nums">
            {now?.rate && ui.limit !== NO_LIMIT
              ? <FormattedMessage id="flLittle" values={{ rate: number(now.rate / 60, 2), lead: number(now.lead / 60, 1), inside: number((now.rate / 3600) * now.lead, 1) }} />
              : <FormattedMessage id="flLittlePlain" />}
          </p>
          <div className="mt-7 grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-2">
            {[[rateRef, 'flChartRate'], [leadRef, 'flChartLead']].map(([ref, key]) => (
              <figure key={key} className="m-0 min-w-0">
                <figcaption className="font-medium"><FormattedMessage id={key} /></figcaption>
                <canvas ref={ref} role="img" aria-label={intl.formatMessage({ id: `${key}Label` })} className="mt-2 h-[clamp(200px,26vw,300px)] w-full" />
              </figure>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            <Key colour={c.best} dashed><FormattedMessage id="flKeyBest" /></Key>
            <Key colour={c.real}><FormattedMessage id="flKeyRandom" /></Key>
            <Key colour={c.slow}><FormattedMessage id="flKeyNow" /></Key>
          </p>
        </div>
      </section>

      <section aria-labelledby="fl-real" className={`bg-[#ffb37a] text-[#2a1206] ${PAD}`}>
        <div className={`${WRAP} grid grid-cols-1 gap-x-14 gap-y-6 md:grid-cols-2`}>
          <h2 id="fl-real" className={H2}><FormattedMessage id="flRealTitle" /></h2>
          <div className="max-w-[62ch] [--bg:#ffffff] [--ink:#2a1206]">
            <p><FormattedMessage id="flReal1" /></p>
            <p className="mt-4"><FormattedMessage id="flReal2" values={{ operex: outside(OPEREX[lang] ?? OPEREX.en), analytics: outside(ANALYTICS[lang] ?? ANALYTICS.en) }} /></p>
            <a href={OPEREX[lang] ?? OPEREX.en} target="_blank" rel="noopener" className={`${MAIN} mt-6 inline-flex items-center `}><FormattedMessage id="flOperexLink" /></a>
          </div>
        </div>
      </section>

      <Section>
        <Words title="flAboutTitle" texts={['flAbout1', 'flAbout2', 'flAbout3']} values={{ little: cited('https://doi.org/10.1287/opre.9.3.383'), jam: inside(projectPath(lang, 'traffic-jam')) }} />
        <Guide title="flGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="flMadeTitle" texts={['flMade1', 'flMade2']} />
        <Words title="flSimpleTitle" texts={['flSimple1', 'flSimple2']} />
      </Section>
    </Page>
  );
}
