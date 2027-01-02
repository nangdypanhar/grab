import { ButtonLink, Tag, Track } from '@/shared/ui/index.js';
import { CRITERIA, bandOf, scoreText } from '../model.js';
import '../analysis.css';

const FIT_TAG = { Low: 'no', Fair: 'turn', Good: 'ok', Excellent: 'ok' };

export function AnalysisPreview({ state, result, loading, to }) {
  const { score, stale } = state;
  const band = score == null ? null : bandOf(score);
  const criteria = result?.criteria;
  const findings = result?.reasons
    .slice(0, 2)
    .map(({ claim }) => claim)
    .join('. ');

  return (
    <section
      className="card analysis-preview"
      aria-labelledby="summary-ai-evaluation"
    >
      <div className="card-head analysis-preview-head">
        <div>
          <h2 id="summary-ai-evaluation">AI evaluation</h2>
          <p className="muted">Weighted sponsorship fit</p>
        </div>
        {stale ? (
          <Tag kind="turn">Outdated</Tag>
        ) : (
          band && <Tag kind={FIT_TAG[band]}>{band} fit</Tag>
        )}
      </div>
      {band ? (
        <div className="analysis-preview-body">
          <div className="analysis-preview-insight" data-score-band={band}>
            <p
              className="analysis-preview-score"
              style={{ '--fit-score': `${score}%` }}
            >
              <span>
                <strong>{score}</strong>
                <span> / 100</span>
              </span>
            </p>
            {result?.verdict && (
              <div className="analysis-preview-finding">
                <b>{result.verdict}</b>
                {findings && <p>{findings}.</p>}
              </div>
            )}
          </div>
          {criteria ? (
            <ul
              className="analysis-preview-criteria"
              aria-label="Score breakdown"
            >
              {CRITERIA.map(([name, max], index) => {
                const { points } = criteria[index];
                const scored = points != null;
                const criterionBand = scored ? bandOf(points, max) : undefined;
                const watch =
                  criterionBand === 'Low' || criterionBand === 'Fair';
                return (
                  <li key={name} data-score-band={criterionBand}>
                    <div className="analysis-preview-criterion-name">
                      {name} {watch && <Tag kind="turn">Watch</Tag>}
                    </div>
                    <b>{scored ? `${points} / ${max}` : 'No score'}</b>
                    {scored ? (
                      <Track value={points} max={max} />
                    ) : (
                      <span className="track" aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted" role="status">
              {loading
                ? 'Loading score breakdown…'
                : 'Score breakdown unavailable'}
            </p>
          )}
        </div>
      ) : (
        <p className="muted analysis-preview-empty">{scoreText(state)}</p>
      )}
      <div className="analysis-preview-footer">
        {criteria && <span className="muted">{criteria.length} criteria</span>}
        <ButtonLink to={to} after="arrow-right">
          View Detail
        </ButtonLink>
      </div>
    </section>
  );
}
