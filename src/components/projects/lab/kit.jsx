/* eslint-disable react-refresh/only-export-components */
// Shared frame of the lab pages: classes, page parts and the drawing loop.
// Every page sets its own colours in the --bg, --alt, --panel, --ink, --soft,
// --line, --hot and --on-hot variables.

import { useEffect, useRef } from 'react';
import { FormattedMessage } from 'react-intl';
import { Link, useParams } from 'react-router-dom';
import { projectPath } from '../../../config/paths';

export const WRAP = 'mx-auto max-w-[1240px] px-[clamp(16px,4vw,40px)]';
export const PAD = 'py-[clamp(48px,8vw,96px)]';
export const H2 = 'text-[clamp(26px,3.6vw,40px)] font-semibold leading-[1.05] tracking-tight text-balance';
export const SOFT = 'mt-4 max-w-[62ch] text-(--soft)';
export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-(--ink)';
export const PRESS = `cursor-pointer border border-(--line) font-medium text-(--ink) transition-colors hover:border-(--hot) ${FOCUS} aria-pressed:border-(--hot) aria-pressed:bg-(--hot) aria-pressed:text-(--on-hot) disabled:cursor-default disabled:opacity-50`;
export const BTN = `${PRESS} min-h-11 rounded-full px-[18px]`;
export const MAIN = `min-h-11 cursor-pointer rounded-full border border-(--ink) bg-(--ink) px-[22px] font-semibold text-(--bg) transition-opacity hover:opacity-85 ${FOCUS} disabled:cursor-default disabled:opacity-50`;
const LINK = `text-(--ink) underline underline-offset-[3px] ${FOCUS}`;

export const media = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
export const calm = () => media('(prefers-reduced-motion: reduce)');

/** Rich-text tags for react-intl. Links to the owner's own products are followed,
 *  cited papers and articles are nofollow (owner's decision). */
export const bold = (chunks) => <strong className="font-semibold text-(--ink)">{chunks}</strong>;
export const outside = (href) => function OutsideLink(chunks) {
  return <a href={href} target="_blank" rel="noopener" className={LINK}>{chunks}</a>;
};
export const cited = (href) => function CitedLink(chunks) {
  return <a href={href} target="_blank" rel="nofollow noopener noreferrer" className={LINK}>{chunks}</a>;
};
export const inside = (to) => function InsideLink(chunks) {
  return <Link to={to} className={LINK}>{chunks}</Link>;
};

export function Page({ theme, children }) {
  return <article className={`${theme} bg-(--bg) text-base leading-[1.6] text-(--ink)`}>{children}</article>;
}

export function Head({ title, lead }) {
  const { lang } = useParams();
  return (
    <div className={`${WRAP} grid grid-cols-1 items-end gap-x-14 gap-y-3 py-[clamp(16px,2.4vw,32px)] md:grid-cols-2`}>
      <div className="min-w-0">
        <Link to={projectPath(lang)} className={`inline-block py-2 text-(--soft) underline underline-offset-[3px] hover:text-(--ink) ${FOCUS}`}>
          <FormattedMessage id="navProjects" />
        </Link>
        <h1 className="text-[clamp(30px,4.2vw,50px)] font-semibold leading-[1.03] tracking-tight text-balance"><FormattedMessage id={title} /></h1>
      </div>
      <p className="max-w-[54ch] text-(--soft)"><FormattedMessage id={lead} /></p>
    </div>
  );
}

/** A heading with paragraphs under it. */
export function Words({ title, texts, values, children }) {
  return (
    <div className="min-w-0">
      <h2 className={H2}><FormattedMessage id={title} /></h2>
      {texts.map((id) => <p key={id} className={SOFT}><FormattedMessage id={id} values={{ b: bold, ...values }} /></p>)}
      {children}
    </div>
  );
}

export function Guide({ title, items }) {
  return (
    <div className="min-w-0">
      <h2 className={H2}><FormattedMessage id={title} /></h2>
      <ul className="mt-4 max-w-[62ch] space-y-2.5 text-(--soft)">
        {items.map((id) => <li key={id}><FormattedMessage id={id} values={{ b: bold }} /></li>)}
      </ul>
    </div>
  );
}

export function Section({ alt, wide, children }) {
  return (
    <section className={`${alt ? 'bg-(--alt)' : ''} ${PAD}`}>
      <div className={`${WRAP} ${wide ? '' : 'grid grid-cols-1 gap-x-14 gap-y-10 md:grid-cols-2'}`}>{children}</div>
    </section>
  );
}

export function Slider({ id, label, out, onChange, ...range }) {
  return (
    <label htmlFor={id} className="block min-w-0 font-medium">
      <span className="flex justify-between gap-2"><span><FormattedMessage id={label} /></span><output htmlFor={id} className="shrink-0 whitespace-nowrap text-(--soft) tabular-nums">{out}</output></span>
      <input id={id} type="range" {...range} onChange={(e) => onChange(Number(e.target.value))} className="m-0 h-11 w-full cursor-pointer accent-(--hot)" />
    </label>
  );
}

export function Toggle({ on, onClick, label, values }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={BTN}><FormattedMessage id={label} values={values} /></button>;
}

/** One figure with its name, for the rows of live numbers. */
export function Figure({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-(--soft)"><FormattedMessage id={label} /></dt>
      <dd className="text-[clamp(20px,2.4vw,28px)] font-semibold leading-tight tabular-nums">{children}</dd>
    </div>
  );
}

/** Colour sample + text under a chart. */
export function Key({ colour, dashed, children }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-(--soft)">
      <svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke={colour} strokeWidth="3" strokeDasharray={dashed ? '5 4' : undefined} /></svg>
      {children}
    </span>
  );
}

/**
 * Calls onFrame(dt in ms, seen) every frame while any of the canvases is on
 * screen; seen(ref) tells which one is. Stops completely when none is.
 */
export function useLoop(refs, onFrame) {
  const latest = useRef(onFrame);
  useEffect(() => { latest.current = onFrame; });
  const list = useRef(refs);
  useEffect(() => {
    const nodes = list.current.map((r) => r.current).filter(Boolean);
    const visible = new Set();
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      latest.current(dt, (ref) => visible.has(ref.current));
      frame = visible.size ? requestAnimationFrame(tick) : 0;
    };
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) visible[e.isIntersecting ? 'add' : 'delete'](e.target);
      if (visible.size && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    nodes.forEach((n) => watch.observe(n));
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, []);
}
