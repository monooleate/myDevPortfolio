import { useEffect, useMemo, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { cook, frameAt } from './heat';
import { LOOK, createCut, drawChart, scaleCss } from './draw';
import { Figure, Guide, H2, Head, Key, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#fdf6f1] [--alt:#f7e9df] [--panel:#ffffff] [--ink:#2a1410] [--soft:#6b4c42] [--line:#a58679] [--hot:#b93a0a] [--on-hot:#ffffff]'
  + ' dark:[--bg:#170c08] dark:[--alt:#1f110c] dark:[--panel:#22130e] dark:[--ink:#fdf1ea] dark:[--soft:#cdb0a5] dark:[--line:#74544a] dark:[--hot:#ff8a50] dark:[--on-hot:#1c0c06]';
const START = 5; // °C, from the fridge
const PRESETS = [
  { id: 'pulled', thickness: 110, air: 110, target: 90, foil: null },
  { id: 'foil', thickness: 110, air: 110, target: 90, foil: 65 },
  { id: 'loin', thickness: 70, air: 130, target: 65, foil: null },
  { id: 'steak', thickness: 35, air: 180, target: 55, foil: null },
];
const PLAY = 14000; // ms for a whole cook
const GUIDE = ['mhGuideThick', 'mhGuideAir', 'mhGuideTarget', 'mhGuideFoil', 'mhGuideTime'];
const COMPARE = [40, 80, 120];

export default function MeatHeat() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const cutRef = useRef(null);
  const chartRef = useRef(null);
  const [cut] = useState(() => (typeof document === 'undefined' ? null : createCut()));
  const [set, setSet] = useState(PRESETS[0]);
  const [camera, setCamera] = useState(false);
  const [play, setPlay] = useState(!calm());
  const [hour, setHour] = useState(0);
  const clock = useRef({ hour: 0, shown: 0 });

  const { thickness, air, target, foil } = set;
  const run = useMemo(() => cook({ thickness, air, target, start: START, wrapAt: foil }), [thickness, air, target, foil]);
  // with foil, the same piece without it is drawn as well
  const other = useMemo(() => (foil === null ? null : cook({ thickness, air, target, start: START })), [thickness, air, target, foil]);
  const sizes = useMemo(() => COMPARE.map((mm) => ({ mm, hours: cook({ thickness: mm, air: 120, target: 65, start: START }).hours })), []);
  const c = dark ? LOOK.dark : LOOK.light;

  const seek = (h) => {
    clock.current.hour = h;
    setHour(h);
  };
  const change = (p) => {
    setSet({ ...set, id: null, ...p });
    // with new settings the picture keeps its place in the cook
    clock.current.hour = Math.min(clock.current.hour, 48);
  };
  const choose = (p) => {
    setSet(p);
    seek(0);
    setPlay(true);
  };

  useLoop([cutRef, chartRef], (dt) => {
    const t = clock.current;
    if (play) t.hour += (dt / PLAY) * run.hours;
    if (t.hour >= run.hours) {
      t.hour = run.hours;
      if (play) setPlay(false);
    }
    const key = `${t.hour}|${set.thickness}|${air}|${target}|${foil}|${camera}|${dark}|${cutRef.current.clientWidth}|${chartRef.current.clientWidth}`;
    if (key === t.key) return;
    t.key = key;
    cut(cutRef.current, frameAt(run.frames, t.hour), { camera, wrapped: run.wrapped !== null && t.hour >= run.wrapped, scale: 0.55 + 0.45 * (thickness / 160) });
    drawChart(chartRef.current, { run, other, hour: t.hour, air, target, dark });
    setHour(t.hour);
  });
  useEffect(() => { clock.current.key = null; }, [run, dark]);

  const now = frameAt(run.frames, Math.min(hour, run.hours));
  const time = (h) => {
    const m = Math.round(h * 60);
    return intl.formatMessage({ id: 'mhTime' }, { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') });
  };
  const values = {
    done: run.done === null ? null : time(run.done),
    stall: run.stall ? time(run.stall.to - run.stall.from) : null,
    at: run.stall ? Math.round(run.stall.core) : null,
  };
  const ratio = (a, b) => intl.formatNumber(sizes[b].hours / sizes[a].hours, { maximumFractionDigits: 1 });

  return (
    <Page theme={THEME}>
      <header>
        <Head title="mhTitle" lead="mhLead" />
        <div className={`${WRAP} grid grid-cols-1 gap-x-10 gap-y-5 pb-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <canvas ref={cutRef} role="img" aria-label={intl.formatMessage({ id: 'mhCutLabel' })} className="h-[clamp(240px,42svh,420px)] w-full" />
          <div className="min-w-0">
            <canvas ref={chartRef} role="img" aria-label={intl.formatMessage({ id: 'mhChartLabel' })} className="h-[clamp(220px,34svh,350px)] w-full" />
            <input type="range" aria-label={intl.formatMessage({ id: 'mhScrub' })} aria-valuetext={time(hour)} min={0} max={run.hours} step={run.hours / 400} value={Math.min(hour, run.hours)}
              onChange={(e) => { setPlay(false); seek(Number(e.target.value)); }} className="m-0 h-11 w-full cursor-pointer accent-(--hot)" />
            <p className="flex flex-wrap gap-x-5 gap-y-1">
              <Key colour={c.core}><FormattedMessage id="mhKeyCore" /></Key>
              <Key colour={c.surface}><FormattedMessage id="mhKeySurface" /></Key>
              {other && <Key colour={c.other} dashed><FormattedMessage id="mhKeyOther" /></Key>}
            </p>
          </div>
        </div>
      </header>

      <section aria-label={intl.formatMessage({ id: 'mhControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Figure label="mhClock">{time(Math.min(hour, run.hours))}</Figure>
            <Figure label="mhCore">{Math.round(now.core)} °C</Figure>
            <Figure label="mhSurface">{Math.round(now.surface)} °C</Figure>
            <Figure label="mhLoss">{Math.round(now.lost * 100)}%</Figure>
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => { if (!play && clock.current.hour >= run.hours) seek(0); setPlay(!play); }} className={MAIN}><FormattedMessage id={play ? 'mhPause' : 'mhPlay'} /></button>
            {PRESETS.map((p) => <Toggle key={p.id} on={set.id === p.id} onClick={() => choose(p)} label={`mhPre_${p.id}`} />)}
            <Toggle on={camera} onClick={() => setCamera(!camera)} label="mhCamera" />
          </div>
          <p aria-live="polite" className="mt-4 max-w-[80ch] text-(--soft) sm:min-h-[3.2em]">
            <FormattedMessage id={run.done === null ? 'mhNever' : run.stall ? 'mhDoneStall' : 'mhDone'} values={values} />
            {other && run.done !== null && other.done !== null && other.done - run.done > 0.05 && <>{' '}<FormattedMessage id="mhFoilSaved" values={{ saved: time(other.done - run.done) }} /></>}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            <Slider id="mh-thick" label="mhThickness" out={`${thickness} mm`} min={20} max={160} step={5} value={thickness} onChange={(v) => change({ thickness: v })} />
            <Slider id="mh-air" label="mhAir" out={`${air} °C`} min={90} max={220} step={5} value={air} onChange={(v) => change({ air: v })} />
            <Slider id="mh-target" label="mhTarget" out={`${target} °C`} min={50} max={95} value={target} onChange={(v) => change({ target: v })} />
            <Slider id="mh-foil" label="mhFoil" out={foil === null ? <FormattedMessage id="mhFoilNone" /> : `${foil} °C`} min={39} max={85} value={foil ?? 39} onChange={(v) => change({ foil: v < 40 ? null : v })} />
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 text-sm text-(--soft)">5 °C<span className="h-3 w-40 rounded-full" style={{ background: scaleCss(camera) }} />95 °C</p>
        </div>
      </section>

      <Section>
        <Words title="mhStallTitle" texts={['mhStall1', 'mhStall2']} />
        <Words title="mhFoilTitle" texts={['mhFoil1', 'mhFoil2']} />
      </Section>

      <section aria-labelledby="mh-size" className={`bg-[#ffc9a3] text-[#2a1410] ${PAD}`}>
        <div className={`${WRAP} [--ink:#2a1410] [--soft:#5a3324]`}>
          <h2 id="mh-size" className={H2}><FormattedMessage id="mhSizeTitle" /></h2>
          <p className="mt-4 max-w-[70ch]"><FormattedMessage id="mhSizeText" values={{ x: ratio(0, 1), y: ratio(0, 2) }} /></p>
          <ul className="mt-8 space-y-4">
            {sizes.map((s) => (
              <li key={s.mm} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-4">
                <span className="font-semibold tabular-nums">{s.mm} mm</span>
                <span className="flex items-center gap-3"><span className="h-7 min-w-1 rounded-r-full bg-[#b93a0a]" style={{ width: `${(s.hours / sizes[2].hours) * 78}%` }} /><span className="whitespace-nowrap font-semibold tabular-nums">{time(s.hours)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section>
        <Words title="mhMathTitle" texts={['mhMath1', 'mhMath2']} values={{ bbq: inside(projectPath(lang, 'clay-pot-bbq')) }}>
          <math display="block" className="mt-5 w-fit max-w-full overflow-x-auto overflow-y-hidden py-1.5 text-[1.3rem]">
            <mfrac><mrow><mo>∂</mo><mi>T</mi></mrow><mrow><mo>∂</mo><mi>t</mi></mrow></mfrac><mo>=</mo><mfrac><mi>α</mi><mi>r</mi></mfrac>
            <mfrac><mo>∂</mo><mrow><mo>∂</mo><mi>r</mi></mrow></mfrac><mo>(</mo><mi>r</mi><mfrac><mrow><mo>∂</mo><mi>T</mi></mrow><mrow><mo>∂</mo><mi>r</mi></mrow></mfrac><mo>)</mo>
          </math>
        </Words>
        <Guide title="mhGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="mhMadeTitle" texts={['mhMade1', 'mhMade2']} />
        <div className="min-w-0">
          <h2 className={H2}><FormattedMessage id="mhSimpleTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="mhSimple1" /></p>
          <p className={SOFT}><FormattedMessage id="mhSimple2" /></p>
        </div>
      </Section>
    </Page>
  );
}
