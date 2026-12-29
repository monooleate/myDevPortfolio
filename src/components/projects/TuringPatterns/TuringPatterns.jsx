import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { MAP, PRESETS, mapPoint, mapSpot } from './gray';
import { SKINS, createReaction } from './renderer';
import { Guide, H2, Head, MAIN, PAD, PRESS, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, media, useLoop } from '../lab/kit';

const THEME = '[--bg:#f7f4ee] [--alt:#ece6da] [--panel:#ffffff] [--ink:#1d1a16] [--soft:#5a5248] [--line:#9a8f80] [--hot:#9a4a06] [--on-hot:#ffffff]'
  + ' dark:[--bg:#12100d] dark:[--alt:#1a1713] dark:[--panel:#1d1a15] dark:[--ink:#f7f2e8] dark:[--soft:#bdb3a4] dark:[--line:#695f51] dark:[--hot:#f5b84a] dark:[--on-hot:#1a1206]';
const CELL = 2; // CSS pixels per cell of the field
const WARM = 1400; // steps done before the first picture
const PACES = [6, 18, 40]; // steps a frame
const BRUSH = 0.022;
const GUIDE = ['tuGuidePaint', 'tuGuideMap', 'tuGuideF', 'tuGuideK', 'tuGuideSkin'];

function createSim() {
  return {
    gl: null, strokes: [], warm: WARM, dirty: true,
    ui: { preset: 'zebra', f: PRESETS[0].f, k: PRESETS[0].k, skin: 'zebra', play: !calm(), pace: 18, map: false, erase: false, touch: !media('(pointer: coarse)') },
  };
}

export default function TuringPatterns() {
  const intl = useIntl();
  const { lang } = useParams();
  const canvasRef = useRef(null);
  const [sim] = useState(createSim);
  const [ui, setUi] = useState(sim.ui);
  const [failed, setFailed] = useState(false);

  const patch = (p) => {
    sim.ui = { ...sim.ui, ...p };
    sim.dirty = true;
    setUi(sim.ui);
  };
  const seed = (drops) => {
    const { clientWidth: w, clientHeight: h } = canvasRef.current;
    if (!sim.gl || !w) return;
    const cols = Math.min(900, Math.round(w / CELL));
    const rows = Math.round((cols * h) / w);
    sim.gl.seed(cols, rows, drops ?? Math.round((cols * rows) / 1700));
    sim.dirty = true;
  };
  const latest = useRef(seed);
  useEffect(() => { latest.current = seed; });

  useEffect(() => {
    const canvas = canvasRef.current;
    let gl;
    try {
      gl = createReaction(canvas);
    } catch {
      setFailed(true);
      return undefined;
    }
    sim.gl = gl;
    sim.warm = WARM;
    let width = 0;
    const watch = new ResizeObserver(() => {
      // a phone's address bar changes the height all the time: only the width counts
      if (Math.abs(canvas.clientWidth - width) < 8) {
        sim.dirty = true;
        return;
      }
      width = canvas.clientWidth;
      latest.current();
      sim.warm = WARM;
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

  useLoop([canvasRef], () => {
    const { gl, ui: s } = sim;
    if (!gl?.w) return;
    let steps = s.play ? s.pace : 0;
    if (sim.warm > 0) { // a pattern is there soon after opening, even when it stands still
      steps = Math.max(steps, 70);
      sim.warm -= steps;
    }
    const strokes = sim.strokes.splice(0);
    for (const brush of strokes) gl.run(1, { ...s, brush });
    if (steps) gl.run(steps, s);
    if (steps || strokes.length || sim.dirty) gl.show(s.skin);
    sim.dirty = false;
  });

  const choose = (p) => {
    patch({ preset: p.id, f: p.f, k: p.k, skin: p.skin, map: false, play: true });
    seed();
    sim.warm = WARM / 2;
  };
  const showMap = () => {
    patch({ map: !ui.map, play: true });
    const { clientWidth: w, clientHeight: h } = canvasRef.current;
    seed(ui.map ? undefined : Math.round((w * h) / CELL / CELL / 500));
    sim.warm = WARM;
  };
  const tune = (p) => patch({ ...p, preset: null, map: false });

  const last = useRef(null);
  const point = (e) => {
    const b = canvasRef.current.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height];
  };
  const down = (e) => {
    if (e.button !== 0) return;
    const p = point(e);
    if (ui.map) {
      const { f, k } = mapPoint(p[0], 1 - p[1]);
      patch({ f: Number(f.toFixed(4)), k: Number(k.toFixed(4)), preset: null, map: false });
      seed();
      sim.warm = WARM / 2;
      return;
    }
    if (!ui.touch) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = p;
    sim.strokes.push({ from: p, to: p, size: BRUSH, erase: ui.erase });
  };
  const move = (e) => {
    if (!last.current) return;
    const p = point(e);
    sim.strokes.push({ from: last.current, to: p, size: BRUSH, erase: ui.erase });
    last.current = p;
  };
  const up = () => { last.current = null; };
  const spot = mapSpot(ui);

  return (
    <Page theme={THEME}>
      <header>
        <Head title="tuTitle" lead="tuLead" />
        <div className="relative">
          <canvas ref={canvasRef} role="img" aria-label={intl.formatMessage({ id: 'tuCanvasLabel' })}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            className={`block h-[clamp(320px,60svh,680px)] w-full select-none bg-(--alt) ${ui.touch && !ui.map ? 'cursor-crosshair touch-none' : 'touch-pan-y'} ${ui.map ? 'cursor-pointer' : ''}`} />
          {ui.map && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_#000]" style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }} />
              <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/75 px-3 py-1.5 text-sm text-white"><FormattedMessage id="tuMapHint" /></p>
            </>
          )}
          {failed && <p className="absolute inset-0 m-auto h-fit w-fit max-w-[44ch] rounded-xl bg-(--panel) p-5"><FormattedMessage id="tuNoGl" /></p>}
        </div>
      </header>

      <section aria-label={intl.formatMessage({ id: 'tuControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" aria-pressed={ui.preset === p.id} onClick={() => choose(p)} className={`${PRESS} flex min-w-0 flex-col gap-2 rounded-xl p-2 text-sm`}>
                <span className="h-9 w-full rounded-md" style={{ background: `linear-gradient(90deg, ${SKINS[p.skin].colours.join(',')})` }} />
                <FormattedMessage id={`tuPre_${p.id}`} />
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-3 max-w-[80ch] text-(--soft) sm:min-h-[3.2em]"><FormattedMessage id={ui.map ? 'tuMapText' : ui.preset ? `tuPre_${ui.preset}Text` : 'tuOwn'} /></p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={showMap} aria-pressed={ui.map} className={ui.map ? `${PRESS} min-h-11 rounded-full px-[18px]` : MAIN}><FormattedMessage id="tuMap" /></button>
            <Toggle on={ui.play} onClick={() => patch({ play: !ui.play })} label="tuPlay" />
            {PACES.map((p, i) => <Toggle key={p} on={ui.pace === p} onClick={() => patch({ pace: p })} label={`tuPace${i + 1}`} />)}
            <Toggle on={ui.touch && !ui.erase} onClick={() => patch({ touch: !ui.touch || ui.erase, erase: false })} label="tuPaint" />
            <Toggle on={ui.touch && ui.erase} onClick={() => patch(ui.erase && ui.touch ? { erase: false, touch: false } : { erase: true, touch: true })} label="tuErase" />
            <Toggle on={false} onClick={() => { patch({ map: false }); seed(0); }} label="tuClear" />
            <Toggle on={false} onClick={() => { patch({ map: false }); seed(); }} label="tuDrops" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Slider id="tu-f" label="tuFeed" out={intl.formatNumber(ui.f, { minimumFractionDigits: 4 })} min={MAP.f0} max={MAP.f1} step={0.0005} value={ui.f} onChange={(f) => tune({ f })} />
            <Slider id="tu-k" label="tuKill" out={intl.formatNumber(ui.k, { minimumFractionDigits: 4 })} min={MAP.k0} max={MAP.k1} step={0.0005} value={ui.k} onChange={(k) => tune({ k })} />
            <div role="group" aria-label={intl.formatMessage({ id: 'tuSkin' })}>
              <span className="font-medium"><FormattedMessage id="tuSkin" /></span>
              <div className="mt-1 flex gap-2">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={ui.skin === p.skin} aria-label={intl.formatMessage({ id: `tuPre_${p.id}` })} onClick={() => patch({ skin: p.skin })}
                    className="h-11 w-11 cursor-pointer rounded-full border-2 border-(--line) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink) aria-pressed:border-4 aria-pressed:border-(--hot)"
                    style={{ background: `linear-gradient(135deg, ${SKINS[p.skin].colours[0]} 45%, ${SKINS[p.skin].colours[3]} 55%)` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="tu-rec" className={`bg-[#f5c56b] text-[#241603] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="tu-rec" className={H2}><FormattedMessage id="tuRecipeTitle" /></h2>
          <p className="mt-4 max-w-[66ch]"><FormattedMessage id="tuRecipeText" /></p>
          <ol className="mt-8 grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`tuRecipe${i}`} /></h3>
                <p className="mt-2 max-w-[38ch]"><FormattedMessage id={`tuRecipe${i}Text`} /></p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Section>
        <Words title="tuAboutTitle" texts={['tuAbout1', 'tuAbout2', 'tuAbout3']} values={{
          turing: cited('https://doi.org/10.1098/rstb.1952.0012'),
          fish: cited('https://doi.org/10.1038/376765a0'),
          toes: cited('https://doi.org/10.1126/science.1252960'),
        }} />
        <Guide title="tuGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="tuMadeTitle" texts={['tuMade1', 'tuMade2']} values={{ pearson: cited('https://doi.org/10.1126/science.261.5118.189'), hole: inside(projectPath(lang, 'black-hole')) }} />
        <div className="min-w-0">
          <h2 className={H2}><FormattedMessage id="tuSimpleTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="tuSimple1" /></p>
          <p className={SOFT}><FormattedMessage id="tuSimple2" /></p>
        </div>
      </Section>
    </Page>
  );
}
