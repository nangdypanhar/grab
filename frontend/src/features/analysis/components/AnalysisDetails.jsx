import { useId, useRef, useState } from 'react';
import { Icon, Track } from '@/shared/ui/index.js';
import { usd } from '@/shared/lib/index.js';
import { CRITERIA, bandOf } from '../model.js';

function Criterion({ index, criterion, open, onToggle, panelId }) {
  const [name, max] = CRITERIA[index];
  const { points } = criterion;
  const scored = points != null;
  return (
    <button
      type="button"
      className="criterion-option"
      aria-expanded={open}
      aria-controls={panelId}
      data-score-band={scored ? bandOf(points, max) : undefined}
      onClick={onToggle}
    >
      <span className="criterion-name">{name}</span>
      <span className="criterion-points">
        {scored ? (
          <>
            <b>{points}</b> <span>of {max}</span>
            <span className="sr">, {bandOf(points, max)}</span>
          </>
        ) : (
          'No score'
        )}
      </span>
      {scored ? (
        <Track value={points} max={max} />
      ) : (
        <span className="track" aria-hidden="true" />
      )}
    </button>
  );
}

function Scores({ criteria, renderQuote }) {
  const [open, setOpen] = useState(null);
  const id = useId();
  const chosen = criteria[open];
  return (
    <>
      <h2>Score by criterion</h2>
      <div className="criteria">
        {criteria.map((criterion, i) => (
          <Criterion
            key={CRITERIA[i][0]}
            index={i}
            criterion={criterion}
            open={open === i}
            panelId={id}
            onToggle={() => setOpen(open === i ? null : i)}
          />
        ))}
      </div>
      <section className="criterion-body" id={id} hidden={!chosen}>
        {chosen && (
          <>
            <h3>{CRITERIA[open][0]}</h3>
            <p>{chosen.why}</p>
            {chosen.evidence.length > 0 && (
              <ul className="criterion-evidence" aria-label="PDF evidence">
                {chosen.evidence.map((key) => (
                  <li key={key}>{renderQuote(key)}</li>
                ))}
              </ul>
            )}
            {(chosen.gap || chosen.assumption) && (
              <dl className="criterion-notes">
                {chosen.gap && (
                  <div className="criterion-gap">
                    <dt>Missing evidence</dt>
                    <dd>{chosen.gap}</dd>
                  </div>
                )}
                {chosen.assumption && (
                  <div>
                    <dt>Assumption</dt>
                    <dd>{chosen.assumption}</dd>
                  </div>
                )}
              </dl>
            )}
          </>
        )}
      </section>
    </>
  );
}

function Risks({ risks, renderSource }) {
  return (
    <>
      <h2>Risks to check</h2>
      {risks.length ? (
        <ul className="risks">
          {risks.map(({ claim, evidence }) => (
            <li key={claim}>
              <Icon name="triangle-alert" />
              <div>
                <b>{claim}</b>
                {renderSource(evidence, true)}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No risks flagged.</p>
      )}
    </>
  );
}

const Fold = ({ name, value, children }) => (
  <details className="fold" name="suggested-offer">
    <summary>
      <b>{name}</b>
      <span>{value}</span>
      <Icon name="chevron-right" />
    </summary>
    {children}
  </details>
);

/* offer: { total, rows: [name, value][] }, worked out by the offers feature */
function SuggestedOffer({ analysis, offer }) {
  return (
    <>
      <Fold name="What Grab gives" value={usd(offer.total)}>
        <dl className="sums">
          {offer.rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{usd(value)}</dd>
            </div>
          ))}
        </dl>
        {analysis.assumption && (
          <p className="missing">
            <b>Assumed</b> {analysis.assumption}
          </p>
        )}
      </Fold>
      <Fold name="Answers to their requests" value={analysis.requests.length}>
        <dl className="sums">
          {analysis.requests.map(({ request, answer }) => (
            <div key={request}>
              <dt>{request}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </Fold>
      <Fold name="What to ask in return" value={analysis.askFor.length}>
        <ul className="bullets">
          {analysis.askFor.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </Fold>
    </>
  );
}

const TABS = [
  ['scores', 'Score breakdown'],
  ['risks', 'Risks'],
  ['offer', 'Suggested offer'],
];

/* Hidden panels stay in the page, so an open criterion is still open when the reader comes back */
export function AnalysisDetails({
  analysis,
  offer,
  renderSource,
  renderQuote,
}) {
  const [active, setActive] = useState('scores');
  const list = useRef(null);
  const panels = {
    scores: <Scores criteria={analysis.criteria} renderQuote={renderQuote} />,
    risks: <Risks risks={analysis.risks} renderSource={renderSource} />,
    offer: <SuggestedOffer analysis={analysis} offer={offer} />,
  };
  const move = (event) => {
    const at = TABS.findIndex(([key]) => key === active);
    const next = {
      ArrowLeft: (at + TABS.length - 1) % TABS.length,
      ArrowRight: (at + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(TABS[next][0]);
    list.current.children[next].focus();
  };
  return (
    <section className="card analysis-details">
      <div
        ref={list}
        className="analysis-subtabs"
        role="tablist"
        aria-label="Analysis details"
        onKeyDown={move}
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`analysis-tab-${key}`}
            aria-controls={`analysis-detail-${key}`}
            aria-selected={active === key}
            tabIndex={active === key ? 0 : -1}
            onClick={() => setActive(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {TABS.map(([key]) => (
        <div
          key={key}
          className={`analysis-tab-panel${key === 'scores' ? ' scorecard' : ''}`}
          role="tabpanel"
          id={`analysis-detail-${key}`}
          aria-labelledby={`analysis-tab-${key}`}
          tabIndex={0}
          hidden={active !== key}
        >
          {panels[key]}
        </div>
      ))}
    </section>
  );
}
