import { Link } from 'react-router';
import { initials } from '../lib/format.js';
import { messageOf } from '../api/errors.js';
import { Icon } from './Icon.jsx';
import { Button } from './Button.jsx';

export const Tag = ({ kind, icon, children }) => (
  <span className={`tag${kind ? ` tag-${kind}` : ''}`}>
    {icon && <Icon name={icon} />}
    {children}
  </span>
);

export const Avatar = ({ name, light, size }) => (
  <span
    className={`avatar${light ? ' light' : ''}${size ? ` ${size}` : ''}`}
    aria-hidden="true"
  >
    {name ? initials(name) : '?'}
  </span>
);

export const Notice = ({ icon, title, children }) => (
  <div className="notice">
    <Icon name={icon} />
    <span>
      {title && <b>{title}</b>}
      {children}
    </span>
  </div>
);

/* Text that people typed keeps its line breaks. React escapes it */
export const Lines = ({ text }) =>
  String(text ?? '')
    .split('\n')
    .map((line, i) => (
      <span key={i}>
        {i > 0 && <br />}
        {line}
      </span>
    ));

export function IconList({ items, empty }) {
  if (!items.length) return <p className="muted none">{empty}</p>;
  return (
    <ul className="duties">
      {items.map(([icon, text]) => (
        <li key={text}>
          <span className="round">
            <Icon name={icon} />
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
}

export function EmptyCard({ title, level: Title = 'h2', children, action }) {
  return (
    <section className="card empty">
      <Title className={Title === 'h2' ? 'big-name' : undefined}>{title}</Title>
      <p>{children}</p>
      {action}
    </section>
  );
}

/* stay: the page does not scroll to its top, for filters further down */
export function FilterLinks({ label, items, stay }) {
  return (
    <nav className="filters" aria-label={label}>
      {items.map(({ to, name, count, current }) => (
        <Link
          key={name}
          to={to}
          preventScrollReset={stay}
          aria-current={current ? 'true' : undefined}
        >
          {name}
          <b>{count}</b>
        </Link>
      ))}
    </nav>
  );
}

export const ErrorText = ({ id, children }) => (
  <p className="error" id={id}>
    <Icon name="circle-alert" />
    {children}
  </p>
);

/* Loading and errors of a read. A failure says so and can be tried again */
export function ReadState({ query }) {
  if (query.isError) {
    return (
      <EmptyCard
        title="This could not be loaded"
        level="h1"
        action={
          <Button kind="main" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      >
        {messageOf(query.error)}
      </EmptyCard>
    );
  }
  return (
    <p className="muted loading" role="status">
      Loading
    </p>
  );
}

/* A failed action keeps the form as it is and explains what happened */
export const ActionError = ({ error }) =>
  error ? (
    <p className="error" role="alert">
      <Icon name="circle-alert" />
      {messageOf(error)}
    </p>
  ) : null;

/* Only in the demo, never in the product */
export const DemoNote = ({ children }) => (
  <p className="proto">
    <b>Demo</b> {children}
  </p>
);
