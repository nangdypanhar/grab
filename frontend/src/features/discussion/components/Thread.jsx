import { Link } from 'react-router';
import { Avatar, Icon, Lines } from '@/shared/ui/index.js';
import { day, usd } from '@/shared/lib/index.js';
import '../discussion.css';

function Moment({ icon, at, file, children }) {
  return (
    <li className="moment">
      <Icon name={icon} />
      <span>{children}</span>
      <span className="muted">{day(at)}</span>
      {file}
    </li>
  );
}

function Bubble({ event, role, file, children }) {
  const byGrab = event.by === 'reviewer';
  return (
    <li className={event.by === role ? 'own' : undefined}>
      <Avatar name={event.actor.name} light={!byGrab} />
      <div className="bubble">
        <p className="who">
          <b>{event.actor.name}</b>
          <span className="muted">
            {byGrab && 'Grab, '}
            {day(event.at)}
          </span>
        </p>
        {children}
        {file}
      </div>
    </li>
  );
}

const Numbered = ({ items }) => (
  <ol className="asked">
    {items.map((text, i) => (
      <li key={i}>
        <Lines text={text} />
      </li>
    ))}
  </ol>
);

function Entry({ event, role, file, offerPath }) {
  switch (event.type) {
    case 'sent':
      return (
        <Moment icon="send" at={event.at} file={file}>
          Proposal sent
        </Moment>
      );
    case 'asked':
      return (
        <Bubble event={event} role={role}>
          <Numbered items={event.questions} />
          {event.wantsFile && <p>Please also send an updated PDF.</p>}
        </Bubble>
      );
    case 'replied':
      return (
        <Bubble event={event} role={role} file={file}>
          <Numbered items={event.answers} />
        </Bubble>
      );
    case 'message':
      return (
        <Bubble event={event} role={role} file={file}>
          <p>
            <Lines text={event.text} />
          </p>
        </Bubble>
      );
    case 'offer':
      return (
        <Moment icon="ticket" at={event.at}>
          Grab sent an offer,{' '}
          <Link className="link" to={offerPath(event.offer.version)}>
            {usd(event.offer.total)}
          </Link>
        </Moment>
      );
    case 'changes':
      return (
        <Bubble event={event} role={role}>
          <p className="muted">Asks for changes to the offer</p>
          <p>
            <Lines text={event.text} />
          </p>
        </Bubble>
      );
    case 'accepted':
      return (
        <Moment icon="circle-check" at={event.at}>
          Offer accepted
        </Moment>
      );
    case 'declined':
      return (
        <>
          <Moment icon="circle-minus" at={event.at}>
            {event.by === 'reviewer'
              ? 'Grab declined the proposal'
              : 'Offer declined'}
          </Moment>
          {event.text && (
            <Bubble event={event} role={role}>
              <p>
                <Lines text={event.text} />
              </p>
            </Bubble>
          )}
        </>
      );
    default:
      return null;
  }
}

/* Every entry comes from the case. renderFile draws a file, offerPath leads to one version of the offer */
export function Thread({ events, documents, role, renderFile, offerPath }) {
  const fileOf = ({ documentId }) => {
    const document =
      documentId && documents.find(({ id }) => id === documentId);
    return document ? renderFile(document) : null;
  };
  return (
    <ol className="thread">
      {events.map((event) => (
        <Entry
          key={event.id}
          event={event}
          role={role}
          file={fileOf(event)}
          offerPath={offerPath}
        />
      ))}
    </ol>
  );
}

export const ThreadClosed = () => (
  <p className="foot">
    This proposal is closed. You can read the messages, but not write new ones
  </p>
);
