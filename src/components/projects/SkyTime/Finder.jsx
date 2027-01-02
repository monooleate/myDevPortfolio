import { useEffect, useId, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { FOCUS } from '../lab/kit';
import { search } from './search';

/**
 * A search box with its list (the ARIA combobox pattern): arrows step, Enter chooses, Escape closes.
 * @param items [{ key, name, detail, names }] what can be found
 * @param browse the items shown before anything is typed
 * @param onChoose gets the item
 * @param onLeave when given, the box is a passing one: it takes the focus at once, and this is called when it is done with
 *   (true: by the Escape key or the close button)
 */
export default function Finder({ items, browse, onChoose, onLeave, label, disabled }) {
  const intl = useIntl();
  const id = useId();
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const asked = query.trim() !== '';
  const found = asked ? search(items, query) : browse;
  const passing = Boolean(onLeave);

  useEffect(() => {
    if (passing) inputRef.current.focus({ preventScroll: true });
  }, [passing]);
  useEffect(() => {
    const [list, row] = [listRef.current, listRef.current?.children[at]];
    if (!row) return; // only the list scrolls, not the page
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }, [at, query]);

  const type = (text) => {
    setQuery(text);
    setAt(text.trim() ? 0 : -1); // Enter takes the best answer
    setOpen(true);
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const choose = (item) => {
    setQuery('');
    setAt(-1);
    setOpen(false);
    onChoose(item);
  };
  const keys = (e) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setOpen(true);
      if (!found.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setAt(at < 0 ? (step > 0 ? 0 : found.length - 1) : (at + step + found.length) % found.length);
    } else if (e.key === 'Enter' && open && found[at]) {
      e.preventDefault();
      choose(found[at]);
    } else if (e.key === 'Escape' && (open || query || passing)) {
      e.preventDefault();
      e.stopPropagation(); // the full screen stays
      setQuery('');
      setAt(-1);
      setOpen(false);
      onLeave?.(true);
    }
  };
  const blur = (e) => {
    if (boxRef.current.contains(e.relatedTarget)) return;
    setOpen(false);
    onLeave?.(false);
  };

  return (
    <div ref={boxRef} onBlur={blur} className="relative w-full text-(--ink)">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 size-4 fill-none stroke-(--soft) stroke-2"><circle cx="7" cy="7" r="5" /><path d="m11 11 4 4" strokeLinecap="round" /></svg>
      <input ref={inputRef} type="text" role="combobox" aria-label={label} aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && found[at] ? `${id}-${at}` : undefined}
        autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" disabled={disabled} placeholder={intl.formatMessage({ id: 'stFindHint' })} value={query}
        onChange={(e) => type(e.target.value)} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={keys}
        className={`block h-11 w-full rounded-xl border border-(--line) bg-(--panel) pl-10 text-base text-(--ink) placeholder:text-(--soft) disabled:opacity-50 ${passing ? 'pr-12' : 'pr-3'} ${FOCUS}`} />
      {passing && (
        <button type="button" aria-label={intl.formatMessage({ id: 'stClose' })} onClick={() => onLeave(true)} className={`absolute right-0 top-0 grid size-11 cursor-pointer place-items-center rounded-xl text-(--soft) hover:text-(--ink) ${FOCUS}`}>
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 stroke-current stroke-2"><path d="m3 3 10 10M13 3 3 13" strokeLinecap="round" /></svg>
        </button>
      )}
      <div hidden={!open} className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-(--line) bg-(--panel) shadow-xl">
        <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()} className="relative max-h-[min(20rem,45svh)] overflow-y-auto overscroll-contain">
          {found.map((item, i) => (
            <li key={item.key} id={`${id}-${i}`} role="option" aria-selected={i === at} onClick={() => choose(item)} onPointerMove={() => { if (i !== at) setAt(i); }}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-3.5 py-1.5 leading-tight aria-selected:bg-(--hot) aria-selected:text-(--on-hot)">
              <span className="font-medium">{item.name}</span>
              <span className="text-right text-sm opacity-80">{asked && item.aliases?.includes(item.by) ? item.by : item.detail}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={found.length ? 'sr-only' : 'px-3.5 py-3 text-(--soft)'}>{open && asked && (found.length ? <FormattedMessage id="stFindCount" values={{ count: found.length }} /> : <FormattedMessage id="stFindNothing" />)}</p>
      </div>
    </div>
  );
}
