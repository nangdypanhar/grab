import { Button, ButtonLink } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths } from '@/shared/lib/index.js';
import { canAsk, isClosed } from '../model.js';

/* Reviewers decide from every tab of a proposal. The main button follows the state of the case, then the AI analysis.
   action: what the analysis suggests (offer, counter or decline). writing: the offer form is open. form: the id of an open question form */
function choices({ proposal, tab, action, writing, form, onRerun, rerunning }) {
  const to = (name, query) => paths.reviewer.proposal(proposal.id, name, query);
  const link = (key, href, text, kind = 'line') => (
    <ButtonLink key={key} kind={kind} to={href}>
      {text}
    </ButtonLink>
  );
  const decline = link('decline', to('decline'), 'Decline', 'quiet');
  const question =
    tab !== 'discussion' &&
    canAsk(proposal) &&
    link('ask', to('discussion', '?write=questions'), 'Ask a question');
  const own = link('own', to('offer', '?mode=own'), 'Write own offer');
  const talk = (kind) =>
    tab !== 'discussion' &&
    link('talk', to('discussion'), 'Open discussion', kind);
  const offer =
    tab !== 'offer' && link('offer', to('offer'), 'Open the offer', 'main');
  const { stage, analysis } = proposal;

  if (writing)
    return [
      [decline, question],
      <Button key="check" kind="main" type="submit" form="terms">
        Check and send
      </Button>,
    ];
  if (proposal.pendingApproval) return [[decline, talk()], offer];
  if (stage === 'offer')
    return [
      [talk()],
      offer || link('change', to('offer', '?mode=change'), 'Change offer'),
    ];
  if (stage === 'asked') return [[decline, own], talk('main')];
  if (stage === 'changes')
    return [
      [decline, question],
      link('new', to('offer'), 'Write new offer', 'main'),
    ];
  if (analysis.stale) {
    return [
      [decline, question, own],
      tab === 'analysis' ? (
        <Button key="rerun" kind="main" onClick={onRerun} disabled={rerunning}>
          Run the analysis again
        </Button>
      ) : (
        link('analysis', to('analysis'), 'Open AI analysis', 'main')
      ),
    ];
  }
  if (analysis.score == null) {
    if (form)
      return [
        [decline, own],
        <Button key="send" kind="main" type="submit" form={form}>
          Ask the organizer
        </Button>,
      ];
    /* The answers are read and there is still no score: only a person can go on */
    if (analysis.withAnswers)
      return [
        [decline, question],
        link('own', to('offer', '?mode=own'), 'Write own offer', 'main'),
      ];
    return [
      [decline, own],
      link('analysis', to('analysis'), 'Ask the organizer', 'main'),
    ];
  }
  if (action === 'decline')
    return [
      [question, own],
      link('decline', to('decline'), 'Decline proposal', 'main'),
    ];
  return [
    [decline, question, own],
    link(
      'draft',
      to('offer'),
      action === 'counter' ? 'Draft counter-offer' : 'Draft offer',
      'main',
    ),
  ];
}

/* Live: a person reads the PDF and decides. No analysis */
function liveChoices({ proposal, tab, writing }) {
  const to = (name) => paths.reviewer.proposal(proposal.id, name);
  const link = (key, href, text, kind = 'line') => (
    <ButtonLink key={key} kind={kind} to={href}>
      {text}
    </ButtonLink>
  );
  const { stage } = proposal;
  const elsewhere = tab !== 'discussion';
  const talk = (kind) =>
    elsewhere && link('talk', to('discussion'), 'Open discussion', kind);
  const question =
    elsewhere &&
    canAsk(proposal) &&
    link(
      'ask',
      paths.reviewer.proposal(proposal.id, 'discussion', '?write=questions'),
      'Ask a question',
    );
  /* Only before an offer is waiting for its answer */
  const decline =
    stage !== 'offer' && link('decline', to('decline'), 'Decline', 'quiet');
  if (writing)
    return [
      [decline, question],
      <Button key="check" kind="main" type="submit" form="terms">
        Check and send
      </Button>,
    ];
  if (stage === 'asked')
    return [[decline, link('draft', to('offer'), 'Write offer')], talk('main')];
  if (stage === 'offer')
    return [
      [talk()],
      tab === 'offer'
        ? link('change', `${to('offer')}?mode=change`, 'Change offer')
        : link('offer', to('offer'), 'Open the offer', 'main'),
    ];
  return [
    [decline, question],
    link(
      'draft',
      to('offer'),
      stage === 'changes' ? 'Write new offer' : 'Write offer',
      'main',
    ),
  ];
}

export function DecisionBar(props) {
  if (isClosed(props.proposal)) return null;
  const [others, first] = (isMock ? choices : liveChoices)(props);
  const side = others.filter(Boolean);
  const main = first || side.pop();
  return (
    <div className="decide">
      {side.length > 0 && (
        <>
          <Button className="more" popoverTarget="more">
            More
          </Button>
          <div id="more" popover="auto">
            {side}
          </div>
        </>
      )}
      {main}
    </div>
  );
}
