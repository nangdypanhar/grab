import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Icon, Input } from '@/shared/ui/index.js';
import { nextStepPath, statusOf } from '@/features/proposals/index.js';

export function Search({ role, proposals }) {
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const input = useRef(null);
  const navigate = useNavigate();
  const wanted = term.trim().toLowerCase();
  const found = wanted
    ? proposals.filter((p) =>
        `${p.name} ${role === 'reviewer' ? p.org : ''}`
          .toLowerCase()
          .includes(wanted),
      )
    : [];
  const label =
    role === 'reviewer' ? 'Search proposals' : 'Search your proposals';
  const done = () => {
    setOpen(false);
    setTerm('');
  };

  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current.focus();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  const submit = (event) => {
    event.preventDefault();
    if (found[0]) {
      navigate(nextStepPath(found[0], role));
      done();
      input.current.blur();
    }
  };
  const leave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };
  const escape = (event) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    input.current.focus();
    setOpen(false);
  };
  return (
    <form
      className="search"
      role="search"
      onSubmit={submit}
      onBlur={leave}
      onKeyDown={escape}
    >
      <label className="sr" htmlFor="q">
        {label}
      </label>
      <Icon name="search" />
      <Input
        ref={input}
        id="q"
        type="search"
        placeholder={label}
        autoComplete="off"
        value={term}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setTerm(event.target.value);
          setOpen(true);
        }}
      />
      <kbd aria-hidden="true">Ctrl K</kbd>
      {/* Safari does not focus a link on a press: keep the field focused, or the list closes before the click */}
      {open && wanted && (
        <div
          className="results"
          onMouseDown={(event) => event.preventDefault()}
        >
          {found.slice(0, 6).map((p) => (
            <Link key={p.id} to={nextStepPath(p, role)} onClick={done}>
              <b>{p.name}</b>
              <small>{statusOf(p, role)[0]}</small>
            </Link>
          ))}
          {!found.length && <p>No proposals match. Try the event name</p>}
        </div>
      )}
      <p className="sr" role="status">
        {!wanted
          ? ''
          : found.length
            ? `Proposals found: ${found.length}`
            : 'No proposals match'}
      </p>
    </form>
  );
}
