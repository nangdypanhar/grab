import { Fragment } from 'react';
import { Link } from 'react-router';
import {
  ButtonLink,
  Icon,
  IconList,
  Lines,
  Stages,
  Steps,
  WideTicket,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { capitalize, day, many, num, paths, usd } from '@/shared/lib/index.js';
import { GIFT_ICONS, isYourTurn, lastEvent, wishes } from '../model.js';
import { nextStepOf } from '../nextStep.js';
import { ProposalHeader } from './CaseBits.jsx';

/* Questions belong to the review, so the line never moves back */
function progressOf(proposal) {
  const { stage, offer } = proposal;
  const at = {
    new: 1,
    asked: 1,
    replied: 1,
    offer: 2,
    changes: 2,
    accepted: 4,
    declined: 4,
  }[stage];
  const last =
    { accepted: 'Accepted', declined: 'Declined' }[stage] ?? 'Decision';
  return ['Submitted', 'In review', 'Offer', last].map((label, i) => {
    const skipped = i === 2 && stage === 'declined' && !offer;
    return {
      label,
      state: skipped
        ? 'skip'
        : i === 3 && stage === 'declined'
          ? 'no'
          : i < at
            ? 'done'
            : i === at
              ? isYourTurn(proposal, 'organizer')
                ? 'mine'
                : 'wait'
              : '',
    };
  });
}

function historyOf(proposal) {
  const words = {
    sent: () => 'You sent the proposal',
    asked: (e) => `Grab asked ${many(e.questions.length, 'question')}`,
    replied: () => 'You answered',
    offer: (e) => `Grab offered ${usd(e.offer.total)}`,
    changes: () => 'You asked for changes',
    accepted: () => 'You accepted the offer',
    declined: (e) =>
      e.by === 'reviewer'
        ? 'Grab declined the proposal'
        : 'You declined the offer',
  };
  const next = {
    new: ['wait', 'Grab reviews the proposal'],
    replied: ['wait', 'Grab reads your answers'],
    changes: ['wait', 'Grab sends a new offer'],
    asked: ['mine', 'You answer the questions'],
    offer: ['mine', 'You answer the offer'],
  }[proposal.stage];
  return [
    ...proposal.events
      .filter((e) => words[e.type])
      .map((e) => ({
        state: e.type === 'declined' ? 'no' : 'done',
        title: words[e.type](e),
        note: day(e.at),
      })),
    ...(next
      ? [
          {
            state: next[0],
            title: next[1],
            note: next[0] === 'mine' ? 'Your turn' : 'Next',
          },
        ]
      : []),
  ];
}

const Part = ({ title, children }) => (
  <div className="part">
    <h3>{title}</h3>
    {children}
  </div>
);
const gifts = (items) => items.map(([key, text]) => [GIFT_ICONS[key], text]);

function YourProposal({ proposal, renderFile }) {
  const { contact, documentOnly } = proposal;
  const facts = documentOnly
    ? []
    : [
        ['Attendees', proposal.people ? num(proposal.people) : 'Not given'],
        ['Event budget', proposal.budget || 'Not given'],
      ];
  const people = [
    ...(documentOnly
      ? []
      : [
          [
            'Who comes',
            proposal.crowd ? capitalize(proposal.crowd) : 'Not given',
          ],
        ]),
    ['Contact', contact.name],
    ['Email', contact.email],
    ['Phone', contact.phone],
    ...(documentOnly ? [['Organization', proposal.org]] : []),
  ].filter(([, value]) => value);
  return (
    <section className="card your-proposal">
      <div className="card-head">
        <h2>Your proposal</h2>
        <span className="muted">{proposal.ref}</span>
      </div>
      <div className="part">
        {proposal.versions.toReversed().map((document) => (
          <Fragment key={document.id}>{renderFile(document)}</Fragment>
        ))}
      </div>
      {facts.length > 0 && (
        <dl className="tiles">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {!documentOnly && (
        <div className="gifts">
          <Part title="You offer">
            <IconList items={gifts(proposal.gives)} empty="Not given" />
          </Part>
          <Part title="You ask for">
            <IconList items={gifts(wishes(proposal))} empty="Not given" />
          </Part>
        </div>
      )}
      <dl className="sums rows">
        {people.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* renderFile shows one version of the PDF, which can be viewed */
export function OrganizerCase({ proposal, renderFile }) {
  const { icon, title, text, link, action } = nextStepOf(proposal);
  const declined =
    proposal.stage === 'declined' && lastEvent(proposal, 'declined');
  const state = isYourTurn(proposal, 'organizer')
    ? 'Your turn'
    : `${proposal.stage === 'accepted' ? 'Accepted' : 'Declined'} on ${day(proposal.updatedAt)}`;
  return (
    <>
      <ProposalHeader proposal={proposal} role="organizer" tab="" />
      <WideTicket
        stub={
          <div>
            <span className="corner">
              <Icon name={icon} />
            </span>
            {link ? (
              <>
                <p className="muted">{state}</p>
                <ButtonLink kind="white" after="arrow-right" to={link}>
                  {action}
                </ButtonLink>
              </>
            ) : (
              <>
                <p className="big-name">With Grab</p>
                <p className="muted">Since {day(proposal.updatedAt)}</p>
              </>
            )}
          </div>
        }
      >
        <h2 className="lead">{title}</h2>
        <p className="say">{text}</p>
        <Stages items={progressOf(proposal)} />
      </WideTicket>
      <div className="pair">
        <section className="card">
          <h2>History</h2>
          <Steps items={historyOf(proposal)} />
          {declined?.text && (
            <p className="foot">
              <Lines text={declined.text} />
            </p>
          )}
        </section>
        <YourProposal proposal={proposal} renderFile={renderFile} />
      </div>
    </>
  );
}

export function ProposalSent({ proposal }) {
  const { home } = paths.organizer;
  return (
    <>
      <div className="head">
        <div>
          <Link className="back" to={home}>
            <Icon name="arrow-left" />
            My proposals
          </Link>
          <h1>{proposal.name}</h1>
        </div>
      </div>
      <WideTicket
        stub={
          <div>
            <span className="corner">
              <Icon name="circle-check" />
            </span>
            <ButtonLink kind="white" to={paths.organizer.proposal(proposal.id)}>
              View proposal
            </ButtonLink>
            <ButtonLink kind="ghost" to={home}>
              My proposals
            </ButtonLink>
          </div>
        }
      >
        <h2 className="lead" tabIndex={-1} data-result>
          Your proposal is with Grab
        </h2>
        <p className="say">You get a message here when something changes</p>
        <dl className="facts">
          <div>
            <dt>Reference</dt>
            <dd>{proposal.ref}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{day(proposal.submittedAt)}</dd>
          </div>
          {proposal.date && (
            <div>
              <dt>Event</dt>
              <dd>{day(proposal.date)}</dd>
            </div>
          )}
        </dl>
      </WideTicket>
      <section className="card">
        <h2>What happens next</h2>
        <Steps
          items={[
            {
              state: 'done',
              title: 'You sent the proposal',
              note: day(proposal.submittedAt),
            },
            {
              title: 'Grab reads it',
              note: isMock
                ? 'A reviewer may ask you a few questions'
                : 'A reviewer reads your PDF',
            },
            { title: 'Grab sends you an offer, or tells you why not' },
            { state: 'mine', title: 'You accept, ask for changes or decline' },
          ]}
        />
      </section>
    </>
  );
}
