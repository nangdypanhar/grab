/* Steps in one line. state: done, mine (your turn), wait (someone else), no (declined), skip or empty (later) */
const SPOKEN = { done: ', done', skip: ', skipped', '': ', not yet' };

export function Stages({ items }) {
  const current = items.findIndex(
    (item) => item.state === 'mine' || item.state === 'wait',
  );
  return (
    <ol className="stages">
      {items.map(({ state = '', label, note }, i) => (
        <li
          key={i}
          className={state}
          aria-current={i === current ? 'step' : undefined}
        >
          {label}
          <span className="sr">{SPOKEN[state] ?? ''}</span>
          {note && <span className="muted">{note}</span>}
        </li>
      ))}
    </ol>
  );
}

export function Steps({ items }) {
  return (
    <ol className="steps">
      {items.map(({ state = '', title, note }, i) => (
        <li key={i} className={state}>
          <b>{title}</b>
          {note && <span className="muted">{note}</span>}
        </li>
      ))}
    </ol>
  );
}

export const Track = ({ value, max }) => (
  <span className="track" aria-hidden="true">
    <span style={{ '--v': value, '--max': Math.max(max, 1) }} />
  </span>
);
