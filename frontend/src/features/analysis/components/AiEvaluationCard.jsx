import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ActionError,
  Button,
  Card,
  Icon,
  Loading,
  Tag,
} from '@/shared/ui/index.js';
import { retryAiEvaluation } from '../api.js';
import { useAiEvaluation } from '../hooks/useAnalysis.js';
import '../analysis.css';

const STEPS = [
  { icon: 'file-text', label: 'Reading document' },
  { icon: 'search', label: 'Extracting info' },
  { icon: 'sparkles', label: 'AI scoring' },
];

function LoadingSteps() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
      4000,
    );
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ai-loading">
      <div className="ai-loading-header">
        <h2 className="ai-loading-title">
          <Icon name="sparkles" /> AI Evaluation
        </h2>
        <div className="ai-loading-orb">
          <Icon name="sparkles" />
        </div>
        <div className="ai-loading-text">
          <p>Analyzing proposal</p>
          <span>This may take a minute or two</span>
        </div>
      </div>
      <div className="ai-stepper">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : '';
          return (
            <div key={s.label} className={`ai-step ${state}`}>
              <span className="ai-step-dot">
                {i < step ? <Icon name="check" /> : <Icon name={s.icon} />}
              </span>
              <span className="ai-step-label">{s.label}</span>
            </div>
          );
        })}
      </div>
      <div className="ai-skeleton">
        <div className="ai-skeleton-row" />
        <div className="ai-skeleton-row" />
        <div className="ai-skeleton-row" />
      </div>
    </div>
  );
}

function PartialInfo({ information }) {
  const fields = information?.extracted_information;
  if (!fields || typeof fields !== 'object') return null;
  const entries = Object.entries(fields).filter(([, v]) => v && v !== 'N/A');
  if (!entries.length) return null;
  return (
    <>
      <h3 className="ai-partial-title">Extracted so far</h3>
      <dl className="ai-partial-list">
        {entries.slice(0, 6).map(([k, v]) => (
          <div key={k}>
            <dt>{k.replace(/_/g, ' ')}</dt>
            <dd>{typeof v === 'string' ? v : JSON.stringify(v)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const kindOf = (rec) =>
  rec === 'recommended'
    ? 'success'
    : rec === 'needs_revision'
      ? 'warning'
      : 'danger';

const labelOf = (rec) =>
  rec === 'recommended'
    ? 'Recommended'
    : rec === 'needs_revision'
      ? 'Needs revision'
      : 'Not recommended';

const COLOR = {
  success: 'var(--success-text)',
  warning: 'var(--warning-text)',
  danger: 'var(--danger)',
};

const pctKind = (pct) =>
  pct >= 75 ? 'success' : pct >= 50 ? 'warning' : 'danger';

function ScoreRing({ score, kind }) {
  const r = 32;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="ai-ring-wrap">
      <svg className="ai-ring" viewBox="0 0 76 76">
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="var(--sunken)"
          strokeWidth="6"
        />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke={COLOR[kind]}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 38 38)"
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="ai-ring-label">
        <b className={`ai-ring-num ai-score-${kind}`}>{score}</b>
        <span className="muted">/ 100</span>
      </div>
    </div>
  );
}

function CriterionRow({ criterion }) {
  const [open, setOpen] = useState(false);
  const pct = criterion.checks_total
    ? Math.round((criterion.checks_met / criterion.checks_total) * 100)
    : 0;
  const kind = pctKind(pct);
  const checks = criterion.checks ?? [];
  return (
    <div className={`ai-row-wrap${open ? ' ai-row-open' : ''}`}>
      <button className="ai-row" type="button" onClick={() => setOpen(!open)}>
        <span className={`ai-dot ai-dot-${kind}`} />
        <span className="ai-row-name">{criterion.name}</span>
        <span className="ai-row-val muted">
          {criterion.checks_met}/{criterion.checks_total}
        </span>
        <Icon name="chevron-down" />
      </button>
      {checks.length > 0 && (
        <div className={`ai-checks${open ? ' ai-checks-open' : ''}`}>
          <div className="ai-checks-inner">
            {checks.map((ck, i) => (
              <div
                key={i}
                className={`ai-check ${ck.met ? 'ai-check-pass' : 'ai-check-fail'}`}
              >
                <Icon name={ck.met ? 'circle-check' : 'circle-x'} />
                <span className="ai-check-text">
                  {!ck.met && ck.improvement ? ck.improvement : ck.check}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const CardTitle = () => (
  <div className="ai-header">
    <h2 className="ai-title">
      <Icon name="sparkles" /> AI Evaluation
    </h2>
  </div>
);

function EvaluationResult({ data }) {
  const { evaluation, information } = data;
  if (!evaluation) return null;
  const kind = kindOf(evaluation.recommendation);
  const missing = information?.validation?.missing_fields ?? [];
  return (
    <div className="ai-result">
      <CardTitle />
      <div className="ai-layout">
        <div className="ai-score-col">
          <ScoreRing score={evaluation.overall_score} kind={kind} />
          <Tag kind={kind}>{labelOf(evaluation.recommendation)}</Tag>
        </div>
        <div className="ai-list-col">
          {evaluation.criteria?.map((c) => (
            <CriterionRow key={c.id} criterion={c} />
          ))}
          {missing.length > 0 && (
            <div className="ai-missing">
              <span className="ai-missing-label">Missing</span>
              {missing.map((f) => (
                <span key={f} className="ai-missing-tag">
                  {f.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* analysisId: the recorded result to show in the demo. Live finds its own by the proposal */
export function AiEvaluationCard({ proposalId, analysisId }) {
  const query = useAiEvaluation(proposalId, analysisId);
  const queryClient = useQueryClient();
  const retry = useMutation({
    mutationFn: () => retryAiEvaluation(proposalId),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['ai-evaluation', proposalId],
      }),
  });

  const { data } = query;
  const run = (label) => (
    <>
      <ActionError error={retry.error} />
      <Button
        icon="refresh-cw"
        loading={retry.isPending}
        onClick={() => retry.mutate()}
      >
        {label}
      </Button>
    </>
  );

  if (query.isLoading)
    return (
      <Card>
        <Loading label="Loading the AI evaluation" />
      </Card>
    );
  if (query.isError && !data)
    return (
      <Card>
        <div className="ai-result">
          <CardTitle />
          <ActionError error={query.error} />
          <Button
            icon="refresh-cw"
            loading={query.isFetching}
            onClick={() => query.refetch()}
          >
            Try again
          </Button>
        </div>
      </Card>
    );
  if (!data)
    return (
      <Card>
        <div className="ai-result">
          <CardTitle />
          <p>This proposal has not been evaluated yet.</p>
          {run('Run AI evaluation')}
        </div>
      </Card>
    );
  return (
    <Card>
      {data.status === 'processing' && (
        <>
          <LoadingSteps />
          {data.information && (
            <div className="ai-partial">
              <PartialInfo information={data.information} />
            </div>
          )}
        </>
      )}
      {data.status === 'failed' && (
        <div className="ai-result">
          <CardTitle />
          <p className="error">
            <Icon name="circle-alert" /> {data.error || 'Evaluation failed'}
          </p>
          {run('Retry')}
        </div>
      )}
      {data.status === 'completed' && <EvaluationResult data={data} />}
    </Card>
  );
}
