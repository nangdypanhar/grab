import {
  Link,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router';
import { ActionError, Card, ReadState, useToast } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { focusResult, paths, usePageTitle } from '@/shared/lib/index.js';
import {
  DecisionBar,
  DeclineProposal,
  ProposalHeader,
  ProposalQueue,
  ReviewerHome,
  ReviewerSummary,
  TaskCard,
  canAsk,
  useCaseCommand,
} from '@/features/proposals/index.js';
import {
  AiEvaluationCard,
  BANDS,
  ScoreCell,
  declineReasons,
  scoreText,
  useAnalysis,
} from '@/features/analysis/index.js';
import {
  AttachButton,
  FileCard,
  FileLink,
  useAttachment,
} from '@/features/documents/index.js';
import {
  Composer,
  InternalNotes,
  LiveStatus,
  QuestionForm,
  Thread,
  ThreadClosed,
} from '@/features/discussion/index.js';
import { ReviewerOffer, cashLimitFor } from '@/features/offers/index.js';
import { useSession } from '../session.js';

export function ReviewerHomeScreen() {
  usePageTitle('Overview');
  return <ReviewerHome session={useSession()} scoreText={scoreText} />;
}

/* 60-79, Good, 60 to 79 */
const SCORES = BANDS.map(([name, from], i) => {
  const to = (BANDS[i + 1]?.[1] ?? 101) - 1;
  return [`${from}-${to}`, `${name}, ${from} to ${to}`];
}).reverse();

export function QueueScreen() {
  usePageTitle('Proposals');
  return (
    <ProposalQueue
      session={useSession()}
      scores={SCORES}
      renderScore={(analysis) => <ScoreCell analysis={analysis} />}
    />
  );
}

export function SummaryScreen() {
  const { proposal, session } = useOutletContext();
  const analysis = useAnalysis(session, proposal.analysis);
  usePageTitle(`Summary, ${proposal.name}`);
  return (
    <ReviewerSummary
      proposal={proposal}
      session={session}
      scoreText={scoreText}
      verdict={analysis.data?.verdict}
      renderFile={(document) => (
        <FileCard session={session} document={document} />
      )}
    >
      {!isMock && <AiEvaluationCard proposalId={proposal.id} />}
      <ActionError error={analysis.error} />
      <DecisionBar proposal={proposal} tab="" action={analysis.data?.action} />
    </ReviewerSummary>
  );
}

export function DeclineScreen() {
  const { proposal, session } = useOutletContext();
  const analysis = useAnalysis(session, proposal.analysis);
  usePageTitle(`Decline, ${proposal.name}`);
  if (analysis.isLoading || analysis.isError)
    return <ReadState query={analysis} label="Loading the analysis" />;
  const { score } = proposal.analysis ?? {};
  return (
    <DeclineProposal
      proposal={proposal}
      session={session}
      weak={declineReasons(analysis.data)}
      cashTooHigh={score != null && proposal.cash > cashLimitFor(score)}
    />
  );
}

export function ReviewerOfferScreen() {
  const { proposal, session } = useOutletContext();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const analysis = useAnalysis(session, proposal.analysis);
  usePageTitle(`Offer, ${proposal.name}`);
  /* The form starts from the suggestion, so it waits for it */
  if (analysis.isLoading || analysis.isError)
    return <ReadState query={analysis} label="Loading the analysis" />;
  const send = async ({ type, data }) => {
    await command.mutateAsync({ type, data });
    navigate(paths.reviewer.proposal(proposal.id, 'offer'), { replace: true });
    say(type === 'offer' ? 'Offer sent' : 'Sent to leadership for approval');
    focusResult();
  };
  const approve = () =>
    command.mutate(
      { type: 'offer', data: { approvalId: proposal.pendingApproval.id } },
      {
        onSuccess: () => {
          say('Approval simulated. The offer is on its way');
          focusResult();
        },
      },
    );
  const changes =
    proposal.stage === 'changes' &&
    proposal.events.findLast(({ type }) => type === 'changes');
  return (
    <ReviewerOffer
      proposal={proposal}
      session={session}
      mode={params.get('mode')}
      version={Number(params.get('version'))}
      isDemo={isMock}
      header={
        <ProposalHeader proposal={proposal} role="reviewer" tab="offer" />
      }
      suggested={analysis.data?.suggestedOffer}
      changesText={changes?.text}
      declined={proposal.events.findLast(({ type }) => type === 'declined')}
      command={command}
      onSend={send}
      onApprove={approve}
      tasks={isMock && <TaskCard proposal={proposal} session={session} />}
      bar={(writing) => (
        <DecisionBar
          proposal={proposal}
          tab="offer"
          action={analysis.data?.action}
          writing={writing}
        />
      )}
    />
  );
}

export function ReviewerDiscussionScreen() {
  const { proposal, session, connection } = useOutletContext();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const notes = useCaseCommand(session, proposal.id);
  const attachment = useAttachment(session, proposal.ownerId);
  const analysis = useAnalysis(session, proposal.analysis);
  usePageTitle(`Discussion, ${proposal.name}`);
  const mayAsk = canAsk(proposal);
  const asking = mayAsk && params.get('write') === 'questions';
  const here = paths.reviewer.proposal(proposal.id, 'discussion');

  const send = async (text) => {
    await command.mutateAsync({
      type: 'message',
      data: { text, document: attachment.document ?? undefined },
    });
    attachment.sent();
    say('Message sent');
  };
  const ask = (data) =>
    command.mutate(
      { type: 'asked', data },
      {
        onSuccess: () => {
          navigate(here, { replace: true });
          say('Questions sent');
          scrollTo(0, 0);
        },
      },
    );
  const write =
    proposal.stage === 'declined' ? (
      <ThreadClosed />
    ) : (
      <div className="write">
        {mayAsk && (
          <nav className="tabs small" aria-label="Write">
            <Link
              to={here}
              replace
              preventScrollReset
              aria-current={asking ? undefined : 'true'}
            >
              Message
            </Link>
            <Link
              to={`${here}?write=questions`}
              replace
              preventScrollReset
              aria-current={asking ? 'true' : undefined}
            >
              Question list
            </Link>
          </nav>
        )}
        {/* Both forms stay in the page, so changing the tab loses nothing */}
        {mayAsk && (
          <div hidden={!asking}>
            <QuestionForm
              key={proposal.askedId}
              active={asking}
              hasScore={proposal.analysis?.score != null}
              /* Live, an answer cannot carry a file yet */
              withFile={isMock}
              onAsk={ask}
              busy={command.isPending}
              error={command.error}
            />
          </div>
        )}
        <div hidden={asking}>
          <Composer
            label={`Message to ${proposal.contact.name}`}
            onSend={send}
            busy={command.isPending || attachment.isSaving}
            error={command.error}
            attach={
              isMock && (
                <AttachButton session={session} attachment={attachment} />
              )
            }
          />
        </div>
      </div>
    );
  return (
    <>
      <ProposalHeader proposal={proposal} role="reviewer" tab="discussion" />
      <div className="work talk">
        <Card className="wide">
          <h2>Discussion</h2>
          {!isMock && <LiveStatus connection={connection} />}
          <Thread
            events={proposal.events}
            documents={proposal.documents}
            role="reviewer"
            renderFile={(document) => (
              <FileLink session={session} document={document} chip />
            )}
            offerPath={(version) =>
              paths.reviewer.proposal(
                proposal.id,
                'offer',
                `?version=${version}`,
              )
            }
          />
          {write}
        </Card>
        <InternalNotes
          notes={proposal.events.filter(({ type }) => type === 'note')}
          onAdd={(text) => notes.mutateAsync({ type: 'note', data: { text } })}
          busy={notes.isPending}
          error={notes.error}
        />
      </div>
      <DecisionBar
        proposal={proposal}
        tab="discussion"
        action={analysis.data?.action}
      />
    </>
  );
}
