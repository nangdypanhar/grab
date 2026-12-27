import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { ActionError, Icon, Tag, useToast } from '@/shared/ui/index.js';
import { focusResult, usePageTitle } from '@/shared/lib/index.js';
import {
  AnalysisDetails,
  AnalysisResult,
  EvidenceQuote,
  EvidenceSource,
  evidenceFor,
  useAnalysis,
  useRunAnalysis,
} from '@/features/analysis/index.js';
import { DocumentViewer } from '@/features/documents/index.js';
import { AnswersCard, MissingFacts } from '@/features/discussion/index.js';
import {
  DecisionBar,
  ProposalHeader,
  canAsk,
  useCaseCommand,
} from '@/features/proposals/index.js';
import { briefOf } from '@/features/offers/index.js';

const QUESTIONS_FORM = 'questions';

/* The PDF stands next to the analysis on wide screens. On others it folds away, and a quote opens it */
function useWide() {
  const query = '(min-width: 1200px)';
  const [wide, setWide] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return wide;
}

export function AnalysisScreen() {
  const { proposal, session } = useOutletContext();
  const { analysis: state, answers, versions } = proposal;
  const say = useToast();
  const command = useCaseCommand(session, proposal.id);
  const run = useRunAnalysis(session);
  const analysis = useAnalysis(session, state);
  const [target, setTarget] = useState(null);
  const wide = useWide();
  /* A choice counts for the layout it was made in */
  const [pdf, setPdf] = useState(null);
  const pdfOpen = pdf?.wide === wide ? pdf.open : wide;
  const setPdfOpen = (isOpen) => setPdf({ wide, open: isOpen });
  usePageTitle(`AI analysis, ${proposal.name}`);
  const running =
    run.isPending ||
    (run.isSuccess &&
      command.isPending &&
      command.variables?.type === 'analysis');

  const rerun = async () => {
    if (running) return;
    scrollTo(0, 0);
    try {
      const documentVersion = proposal.currentDocument.version;
      const basedOn = state.evidenceSeq;
      const result = await run.mutateAsync({
        proposalId: proposal.id,
        documentVersion,
      });
      await command.mutateAsync({
        type: 'analysis',
        data: { ...result, documentVersion, basedOn },
      });
      setTarget(null);
      focusResult();
    } catch {
      /* run.error and command.error are shown */
    }
  };
  const ask = (data) =>
    !command.isPending &&
    command.mutate(
      { type: 'asked', data },
      {
        onSuccess: () => {
          say('Questions sent');
          focusResult();
        },
      },
    );

  const open = (evidence) => {
    setPdfOpen(true);
    setTarget({ ...evidence });
  };
  const evidence = (key) =>
    evidenceFor(analysis.data, key, {
      answers,
      newestVersion: proposal.currentDocument.version,
    });
  const source = (key, withText) => (
    <EvidenceSource
      evidence={evidence(key)}
      active={target?.key === key}
      onOpen={open}
      withText={withText}
    />
  );
  const quote = (key) => (
    <EvidenceQuote
      evidence={evidence(key)}
      active={target?.key === key}
      onOpen={open}
    />
  );

  const hasScore = state.score != null;
  const mayAsk =
    !hasScore &&
    !answers.length &&
    !state.stale &&
    canAsk(proposal) &&
    proposal.stage !== 'asked';
  const inBar =
    state.stale &&
    ['new', 'replied'].includes(proposal.stage) &&
    !proposal.pendingApproval;
  const asked = proposal.events.findLast(({ type }) => type === 'asked');
  return (
    <>
      <ProposalHeader proposal={proposal} role="reviewer" tab="analysis">
        {proposal.currentDocument.sample && (
          <>
            {' '}
            <Tag>Sample text</Tag>
          </>
        )}
      </ProposalHeader>
      <div className="desk">
        <div className="analysis-content">
          <div className="analysis-overview" id="analysis-overview">
            <ActionError error={run.error ?? command.error} />
            <AnalysisResult
              query={analysis}
              running={running}
              onRerun={rerun}
              barHasRerun={inBar}
              renderSource={source}
              facts={{
                state,
                stage: proposal.stage,
                documentOnly: proposal.documentOnly,
                contactName: proposal.contact.name,
                questionCount: proposal.questions.length,
                answerCount: proposal.answered?.answers.length ?? 0,
                askedAt: asked?.at,
              }}
            />
            {!hasScore &&
              !running &&
              (proposal.answered && proposal.stage !== 'asked' ? (
                <AnswersCard
                  name={proposal.contact.name}
                  {...proposal.answered}
                />
              ) : (
                (mayAsk || proposal.stage === 'asked') && (
                  <MissingFacts
                    id={QUESTIONS_FORM}
                    sent={
                      proposal.stage === 'asked' ? proposal.questions : null
                    }
                    sentWithFile={proposal.wantsFile}
                    onAsk={ask}
                  />
                )
              ))}
          </div>
          {analysis.data && !running && (
            <AnalysisDetails
              key={state.id}
              analysis={analysis.data}
              offer={briefOf(analysis.data.suggestedOffer)}
              renderSource={source}
              renderQuote={quote}
            />
          )}
        </div>
        <details
          className="analysis-document"
          open={pdfOpen}
          onToggle={(event) => setPdfOpen(event.currentTarget.open)}
        >
          <summary>
            Proposal PDF <Icon name="chevron-right" />
          </summary>
          <DocumentViewer
            session={session}
            versions={versions}
            answers={answers}
            target={target}
          />
        </details>
      </div>
      <DecisionBar
        proposal={proposal}
        tab="analysis"
        action={analysis.data?.action}
        form={mayAsk ? QUESTIONS_FORM : null}
        onRerun={rerun}
        rerunning={running}
      />
    </>
  );
}
