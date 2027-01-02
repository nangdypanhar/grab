import { day, listOf, many, paths, usd } from '@/shared/lib/index.js';
import { isMock } from '../../shared/api/mode.js';
import { isYourTurn, lastEvent } from './model.js';

/* What to do now, or who has the proposal. The overview and the discussion say the same */
export function nextStepOf(proposal) {
  const to = (tab) => paths.organizer.proposal(proposal.id, tab);
  const steps = {
    new: () => [
      'hourglass',
      'Grab is reviewing your proposal',
      'You get a message when something changes',
    ],
    replied: () => [
      'hourglass',
      'Grab is reading your answers',
      'You get a message when something changes',
    ],
    changes: () => [
      'hourglass',
      'Grab is working on a new offer',
      'It takes your request into account',
    ],
    asked: () => [
      'message-circle-question-mark',
      `Grab has ${many(proposal.questions.length, 'question')} for you`,
      'The review continues when you have answered',
      to('discussion'),
      'Answer questions',
    ],
    offer: () => [
      'ticket',
      `Grab offers you ${usd(proposal.offer.total)}`,
      'Read the terms, then give your answer',
      to('offer'),
      'Review offer',
    ],
    accepted: () => [
      'circle-check',
      'Your partnership is confirmed',
      isMock
        ? `${proposal.tasks.filter((task) => task.done).length} of ${proposal.tasks.length} tasks are done`
        : 'Grab sends the partnership agreement within 3\u00a0working\u00a0days',
      to('offer'),
      isMock ? 'Open tasks' : 'View offer',
    ],
    declined: () => {
      const { by, reasons } = lastEvent(proposal, 'declined');
      return [
        'circle-x',
        by === 'reviewer'
          ? 'Grab declined this proposal'
          : 'You declined the offer',
        reasons?.length
          ? listOf(reasons)
          : 'You can send a new proposal for another event',
        paths.organizer.newProposal,
        'New proposal',
      ];
    },
  };
  const [icon, title, text, link, action] = steps[proposal.stage]();
  return { icon, title, text, link, action };
}

/* Questions belong to the review, so the line never moves back */
export function progressOf(proposal, role) {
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
              ? isYourTurn(proposal, role)
                ? 'mine'
                : 'wait'
              : '',
    };
  });
}

/* The same for the reviewer. The buttons for it are in the decision bar */
export function reviewStepOf(proposal) {
  const { stage, offer, updatedAt } = proposal;
  const since = `Since ${day(updatedAt)}`;
  const steps = {
    new: () => [
      'inbox',
      'This proposal is ready for review',
      'Read the PDF, then write an offer or decline',
      'Your turn',
      since,
    ],
    asked: () => [
      'message-circle-question-mark',
      'You asked the organizer questions',
      'You get a message when the organizer answers',
      'With the organizer',
      since,
    ],
    replied: () => [
      'inbox',
      'The organizer answered your questions',
      'Read the answers, then continue the review',
      'Your turn',
      since,
    ],
    changes: () => [
      'pencil-line',
      'The organizer asked for changes',
      'Read the request, then write a new offer or decline',
      'Your turn',
      since,
    ],
    offer: () => [
      'hourglass',
      `You offered ${usd(offer.total)}`,
      'You get a message when the organizer answers',
      'With the organizer',
      since,
    ],
    accepted: () => [
      'circle-check',
      'The partnership is confirmed',
      `The organizer accepted the offer of ${usd(offer.total)}`,
      'Accepted',
      `On ${day(updatedAt)}`,
    ],
    declined: () => [
      'circle-x',
      lastEvent(proposal, 'declined').by === 'reviewer'
        ? 'Grab declined this proposal'
        : 'The organizer declined the offer',
      'Nothing more to do here',
      'Declined',
      `On ${day(updatedAt)}`,
    ],
  };
  const [icon, title, text, state, note] = proposal.pendingApproval
    ? [
        'hourglass',
        'The offer waits for approval',
        'You can send it when it is approved',
        'With leadership',
        since,
      ]
    : steps[stage]();
  return { icon, title, text, state, note };
}

/* What happened so far and what comes next, as the reviewer reads it */
export function reviewHistoryOf(proposal) {
  const words = {
    sent: () => `${proposal.org} sent the proposal`,
    asked: (e) => `Grab asked ${many(e.questions.length, 'question')}`,
    replied: () => 'The organizer answered',
    offer: (e) => `Grab offered ${usd(e.offer.total)}`,
    changes: () => 'The organizer asked for changes',
    accepted: () => 'The organizer accepted the offer',
    declined: (e) =>
      e.by === 'reviewer'
        ? 'Grab declined the proposal'
        : 'The organizer declined the offer',
  };
  const next = {
    new: 'Grab reviews the proposal',
    replied: 'Grab reads the answers',
    changes: 'Grab sends a new offer',
    asked: 'The organizer answers the questions',
    offer: 'The organizer answers the offer',
  }[proposal.stage];
  const mine = isYourTurn(proposal, 'reviewer');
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
            state: mine ? 'mine' : 'wait',
            title: next,
            note: mine ? 'Your turn' : 'Next',
          },
        ]
      : []),
  ];
}
