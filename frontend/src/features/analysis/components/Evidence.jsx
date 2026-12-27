import '../analysis.css';

/* The page of a claim, with its words when withText is set. Choosing it opens the passage in the PDF */
export function EvidenceSource({ evidence, active, onOpen, withText }) {
  if (!evidence) return null;
  return (
    <button
      type="button"
      className="src"
      aria-pressed={active}
      onClick={() => onOpen(evidence)}
    >
      {withText && `“${evidence.text}” `}
      <span>{evidence.place}</span>
    </button>
  );
}

export function EvidenceQuote({ evidence, active, onOpen }) {
  if (!evidence)
    return (
      <span className="muted">
        This answer is no longer part of the proposal
      </span>
    );
  return (
    <button
      type="button"
      className="quote"
      aria-pressed={active}
      onClick={() => onOpen(evidence)}
    >
      <span>{evidence.text}</span>
      <small>{evidence.place}</small>
    </button>
  );
}
