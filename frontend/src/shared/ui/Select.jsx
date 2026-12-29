import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';

const GAP = 6;

/* Under the button, or above it when there is more room */
function place(list, button) {
  const at = button.getBoundingClientRect();
  const below = innerHeight - at.bottom - GAP * 2;
  const above = at.top - GAP * 2;
  const up = list.scrollHeight > below && above > below;
  list.style.maxHeight = `${Math.min(320, up ? above : below)}px`;
  list.style.minWidth = `${at.width}px`;
  /* On the right half of the window the right edges line up */
  const width = Math.max(list.offsetWidth, at.width);
  const left =
    at.left + at.width / 2 > innerWidth / 2 ? at.right - width : at.left;
  list.style.left = `${Math.max(GAP, Math.min(left, innerWidth - width - GAP))}px`;
  list.style.top = up ? 'auto' : `${at.bottom + GAP}px`;
  list.style.bottom = up ? `${innerHeight - at.top + GAP}px` : 'auto';
}

/* The one dropdown of the app. options: [value, name]. The focus stays on the button, as in a native select:
   arrows, Home, End and typed letters move, Enter or Space choose, Escape closes */
export function Select({ id, label, options, value, onChange }) {
  const button = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const listId = useId();
  const [open, setOpen] = useState(false);
  const chosen = Math.max(
    0,
    options.findIndex(([key]) => key === value),
  );
  const [active, setActive] = useState(chosen);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const follow = () => place(list.current, button.current);
    list.current.showPopover();
    follow();
    addEventListener('scroll', follow, true);
    addEventListener('resize', follow);
    return () => {
      removeEventListener('scroll', follow, true);
      removeEventListener('resize', follow);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open)
      list.current.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = (at = chosen) => {
    setActive(at);
    setOpen(true);
  };
  const choose = (at) => {
    setOpen(false);
    if (options[at][0] !== value) onChange(options[at][0]);
  };
  const type = (letter) => {
    const { text, at } = typed.current;
    const now = Date.now();
    const next = (now - at < 600 ? text : '') + letter.toLowerCase();
    typed.current = { text: next, at: now };
    const found = options.findIndex(([, name]) =>
      name.toLowerCase().startsWith(next),
    );
    show(found < 0 ? (open ? active : chosen) : found);
  };
  const onKeyDown = (event) => {
    const { key } = event;
    if (event.ctrlKey || event.metaKey) return;
    const last = options.length - 1;
    const moves = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (key in moves) {
      if (event.altKey || (!open && key.startsWith('Arrow'))) show();
      else show(moves[key]);
    } else if (key === 'Enter' || key === ' ') {
      if (open) choose(active);
      else show();
    } else if (key === 'Escape' && open) setOpen(false);
    else if (key.length === 1) type(key);
    else return;
    /* Also keeps a dialog around it open on Escape */
    event.preventDefault();
  };

  return (
    <>
      <button
        ref={button}
        className="select"
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => {
          button.current.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span>{options[chosen][1]}</span>
        <Icon name="chevron-down" />
      </button>
      {open && (
        <ul
          ref={list}
          className="select-list"
          id={listId}
          role="listbox"
          aria-label={`${label}, options`}
          popover="manual"
          /* A press here must not take the focus from the button */
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map(([key, name], i) => (
            <li
              key={key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === chosen}
              className={i === active ? 'is-active' : undefined}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {name}
              {i === chosen && <Icon name="check" />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
