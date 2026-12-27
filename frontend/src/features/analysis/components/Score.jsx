import { Track } from '@/shared/ui/index.js';
import { bandOf, scoreText } from '../model.js';
import '../analysis.css';

/* The score in a list. Not analyzed, no score and outdated each say so in words */
export function ScoreCell({ analysis }) {
  const { score, stale } = analysis;
  const outdated = stale && <span className="muted outdated">Outdated</span>;
  if (score == null)
    return <span className="muted">{scoreText(analysis)}</span>;
  const band = bandOf(score);
  return (
    <span className="points" data-score-band={band}>
      <b>{score}</b> {band} {outdated}
      <Track value={score} max={100} />
    </span>
  );
}

const ARC = 'M18 138a120 120 0 0 1 240 0';
/* A striped ring means that there is no score. A score of 0 has a band and an empty ring */
export function ScoreGauge({ score }) {
  const band = score == null ? undefined : bandOf(score);
  return (
    <>
      <h3>AI score</h3>
      <div className="gauge" data-score-band={band}>
        <svg
          viewBox="0 0 276 154"
          fill="none"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path className="g-track" d={ARC} />
          {score > 0 && (
            <path
              className="g-fill"
              pathLength="100"
              d={ARC}
              strokeDasharray={`${score} 200`}
            />
          )}
          {!band && (
            <>
              <pattern
                id="hatch"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(-45)"
              >
                <path d="M0 5h10" />
              </pattern>
              <path className="g-none" d={ARC} />
            </>
          )}
        </svg>
        <p className="gauge-text">
          {band ? (
            <>
              <b className="num">{score}</b>
              <span className="sr">of 100, </span>
              {band}
            </>
          ) : (
            <b className="big-name">No score</b>
          )}
        </p>
      </div>
    </>
  );
}
