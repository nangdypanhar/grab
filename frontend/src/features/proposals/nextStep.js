import { listOf, many, paths, usd } from '@/shared/lib/index.js';
import { isMock } from '../../shared/api/mode.js';
import { lastEvent } from './model.js';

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
