import { Icon } from './Icon.jsx';

export const Tear = () => <div className="tear" aria-hidden="true" />;

/* The next step of a proposal: facts on the left, the answer on the green stub */
export function WideTicket({ label = 'Next step', stub, children }) {
  return (
    <section className="card ticket ticket-wide" aria-label={label}>
      <div className="facts-side">{children}</div>
      <Tear />
      <div className="stub dark">{stub}</div>
    </section>
  );
}

export function StubNote({ icon, title, children, note }) {
  return (
    <div>
      <span className="corner">
        <Icon name={icon} />
      </span>
      <h2 className="big-name" tabIndex={-1} data-result>
        {title}
      </h2>
      {note && <p className="muted">{note}</p>}
      {children}
    </div>
  );
}
