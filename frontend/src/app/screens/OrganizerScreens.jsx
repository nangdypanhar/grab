import { useOutletContext, useSearchParams } from 'react-router';
import {
  ButtonLink,
  Card,
  Icon,
  ReadState,
  Tear,
  useToast,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { focusResult, paths, usePageTitle } from '@/shared/lib/index.js';
import {
  OrganizerCase,
  OrganizerHome,
  ProposalHeader,
  ProposalSent,
  TaskCard,
  nextStepOf,
  useCaseCommand,
} from '@/features/proposals/index.js';
import {
  AttachButton,
  FileCard,
  FileLink,
  useAttachment,
  useSaveSample,
} from '@/features/documents/index.js';
import {
  AnswerForm,
  Composer,
  LiveStatus,
  Thread,
  ThreadClosed,
  useAnswerDraft,
  useSaveAnswerDraft,
} from '@/features/discussion/index.js';
import { OrganizerOffer } from '@/features/offers/index.js';
import { useSession } from '../session.js';

export function OrganizerHomeScreen() {
  usePageTitle('My proposals');
  return <OrganizerHome session={useSession()} />;
}

export function OrganizerCaseScreen() {
  const { proposal, session } = useOutletContext();
  usePageTitle(`Proposal, ${proposal.name}`);
  return (
    <OrganizerCase
      proposal={proposal}
      renderFile={(document) => (
        <FileCard session={session} document={document} />
      )}
    />
  );
}

export function ProposalSentScreen() {
  const { proposal } = useOutletContext();
  usePageTitle(`Proposal sent, ${proposal.name}`);
  return <ProposalSent proposal={proposal} />;
}

export function OrganizerOfferScreen() {
  const { proposal, session } = useOutletContext();
  const [params] = useSearchParams();
  const command = useCaseCommand(session, proposal.id);
  usePageTitle(`Offer, ${proposal.name}`);
  const answer = async (type, data) => {
    await command.mutateAsync({ type, data });
    focusResult();
  };
  return (
    <OrganizerOffer
      proposal={proposal}
      version={Number(params.get('version'))}
      command={command}
      onAnswer={answer}
      header={
        <ProposalHeader proposal={proposal} role="organizer" tab="offer" />
      }
      tasks={isMock && <TaskCard proposal={proposal} session={session} />}
    />
  );
}

function NextStep({ proposal }) {
  const { icon, title, text, link, action } = nextStepOf(proposal);
  return (
    <Card className="slim ticket next" aria-label="Next step">
      <span className="corner">
        <Icon name={icon} />
      </span>
      <h2 className="big-name" tabIndex={-1} data-result>
        {title}
      </h2>
      <p className="muted">{text}</p>
      {link && (
        <>
          <Tear />
          <ButtonLink kind="main" after="arrow-right" to={link}>
            {action}
          </ButtonLink>
        </>
      )}
    </Card>
  );
}

/* The answers and the PDF are one draft until they are sent */
function AnswerQuestions({ proposal, session }) {
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const sample = useSaveSample(session);
  const draft = useAnswerDraft(session, proposal.id, proposal.askedId);
  const save = useSaveAnswerDraft(session, proposal.id, proposal.askedId);
  const attachment = useAttachment(session, null, {
    document: draft.data?.document ?? null,
    onChange: (document) => save.mutateAsync({ document }),
  });
  if (!draft.isSuccess)
    return <ReadState query={draft} label="Loading your answers" />;
  const answer = async ({ answers, sampleFile }) => {
    try {
      const document =
        attachment.document ??
        (sampleFile ? await sample.mutateAsync(sampleFile) : null);
      await command.mutateAsync({
        type: 'replied',
        data: { answers, document: document ?? undefined },
      });
    } catch {
      return; /* the error is shown, and the answers stay */
    }
    save.mutate(null);
    say('Answers sent to Grab');
    focusResult();
  };
  return (
    <AnswerForm
      questions={proposal.questions}
      draft={draft.data}
      wantsFile={isMock && proposal.wantsFile}
      hasFile={!!attachment.document}
      attach={<AttachButton session={session} attachment={attachment} />}
      onSave={(answers) => save.mutate({ answers })}
      onAnswer={answer}
      busy={command.isPending || sample.isPending || attachment.isSaving}
      error={sample.error ?? command.error ?? save.error}
    />
  );
}

export function OrganizerDiscussionScreen() {
  const { proposal, session, connection } = useOutletContext();
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const attachment = useAttachment(session);
  usePageTitle(`Discussion, ${proposal.name}`);
  const thread = (
    <Thread
      events={proposal.events}
      documents={proposal.documents}
      role="organizer"
      renderFile={(document) => (
        <FileLink session={session} document={document} chip />
      )}
      offerPath={(version) =>
        paths.organizer.proposal(proposal.id, 'offer', `?version=${version}`)
      }
    />
  );
  const header = (
    <ProposalHeader proposal={proposal} role="organizer" tab="discussion" />
  );

  if (proposal.stage === 'asked') {
    return (
      <>
        {header}
        <div className="work">
          <AnswerQuestions
            key={proposal.askedId}
            proposal={proposal}
            session={session}
          />
          <Card className="slim">
            <h2>Discussion</h2>
            {!isMock && <LiveStatus connection={connection} />}
            {thread}
          </Card>
        </div>
      </>
    );
  }
  const send = async (text) => {
    await command.mutateAsync({
      type: 'message',
      data: { text, document: attachment.document ?? undefined },
    });
    attachment.sent();
    say('Message sent');
  };
  return (
    <>
      {header}
      <div className="work talk">
        <Card className="wide">
          <h2>Discussion</h2>
          {!isMock && <LiveStatus connection={connection} />}
          {thread}
          {proposal.stage === 'declined' ? (
            <ThreadClosed />
          ) : (
            <Composer
              label="Message to Grab"
              onSend={send}
              busy={command.isPending || attachment.isSaving}
              error={command.error}
              attach={
                /* Live, a message cannot carry a file yet */
                isMock && (
                  <AttachButton session={session} attachment={attachment} />
                )
              }
            />
          )}
        </Card>
        <NextStep proposal={proposal} />
      </div>
    </>
  );
}
