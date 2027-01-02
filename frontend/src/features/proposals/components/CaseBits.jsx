import { Link } from 'react-router';
import { Icon, Tag } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { dateParts, day, paths } from '@/shared/lib/index.js';
import { STAGES, statusOf } from '../model.js';
import { tableOf } from '../queueReturn.js';
import '../proposals.css';

export function StageTag({ stage, role }) {
  const [text, kind, icon] = STAGES[stage][role];
  return (
    <Tag kind={kind} icon={icon}>
      {text}
    </Tag>
  );
}
export function StatusTag({ proposal, role }) {
  const [text, kind, icon] = statusOf(proposal, role);
  return (
    <Tag kind={kind} icon={icon}>
      {text}
    </Tag>
  );
}

export function DateTile({ date }) {
  if (!date)
    return (
      <span className="date date-empty">
        <b aria-hidden="true">?</b> <span>No date</span>
      </span>
    );
  const parts = dateParts(date);
  return (
    <time className="date" dateTime={date}>
      <b>{parts.date}</b>{' '}
      <span>
        {parts.month} {parts.year}
      </span>
    </time>
  );
}

const TABS = {
  reviewer: [
    ['', 'Summary', 'file-text'],
    ['analysis', 'AI analysis', 'sparkles'],
    ['discussion', 'Discussion', 'message-circle'],
    ['offer', 'Offer', 'ticket'],
  ],
  organizer: [
    ['', 'Overview', 'file-text'],
    ['offer', 'Offer', 'ticket'],
    ['discussion', 'Discussion', 'message-circle'],
  ],
};

export function ProposalHeader({ proposal, role, tab, children }) {
  const isReviewer = role === 'reviewer';
  const about = [
    isReviewer && proposal.org,
    proposal.date && (
      <time key="date" dateTime={proposal.date}>
        {day(proposal.date)}
      </time>
    ),
    !isReviewer && proposal.place,
  ].filter(Boolean);
  const facts = about.length ? about : [proposal.org];
  const tabs = TABS[role].filter(
    ([key]) =>
      (isReviewer || key !== 'offer' || proposal.offer) &&
      (isMock || key !== 'analysis'),
  );
  return (
    <div className="head">
      <div>
        <Link className="back" to={tableOf(role, proposal.id)}>
          <Icon name="arrow-left" />
          {isReviewer ? 'Proposals' : 'My proposals'}
        </Link>
        <div className="title">
          <h1>{proposal.name}</h1>
          <StatusTag proposal={proposal} role={role} />
        </div>
        <p>
          {facts.map((fact, i) => (
            <span key={i}>
              {i > 0 && ', '}
              {fact}
            </span>
          ))}
          {children}
        </p>
      </div>
      <nav className="tabs" aria-label={proposal.name}>
        {tabs.map(([key, name, icon]) => (
          <Link
            key={key}
            to={paths[role].proposal(proposal.id, key)}
            aria-current={key === tab ? 'page' : undefined}
          >
            <Icon name={icon} />
            {name}
            {key === 'discussion' && proposal.unread > 0 && (
              <>
                <span className="tab-count" aria-hidden="true">
                  {proposal.unread}
                </span>
                <span className="sr">{proposal.unread} unread</span>
              </>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}
