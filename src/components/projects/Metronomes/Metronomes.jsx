import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useOutletContext, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';
import { DT, createBoard, order } from './metro';
import { LOOK, drawBoard, drawCircle, drawOrder, wheel } from './draw';
import { BTN, Figure, Guide, H2, Head, MAIN, PAD, Page, SOFT, Section, Slider, Toggle, WRAP, Words, calm, cited, inside, useLoop } from '../lab/kit';

const THEME = '[--bg:#eef0fb] [--alt:#e2e5f6] [--panel:#ffffff] [--ink:#17182b] [--soft:#51557a] [--line:#8488ab] [--hot:#be185d] [--on-hot:#ffffff]'
  + ' dark:[--bg:#0e0c1c] dark:[--alt:#151328] dark:[--panel:#1a1830] dark:[--ink:#f2f2fd] dark:[--soft:#b0b2d6] dark:[--line:#575a85] dark:[--hot:#f472b6] dark:[--on-hot:#22081a]';
const CYCLE = 0.8; // seconds of one full swing at normal speed
const RATE = (2 * Math.PI) / CYCLE; // model time per second
const PACES = [1, 4];
const GUIDE = ['mtGuideCount', 'mtGuideBoard', 'mtGuideSpread', 'mtGuideFix', 'mtGuideSound'];

function createSim() {
  const sim = { board: null, list: [], carry: 0, seconds: 0, seed: 1, ui: { n: 30, coupling: 0.1, spread: 0.1, fixed: false, play: !calm(), pace: 1, sound: false } };
  sim.start = () => {
    const { n, coupling, spread, fixed } = sim.ui;
    sim.board = createBoard({ n, coupling: fixed ? 0 : coupling, spread: spread / 100, seed: sim.seed++ });
    sim.list = [[0, order(sim.board).r]];
    sim.seconds = 0;
    sim.carry = 0;
  };
  sim.start();
  return sim;
}

/** Short clicks, placed left to right like the metronomes. */
function createSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.03), audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.004));
  return {
    click(i, n, loud) {
      const source = audio.createBufferSource();
      source.buffer = noise;
      const tone = audio.createBiquadFilter();
      tone.type = 'bandpass';
      tone.frequency.value = 1700 + ((i * 397) % 900);
      const gain = audio.createGain();
      gain.gain.value = loud;
      const pan = audio.createStereoPanner();
      pan.pan.value = n > 1 ? ((i / (n - 1)) * 2 - 1) * 0.7 : 0;
      source.connect(tone).connect(gain).connect(pan).connect(audio.destination);
      source.start();
    },
    close: () => audio.close(),
  };
}

export default function Metronomes() {
  const intl = useIntl();
  const { lang } = useParams();
  const { dark } = useOutletContext();
  const boardRef = useRef(null);
  const circleRef = useRef(null);
  const chartRef = useRef(null);
  const sound = useRef(null);
  const [sim] = useState(createSim);
  const [ui, setUi] = useState(sim.ui);
  const [now, setNow] = useState({ r: 0, seconds: 0 });

  const patch = (p, restart) => {
    sim.ui = { ...sim.ui, ...p };
    setUi(sim.ui);
    if (restart) sim.start();
    sim.board.coupling = sim.ui.fixed ? 0 : sim.ui.coupling;
    sim.board.spread(sim.ui.spread / 100);
  };
  const toggleSound = () => {
    if (ui.sound) {
      sound.current?.close();
      sound.current = null;
    } else sound.current = createSound();
    patch({ sound: !ui.sound });
  };
  useEffect(() => () => sound.current?.close(), []);

  useLoop([boardRef, circleRef, chartRef], (dt, seen) => {
    const { board } = sim;
    if (sim.ui.play) {
      const seconds = (dt / 1000) * sim.ui.pace;
      sim.seconds += seconds;
      sim.carry += seconds * RATE;
      const before = sound.current ? Float64Array.from(board.angle) : null;
      while (sim.carry >= DT) {
        board.step();
        sim.carry -= DT;
      }
      if (before) {
        const hits = [];
        for (let i = 0; i < board.n; i++) if (before[i] < 0 !== board.angle[i] < 0) hits.push(i);
        hits.slice(0, 14).forEach((i) => sound.current.click(i, board.n, Math.min(0.5, 1.4 / Math.sqrt(board.n))));
      }
      if (sim.seconds - sim.list[sim.list.length - 1][0] > 0.25) {
        sim.list.push([sim.seconds, order(board).r]);
        if (sim.list.length > 1200) sim.list.splice(0, 400);
      }
    }
    if (seen(boardRef)) drawBoard(boardRef.current, board, { dark, fixed: sim.ui.fixed });
    if (seen(circleRef)) drawCircle(circleRef.current, board, dark);
    if (seen(chartRef)) drawOrder(chartRef.current, sim.list, 120, dark);
  });
  useEffect(() => {
    const read = () => setNow({ r: order(sim.board).r, seconds: sim.seconds });
    read();
    const timer = setInterval(read, 300);
    return () => clearInterval(timer);
  }, [sim]);

  const c = dark ? LOOK.dark : LOOK.light;
  const state = ui.fixed ? 'mtStateFixed' : now.r > 0.95 ? 'mtStateSync' : now.r > 0.6 ? 'mtStateAlmost' : 'mtStateMess';

  return (
    <Page theme={THEME}>
      <header>
        <Head title="mtTitle" lead="mtLead" />
        <canvas ref={boardRef} role="img" aria-label={intl.formatMessage({ id: 'mtCanvasLabel' })} className="block h-[clamp(340px,58svh,620px)] w-full" />
      </header>

      <section aria-label={intl.formatMessage({ id: 'mtControls' })} className="bg-(--panel)">
        <div className={`${WRAP} py-6`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => patch({ play: true }, true)} className={MAIN}><FormattedMessage id="mtShuffle" /></button>
            <Toggle on={ui.play} onClick={() => patch({ play: !ui.play })} label="mtPlay" />
            <Toggle on={ui.fixed} onClick={() => patch({ fixed: !ui.fixed })} label="mtFix" />
            <button type="button" aria-pressed={ui.sound} onClick={toggleSound} className={BTN}><FormattedMessage id="mtSound" /></button>
            {PACES.map((p) => <Toggle key={p} on={ui.pace === p} onClick={() => patch({ pace: p })} label="mtPace" values={{ n: p }} />)}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:gap-x-14">
            <Figure label="mtOrder">{Math.round(now.r * 100)}%</Figure>
            <Figure label="mtSince"><FormattedMessage id="mtSeconds" values={{ n: Math.round(now.seconds) }} /></Figure>
            <div aria-live="polite" className="col-span-2 self-end text-(--soft) sm:col-span-1"><FormattedMessage id={state} /></div>
          </dl>
          <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-3">
            <Slider id="mt-n" label="mtCount" out={ui.n} min={2} max={60} value={ui.n} onChange={(n) => patch({ n }, true)} />
            <Slider id="mt-board" label="mtBoard" out={`${Math.round(ui.coupling * 100)}%`} min={0.01} max={0.15} step={0.01} value={ui.coupling} onChange={(coupling) => patch({ coupling })} />
            <Slider id="mt-spread" label="mtSpread" out={`±${intl.formatNumber(ui.spread, { maximumFractionDigits: 1 })}%`} min={0} max={10} step={0.1} value={ui.spread} onChange={(spread) => patch({ spread })} />
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-(--soft)"><FormattedMessage id="mtColour" /><span className="h-3 w-40 rounded-full" style={{ background: wheel(dark) }} /></p>
        </div>
      </section>

      <section aria-labelledby="mt-measure" className={PAD}>
        <div className={WRAP}>
          <div className="grid grid-cols-1 gap-x-14 md:grid-cols-2">
            <h2 id="mt-measure" className={H2}><FormattedMessage id="mtMeasureTitle" /></h2>
            <p className="mt-4 max-w-[62ch] text-(--soft) md:mt-0"><FormattedMessage id="mtMeasure1" /></p>
          </div>
          <div className="mt-8 grid grid-cols-1 items-center gap-x-14 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <canvas ref={circleRef} role="img" aria-label={intl.formatMessage({ id: 'mtCircleLabel' })} className="mx-auto h-[280px] w-full max-w-[320px]" />
            <figure className="m-0 min-w-0">
              <canvas ref={chartRef} role="img" aria-label={intl.formatMessage({ id: 'mtChartLabel' })} className="h-[clamp(200px,24vw,280px)] w-full" />
              <figcaption className="mt-2 text-sm" style={{ color: c.soft }}><FormattedMessage id="mtChartNote" /></figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section aria-labelledby="mt-why" className={`bg-[#ffc2dd] text-[#2b0a1c] ${PAD}`}>
        <div className={WRAP}>
          <h2 id="mt-why" className={H2}><FormattedMessage id="mtWhyTitle" /></h2>
          <ol className="mt-7 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <li key={i} className="min-w-0">
                <h3 className="text-xl font-semibold"><FormattedMessage id={`mtWhy${i}`} /></h3>
                <p className="mt-2 max-w-[42ch]"><FormattedMessage id={`mtWhy${i}Text`} /></p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Section>
        <Words title="mtAboutTitle" texts={['mtAbout1', 'mtAbout2', 'mtAbout3']} values={{ bridge: cited('https://doi.org/10.1038/s41467-021-27568-y'), life: inside(projectPath(lang, 'game-of-life')) }} />
        <Guide title="mtGuideTitle" items={GUIDE} />
      </Section>
      <Section alt>
        <Words title="mtMadeTitle" texts={['mtMade1', 'mtMade2']} values={{ paper: cited('https://doi.org/10.1119/1.1501118') }} />
        <div className="min-w-0">
          <h2 className={H2}><FormattedMessage id="mtSimpleTitle" /></h2>
          <p className={SOFT}><FormattedMessage id="mtSimple1" /></p>
          <p className={SOFT}><FormattedMessage id="mtSimple2" /></p>
        </div>
      </Section>
    </Page>
  );
}
