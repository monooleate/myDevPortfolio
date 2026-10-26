import { useState, useMemo, useEffect, useRef, useId } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import {
  minTesters,
  capacity,
  drinks,
  encode,
  decode,
  dorfmanTestsPerPerson,
  dorfmanCurve,
  optimalGroup,
  SIM_MIN_BOTTLES,
  SIM_MAX_BOTTLES,
  CALC_MAX_BOTTLES,
  CALC_MAX_ROUNDS,
  POOL_MIN_GROUP,
  POOL_MAX_GROUP,
} from './groupTestingMath';

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

// Rich-text tags used inside the gt* i18n messages.
const rich = {
  b: (chunks) => <strong className="font-semibold text-gray-900 dark:text-gray-100">{chunks}</strong>,
  sup: (chunks) => <sup>{chunks}</sup>,
  sub: (chunks) => <sub>{chunks}</sub>,
};

const CARD = 'bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl shadow-lg border border-gray-200 dark:border-slate-700 p-5 sm:p-6';
const H2 = 'text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100';
const PROSE = 'text-sm sm:text-base leading-relaxed text-gray-700 dark:text-gray-300';
const FORMULA = 'my-3 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 text-center font-mono text-sm sm:text-base text-gray-800 dark:text-gray-200 break-words';
const INPUT = 'w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border text-gray-800 dark:text-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent';
const BTN_PRIMARY = 'px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold shadow-md transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800';
const BTN_SECONDARY = 'px-3 py-2 rounded-xl text-sm font-medium border bg-gray-50 dark:bg-slate-700/50 border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

// Parse a user-typed number. Accepts a decimal comma (Hungarian input).
function parseNum(raw, { integer, min, max }) {
  const s = String(raw).trim().replace(',', '.');
  if (s === '' || !/^-?\d*\.?\d+$/.test(s)) return null;
  const v = Number(s);
  if (!Number.isFinite(v) || v < min || v > max) return null;
  if (integer && !Number.isInteger(v)) return null;
  return v;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

// Labelled text input with inline validation (aria-invalid + described error).
function NumberField({ label, value, onChange, error, inputMode = 'numeric', className = '' }) {
  const id = useId();
  return (
    <div className={className}>
      {/* No `uppercase` here: labels contain math variables (n, t, p, g). */}
      <label htmlFor={id} className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`${INPUT} ${error ? 'border-red-400 dark:border-red-500' : 'border-gray-300 dark:border-slate-600'}`}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Simulator
// ---------------------------------------------------------------------------
const PAGE_SIZE = 16;
const SHOW_ALL_UP_TO = 32;
const STEP_MS = 450;

function Simulator() {
  const intl = useIntl();
  const fmt = (n) => intl.formatNumber(n);

  const [nInput, setNInput] = useState('16');
  const [n, setN] = useState(16);
  const [poisonInput, setPoisonInput] = useState('11');
  const [poisoned, setPoisoned] = useState(11);
  const [pageStart, setPageStart] = useState(0);
  // -1 = not tasted yet; 0..k = number of bits decoded so far (MSB first).
  const [step, setStep] = useState(-1);

  const k = minTesters(n);
  const bits = encode(poisoned, k);
  const testers = Array.from({ length: k }, (_, j) => k - 1 - j); // MSB first

  const nError = parseNum(nInput, { integer: true, min: SIM_MIN_BOTTLES, max: SIM_MAX_BOTTLES }) === null
    ? intl.formatMessage({ id: 'gtErrInteger' }, { min: SIM_MIN_BOTTLES, max: fmt(SIM_MAX_BOTTLES) })
    : null;
  const poisonError = parseNum(poisonInput, { integer: true, min: 0, max: n - 1 }) === null
    ? intl.formatMessage({ id: 'gtErrInteger' }, { min: 0, max: fmt(n - 1) })
    : null;

  const choosePoisoned = (b, total = n) => {
    setPoisoned(b);
    setPoisonInput(String(b));
    setPageStart(total <= SHOW_ALL_UP_TO ? 0 : Math.floor(b / PAGE_SIZE) * PAGE_SIZE);
    setStep(-1);
  };

  const onNChange = (raw) => {
    setNInput(raw);
    const v = parseNum(raw, { integer: true, min: SIM_MIN_BOTTLES, max: SIM_MAX_BOTTLES });
    if (v === null) return;
    setN(v);
    choosePoisoned(Math.min(poisoned, v - 1), v);
  };

  const onPoisonChange = (raw) => {
    setPoisonInput(raw);
    const v = parseNum(raw, { integer: true, min: 0, max: n - 1 });
    if (v === null) return;
    choosePoisoned(v);
  };

  const randomBottle = () => choosePoisoned(Math.floor(Math.random() * n));

  // Decode animation: reveal one bit every STEP_MS.
  useEffect(() => {
    if (step < 0 || step >= k) return undefined;
    const t = setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [step, k]);

  const run = () => setStep(prefersReducedMotion() ? k : 0);

  const showAll = n <= SHOW_ALL_UP_TO;
  const from = showAll ? 0 : pageStart;
  const to = showAll ? n : Math.min(n, pageStart + PAGE_SIZE);
  const rows = Array.from({ length: to - from }, (_, r) => from + r);

  const tasted = step >= 0;
  const done = step >= k;
  // Bits revealed so far, MSB first: testers[0..step-1].
  const revealed = new Set(testers.slice(0, Math.max(step, 0)));
  const partialSum = decode(bits.map((b, i) => (revealed.has(i) ? b : 0)));
  const sumTerms = testers.filter((i) => revealed.has(i) && bits[i] === 1);

  return (
    <section aria-labelledby="gt-sim" className={`${CARD} space-y-5`}>
      <div className="space-y-2">
        <h2 id="gt-sim" className={H2}><FormattedMessage id="gtSimTitle" /></h2>
        <p className={PROSE}><FormattedMessage id="gtSimIntro" /></p>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-start">
        <NumberField label={intl.formatMessage({ id: 'gtSimBottles' })} value={nInput} onChange={onNChange} error={nError} />
        <NumberField label={intl.formatMessage({ id: 'gtSimPoisoned' })} value={poisonInput} onChange={onPoisonChange} error={poisonError} />
        <button type="button" onClick={randomBottle} className={`${BTN_SECONDARY} sm:mt-5`}>
          🎲 <FormattedMessage id="gtSimRandom" />
        </button>
      </div>

      <p className="text-sm text-gray-700 dark:text-gray-300">
        <FormattedMessage id="gtSimTesters" values={{ ...rich, n: fmt(n), k }} />
      </p>

      {/* Matrix */}
      <div>
        {!showAll && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <button type="button" className={BTN_SECONDARY} disabled={pageStart === 0}
              onClick={() => setPageStart(Math.max(0, pageStart - PAGE_SIZE))}>
              ← <FormattedMessage id="gtSimPrev" />
            </button>
            <button type="button" className={BTN_SECONDARY} disabled={pageStart + PAGE_SIZE >= n}
              onClick={() => setPageStart(pageStart + PAGE_SIZE)}>
              <FormattedMessage id="gtSimNext" /> →
            </button>
            <button type="button" className={BTN_SECONDARY}
              onClick={() => setPageStart(Math.floor(poisoned / PAGE_SIZE) * PAGE_SIZE)}>
              ☠ <FormattedMessage id="gtSimJump" />
            </button>
            <span className="text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
              <FormattedMessage id="gtSimRowsShown" values={{ from: fmt(from), to: fmt(to - 1), n: fmt(n) }} />
            </span>
          </div>
        )}

        {/* `relative` keeps the cells' absolutely-positioned sr-only spans
            inside this scroll box; without it they widen the page on mobile. */}
        <div className="relative overflow-x-auto max-h-[28rem] overflow-y-auto rounded-xl border border-gray-200 dark:border-slate-700">
          <table className="w-full border-collapse text-center text-xs font-mono">
            <caption className="sr-only"><FormattedMessage id="gtSimMatrixLabel" /></caption>
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-900">
              <tr>
                <th scope="col" className="px-2 py-1.5 text-left font-sans font-medium text-gray-500 dark:text-gray-400">
                  <FormattedMessage id="gtSimBottle" />
                </th>
                {testers.map((i) => (
                  <th key={i} scope="col"
                    aria-label={`${intl.formatMessage({ id: 'gtSimTester' })} ${i} (2^${i})`}
                    className={`px-0.5 py-1.5 min-w-[1.6rem] font-medium ${tasted && bits[i] ? 'bg-amber-200 dark:bg-amber-700/50 text-amber-900 dark:text-amber-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    <span className="block">T{i}</span>
                    <span className="block text-[10px] opacity-70">2<sup>{i}</sup></span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const isPoisoned = b === poisoned;
                return (
                  <tr key={b} className={isPoisoned
                    ? 'bg-red-50 dark:bg-red-900/30 font-bold'
                    : 'odd:bg-white even:bg-gray-50/60 dark:odd:bg-slate-800/40 dark:even:bg-slate-800/10'}>
                    <th scope="row" className={`px-2 py-1 text-left whitespace-nowrap ${isPoisoned ? 'text-red-700 dark:text-red-300' : 'text-gray-600 dark:text-gray-300 font-normal'}`}>
                      {isPoisoned && <span aria-hidden="true">☠ </span>}#{b}
                      {isPoisoned && <span className="sr-only"> ({intl.formatMessage({ id: 'gtSimPoisoned' })})</span>}
                    </th>
                    {testers.map((i) => {
                      const d = drinks(b, i);
                      return (
                        <td key={i}
                          className={`px-0.5 py-1 ${d ? (isPoisoned ? 'text-red-600 dark:text-red-300' : 'text-blue-600 dark:text-blue-400') : 'text-gray-300 dark:text-slate-600'}`}>
                          <span aria-hidden="true">{d ? '●' : '·'}</span>
                          <span className="sr-only">{d ? '1' : '0'}</span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            {tasted && (
              <tfoot className="sticky bottom-0 bg-slate-100 dark:bg-slate-900 font-sans">
                <tr>
                  <th scope="row" className="px-2 py-1.5 text-left font-medium text-gray-600 dark:text-gray-300">
                    <FormattedMessage id="gtSimResultRow" />
                  </th>
                  {testers.map((i) => (
                    <td key={i} className={`px-0.5 py-1.5 ${bits[i] ? 'bg-amber-200 dark:bg-amber-700/50 text-amber-900 dark:text-amber-100 font-bold' : 'text-gray-500 dark:text-gray-400'}`}
                      title={intl.formatMessage({ id: bits[i] ? 'gtSimSick' : 'gtSimHealthy' })}>
                      <span aria-hidden="true">{bits[i] ? '🤢' : '✓'}</span>
                      <span className="sr-only">{intl.formatMessage({ id: bits[i] ? 'gtSimSick' : 'gtSimHealthy' })}</span>
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Run + decode */}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={run} className={BTN_PRIMARY}>
          <FormattedMessage id="gtSimRun" />
        </button>
        <button type="button" onClick={() => setStep(k)} disabled={!tasted || done} className={BTN_SECONDARY}>
          <FormattedMessage id="gtSimShowAll" />
        </button>
        <button type="button" onClick={() => setStep(-1)} disabled={!tasted} className={BTN_SECONDARY}>
          <FormattedMessage id="gtSimReset" />
        </button>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 p-4 space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-800 dark:text-gray-200">
          <FormattedMessage id="gtSimDecodeTitle" />
        </h3>
        {!tasted ? (
          <p className="text-sm text-gray-500 dark:text-gray-400"><FormattedMessage id="gtSimIdle" /></p>
        ) : (
          <>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1"><FormattedMessage id="gtSimBits" /></p>
              <div className="flex flex-wrap gap-1" aria-hidden="true">
                {testers.map((i) => {
                  const shown = revealed.has(i);
                  return (
                    <div key={i} className="flex flex-col items-center">
                      <span className={`w-7 h-8 flex items-center justify-center rounded-md font-mono text-base font-bold transition-colors duration-300 ${
                        !shown ? 'bg-gray-200 dark:bg-slate-700 text-gray-400'
                          : bits[i] ? 'bg-amber-300 dark:bg-amber-600 text-amber-950 dark:text-white'
                            : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-slate-600'}`}>
                        {shown ? bits[i] : '?'}
                      </span>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">2<sup>{i}</sup></span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="font-mono text-sm text-gray-800 dark:text-gray-200 break-words" aria-hidden="true">
              <span className="font-sans text-xs text-gray-500 dark:text-gray-400 mr-2"><FormattedMessage id="gtSimSum" />:</span>
              {sumTerms.length === 0 ? '0' : sumTerms.map((i, idx) => (
                <span key={i}>{idx > 0 && ' + '}2<sup>{i}</sup></span>
              ))}
              {' = '}<strong>{fmt(partialSum)}</strong>
              {' '}<span className="text-gray-500">({bits.slice().reverse().map((b, j) => (revealed.has(k - 1 - j) ? b : '_')).join('')}<sub>2</sub>)</span>
            </p>
          </>
        )}
        <p aria-live="polite" className="text-sm font-semibold text-red-700 dark:text-red-300 min-h-[1.25rem]">
          {done && (poisoned === 0
            ? <FormattedMessage id="gtSimNobody" />
            : <FormattedMessage id="gtSimFound" values={{ bottle: fmt(decode(bits)) }} />)}
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Calculators
// ---------------------------------------------------------------------------
function TestersCalculator() {
  const intl = useIntl();
  const fmt = (n) => intl.formatNumber(n);
  const [nInput, setNInput] = useState('1000');
  const [tInput, setTInput] = useState('1');

  const n = parseNum(nInput, { integer: true, min: 1, max: CALC_MAX_BOTTLES });
  const t = parseNum(tInput, { integer: true, min: 1, max: CALC_MAX_ROUNDS });
  const nError = n === null ? intl.formatMessage({ id: 'gtErrInteger' }, { min: 1, max: fmt(CALC_MAX_BOTTLES) }) : null;
  const tError = t === null ? intl.formatMessage({ id: 'gtErrInteger' }, { min: 1, max: CALC_MAX_ROUNDS }) : null;

  const k = n !== null && t !== null ? minTesters(n, t) : null;
  const base = t !== null ? t + 1 : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NumberField label={intl.formatMessage({ id: 'gtCalcN' })} value={nInput} onChange={setNInput} error={nError} />
        <NumberField label={intl.formatMessage({ id: 'gtCalcRounds' })} value={tInput} onChange={setTInput} error={tError} />
      </div>
      {k !== null && (
        <div className="space-y-2" aria-live="polite">
          <p className="text-xs uppercase tracking-wider font-medium text-gray-500 dark:text-gray-400">
            <FormattedMessage id="gtCalcResultK" />
          </p>
          <p className="text-4xl font-bold text-gray-800 dark:text-gray-100">{k}</p>
          {n === 1 ? (
            <p className={PROSE}><FormattedMessage id="gtCalcOneBottle" /></p>
          ) : (
            <>
              <p className={FORMULA}>
                <FormattedMessage id="gtCalcFormulaK" values={{ ...rich, base, n: fmt(n), k }} />
              </p>
              <p className={PROSE}>
                <FormattedMessage id="gtCalcCapacity" values={{ ...rich, k, base, cap: fmt(capacity(k, t)) }} />
              </p>
            </>
          )}
          {t > 1 && <p className="text-xs text-gray-500 dark:text-gray-400"><FormattedMessage id="gtCalcRoundsNote" values={rich} /></p>}
        </div>
      )}
    </div>
  );
}

// SVG line chart: expected tests/person vs. group size.
function PoolChart({ p, g, best }) {
  const intl = useIntl();
  const points = useMemo(() => dorfmanCurve(p), [p]);
  const W = 600, H = 270, L = 56, R = 12, T = 12, B = 54;
  // The SVG scales with its container, so on phones the text gets bigger
  // viewBox sizes; labels the legend repeats are hidden there.
  const TXT = 'fill-gray-500 dark:fill-gray-400 text-[20px] sm:text-[12px]';
  const yMax = Math.max(1.1, Math.ceil(Math.max(...points.map((q) => q.tests)) * 10) / 10);
  const x = (gv) => L + ((gv - POOL_MIN_GROUP) / (POOL_MAX_GROUP - POOL_MIN_GROUP)) * (W - L - R);
  const y = (v) => T + (1 - v / yMax) * (H - T - B);
  const path = points.map((q, i) => `${i ? 'L' : 'M'}${x(q.g).toFixed(1)},${y(q.tests).toFixed(1)}`).join(' ');
  const yTicks = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5].filter((v) => v <= yMax);
  const xTicks = [2, 20, 40, 60, 80, 100];
  const chosen = g >= POOL_MIN_GROUP && g <= POOL_MAX_GROUP ? dorfmanTestsPerPerson(p, g) : null;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img"
        aria-label={intl.formatMessage({ id: 'gtPoolChartLabel' }, { p: intl.formatNumber(p * 100, { maximumFractionDigits: 2 }) })}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-gray-200 dark:stroke-slate-700" strokeWidth="1" />
            <text x={L - 8} y={y(v) + 6} textAnchor="end" className={TXT}>
              {intl.formatNumber(v)}
            </text>
          </g>
        ))}
        {xTicks.map((v) => (
          <text key={v} x={x(v)} y={H - B + 24} textAnchor="middle" className={TXT}>{v}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className={TXT}>
          {intl.formatMessage({ id: 'gtPoolChartX' })}
        </text>
        <text x={14} y={(T + H - B) / 2} textAnchor="middle" transform={`rotate(-90 14 ${(T + H - B) / 2})`} className={`${TXT} hidden sm:inline`}>
          {intl.formatMessage({ id: 'gtPoolChartY' })}
        </text>

        {/* Individual testing baseline */}
        <line x1={L} x2={W - R} y1={y(1)} y2={y(1)} className="stroke-red-400 dark:stroke-red-400" strokeWidth="1.5" strokeDasharray="6 4" />
        <text x={W - R - 4} y={y(1) - 6} textAnchor="end" className="fill-red-500 dark:fill-red-400 text-[12px] hidden sm:inline">
          {intl.formatMessage({ id: 'gtPoolChartIndividual' })}
        </text>

        <path d={path} fill="none" className="stroke-blue-500 dark:stroke-indigo-400" strokeWidth="2.5" strokeLinejoin="round" />

        {best.poolingHelps && (
          <g>
            <circle cx={x(best.g)} cy={y(best.tests)} r="6" className="fill-emerald-500 stroke-white dark:stroke-slate-900" strokeWidth="2" />
            <text x={x(best.g)} y={y(best.tests) + 26} textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 font-semibold text-[20px] sm:text-[12px]">
              g* = {best.g}
            </text>
          </g>
        )}
        {chosen !== null && (
          <circle cx={x(g)} cy={y(chosen)} r="5" className="fill-none stroke-amber-500" strokeWidth="2.5" />
        )}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
        <span><span aria-hidden="true" className="text-emerald-500">●</span> g* = {best.poolingHelps ? best.g : '—'}</span>
        <span><span aria-hidden="true" className="text-amber-500">○</span> g = {g}</span>
        <span><span aria-hidden="true" className="text-red-500">- -</span> {intl.formatMessage({ id: 'gtPoolChartIndividual' })}</span>
      </figcaption>
    </figure>
  );
}

function PoolCalculator() {
  const intl = useIntl();
  const [pInput, setPInput] = useState('1');
  const [gInput, setGInput] = useState('10');

  const pPct = parseNum(pInput, { integer: false, min: 0, max: 100 });
  const g = parseNum(gInput, { integer: true, min: POOL_MIN_GROUP, max: POOL_MAX_GROUP });
  const pError = pPct === null ? intl.formatMessage({ id: 'gtErrNumber' }, { min: 0, max: 100 }) : null;
  const gError = g === null ? intl.formatMessage({ id: 'gtErrInteger' }, { min: POOL_MIN_GROUP, max: POOL_MAX_GROUP }) : null;

  const p = pPct === null ? null : pPct / 100;
  const best = useMemo(() => (p === null ? null : optimalGroup(p)), [p]);
  const tests = p !== null && g !== null ? dorfmanTestsPerPerson(p, g) : null;

  const num = (v) => intl.formatNumber(v, { maximumFractionDigits: 3 });
  const pct = (v) => intl.formatNumber(v, { style: 'percent', maximumFractionDigits: 1 });

  return (
    <div className="space-y-4">
      <p className={FORMULA}><FormattedMessage id="gtPoolFormula" values={rich} /></p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NumberField label={intl.formatMessage({ id: 'gtPoolP' })} value={pInput} onChange={setPInput} error={pError} inputMode="decimal" />
        <NumberField label={intl.formatMessage({ id: 'gtPoolG' })} value={gInput} onChange={setGInput} error={gError} />
      </div>

      {tests !== null && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-live="polite">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3">
            <p className="text-xs text-gray-500 dark:text-gray-400"><FormattedMessage id="gtPoolPerPerson" /></p>
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{num(tests)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3">
            <p className="text-xs text-gray-500 dark:text-gray-400"><FormattedMessage id="gtPoolSaving" /></p>
            <p className={`text-2xl font-bold ${tests < 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {tests < 1 ? pct(1 - tests) : `−${pct(tests - 1)}`}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              <FormattedMessage id="gtPoolOptimal" values={{ min: POOL_MIN_GROUP, max: POOL_MAX_GROUP }} />
            </p>
            <p className="text-base font-bold text-gray-800 dark:text-gray-100">
              {best.poolingHelps
                ? <FormattedMessage id="gtPoolOptimalValue" values={{ g: best.g, tests: num(best.tests) }} />
                : '—'}
            </p>
          </div>
        </div>
      )}

      {best && !best.poolingHelps && (
        <p role="status" className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200">
          ⚠ <FormattedMessage id="gtPoolIndividualBetter" />
        </p>
      )}
      {best && best.poolingHelps && tests !== null && tests >= 1 && (
        <p role="status" className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200">
          ⚠ <FormattedMessage id="gtPoolWorse" />
        </p>
      )}
      {p === 0 && (
        <p className="text-xs text-gray-500 dark:text-gray-400"><FormattedMessage id="gtPoolZero" /></p>
      )}

      {p !== null && <PoolChart p={p} g={g ?? 0} best={best} />}
    </div>
  );
}

const TABS = [
  { id: 'testers', labelKey: 'gtCalcTabTesters', Panel: TestersCalculator },
  { id: 'pool', labelKey: 'gtCalcTabPool', Panel: PoolCalculator },
];

function Calculators() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef([]);

  // Arrow-key navigation between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (active + dir + TABS.length) % TABS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  const { Panel } = TABS[active];
  return (
    <section aria-labelledby="gt-calc" className={`${CARD} space-y-4`}>
      <h2 id="gt-calc" className={H2}><FormattedMessage id="gtCalcTitle" /></h2>
      <div role="tablist" aria-labelledby="gt-calc" className="flex flex-wrap gap-2" onKeyDown={onKeyDown}>
        {TABS.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => { tabRefs.current[i] = el; }}
            id={`gt-tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls={`gt-panel-${tab.id}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800 ${
              active === i
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
                : 'bg-gray-50 dark:bg-slate-700/50 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700'}`}
          >
            <FormattedMessage id={tab.labelKey} />
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`gt-panel-${TABS[active].id}`} aria-labelledby={`gt-tab-${TABS[active].id}`} tabIndex={0}
        className="focus:outline-none">
        <Panel />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Explanation blocks
// ---------------------------------------------------------------------------
function InfoBox({ titleKey, textKey, tone, children }) {
  const tones = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 [&_h3]:text-blue-700 dark:[&_h3]:text-blue-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 [&_h3]:text-purple-700 dark:[&_h3]:text-purple-400',
    amber: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 [&_h3]:text-amber-700 dark:[&_h3]:text-amber-400',
    emerald: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 [&_h3]:text-emerald-700 dark:[&_h3]:text-emerald-400',
  };
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <h3 className="font-semibold mb-1"><FormattedMessage id={titleKey} /></h3>
      <p className={PROSE}><FormattedMessage id={textKey} values={rich} /></p>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function GroupTesting() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 p-4 sm:p-6 lg:p-8">
      <article className="max-w-4xl mx-auto space-y-6">

        <header className="text-center space-y-2 pt-4 pb-2">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
            <FormattedMessage id="gtTitle" />
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base max-w-2xl mx-auto">
            <FormattedMessage id="gtSubtitle" />
          </p>
        </header>

        {/* Puzzle */}
        <section aria-labelledby="gt-puzzle" className={`${CARD} space-y-3`}>
          <h2 id="gt-puzzle" className={H2}>🍷 <FormattedMessage id="gtPuzzleTitle" /></h2>
          <p className={PROSE}><FormattedMessage id="gtPuzzleText" /></p>
          <p className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm sm:text-base text-emerald-900 dark:text-emerald-200">
            <FormattedMessage id="gtPuzzleAnswer" values={rich} />
          </p>
        </section>

        {/* Solution */}
        <section aria-labelledby="gt-solution" className={`${CARD} space-y-3`}>
          <h2 id="gt-solution" className={H2}><FormattedMessage id="gtSolutionTitle" /></h2>
          <ol className={`${PROSE} list-decimal pl-5 space-y-2`}>
            {['gtStep1', 'gtStep2', 'gtStep3', 'gtStep4'].map((key) => (
              <li key={key}><FormattedMessage id={key} values={rich} /></li>
            ))}
          </ol>
          <p className={FORMULA}><FormattedMessage id="gtSolutionFormula" values={rich} /></p>

          <h3 className="pt-2 text-lg font-semibold text-gray-900 dark:text-gray-100"><FormattedMessage id="gtOptimalTitle" /></h3>
          <p className={PROSE}><FormattedMessage id="gtOptimalText" values={rich} /></p>
          <p className={FORMULA}><FormattedMessage id="gtOptimalFormula" values={rich} /></p>
          <p className={PROSE}><FormattedMessage id="gtOptimalText2" values={rich} /></p>
        </section>

        <Simulator />

        {/* Concepts */}
        <section aria-labelledby="gt-concepts" className={`${CARD} space-y-4`}>
          <h2 id="gt-concepts" className={H2}><FormattedMessage id="gtConceptsTitle" /></h2>
          <InfoBox tone="blue" titleKey="gtConceptGroupTitle" textKey="gtConceptGroupText" />
          <InfoBox tone="purple" titleKey="gtConceptAdaptiveTitle" textKey="gtConceptAdaptiveText" />
          <InfoBox tone="amber" titleKey="gtConceptDorfmanTitle" textKey="gtConceptDorfmanText" />
        </section>

        {/* Extensions */}
        <section aria-labelledby="gt-ext" className={`${CARD} space-y-4`}>
          <h2 id="gt-ext" className={H2}><FormattedMessage id="gtExtTitle" /></h2>
          <InfoBox tone="blue" titleKey="gtExtRoundsTitle" textKey="gtExtRoundsText" />
          <InfoBox tone="purple" titleKey="gtExtMultiTitle" textKey="gtExtMultiText" />
          <InfoBox tone="emerald" titleKey="gtExtPoolTitle" textKey="gtExtPoolText">
            <p className={FORMULA}><FormattedMessage id="gtPoolFormula" values={rich} /></p>
            <p className={PROSE}><FormattedMessage id="gtExtPoolText2" /></p>
          </InfoBox>
        </section>

        <Calculators />
      </article>
    </div>
  );
}
