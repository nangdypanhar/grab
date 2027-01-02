import {
  Button,
  Notice,
  ReadState,
  Stages,
  WideTicket,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { day, many } from '@/shared/lib/index.js';
import { RUN_STEPS, useRunStep } from '../hooks/useAnalysis.js';
import { ScoreGauge } from './Score.jsx';

function Running() {
  const step = useRunStep();
  return (
    <WideTicket
      label="Analysis"
      stub={
        <div>
          <ScoreGauge score={null} />
        </div>
      }
    >
      <h2 className="lead">Running the analysis</h2>
      <Stages
        items={RUN_STEPS.map((label, i) => ({
          label,
          state: i < step ? 'done' : i === step ? 'mine' : '',
        }))}
      />
      <p className="sr" role="status">
        {RUN_STEPS[step]}
      </p>
    </WideTicket>
  );
}

function Origin({ state }) {
  if (!state.at) return null;
  return (
    <p className="muted">
      AI suggestion, you decide. Analyzed on {day(state.at)} from PDF
      version&nbsp;{state.documentVersion}
      {state.withAnswers && !state.stale ? ' and the answers' : ''}
    </p>
  );
}

/* Why there is no recommendation: [title, text] */
function noResult({
  state,
  documentOnly,
  stage,
  contactName,
  questionCount,
  answerCount,
  askedAt,
}) {
  if (state.stale)
    return [
      'The answers are here',
      `${contactName} ${answerCount ? `answered ${many(answerCount, 'question')}` : 'sent a new PDF'}. Run the analysis ${state.at ? 'again ' : ''}to get a score`,
    ];
  if (stage === 'asked')
    return [
      'Waiting for the organizer',
      `${many(questionCount, 'question')} sent on ${day(askedAt)}. You can run the analysis again when the answers arrive`,
    ];
  if (state.withAnswers)
    return [
      'Still no score',
      `${isMock ? 'The demo has no recorded result for a new PDF. ' : ''}Read the proposal and the answers, then decide`,
    ];
  if (documentOnly)
    return [
      'Ready for review',
      'Read the submitted proposal before requesting more information.',
    ];
  return [
    'Not enough information to score',
    'The PDF does not say how many people come, who they are, or what Grab gets',
  ];
}

/* The recommendation and the score, or why there is none yet. facts: what the case knows. quote draws the link to a passage */
export function AnalysisResult({
  query,
  facts,
  running,
  onRerun,
  barHasRerun,
  renderSource,
}) {
  const { state } = facts;
  if (running) return <Running />;
  if (state.score == null) {
    const [title, text] = noResult(facts);
    return (
      <WideTicket
        label="Analysis"
        stub={
          <div>
            <ScoreGauge score={null} />
            {state.stale && (
              <Button kind="white" onClick={onRerun}>
                {state.at ? 'Run the analysis again' : 'Run the analysis'}
              </Button>
            )}
          </div>
        }
      >
        <h2 className="lead" tabIndex={-1} data-result>
          {title}
        </h2>
        <p className="say">{text}</p>
        <Origin state={state} />
      </WideTicket>
    );
  }
  if (!query.data)
    return <ReadState query={query} label="Loading the analysis" />;
  const { verdict, reasons } = query.data;
  return (
    <>
      {state.stale && (
        <Notice icon="refresh-cw" title="New answers arrived">
          This analysis does not know them yet
          {!barHasRerun && (
            <>
              .{' '}
              <button className="link" type="button" onClick={onRerun}>
                Run the analysis again
              </button>
            </>
          )}
        </Notice>
      )}
      <WideTicket
        label="Recommendation"
        stub={
          <div>
            <ScoreGauge score={state.score} />
          </div>
        }
      >
        <h2 className="lead" tabIndex={-1} data-result>
          {verdict}
        </h2>
        <ul className="reasons">
          {reasons.map(({ claim, evidence }) => (
            <li key={claim}>
              <b>{claim}</b>
              {renderSource(evidence, false)}
            </li>
          ))}
        </ul>
        <Origin state={state} />
      </WideTicket>
    </>
  );
}
