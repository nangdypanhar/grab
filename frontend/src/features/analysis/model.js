/* The four criteria and their weights. They are starting weights, to be checked against real results */
export const CRITERIA = [
  ['Audience fit', 30],
  ['Mobility demand', 25],
  ['Measurable value', 20],
  ['Brand visibility', 25],
];

/* The one scale for a whole score and for the share of a criterion */
export const BANDS = [
  ['Low', 0],
  ['Fair', 40],
  ['Good', 60],
  ['Excellent', 80],
];
export const bandOf = (score, max = 100) =>
  BANDS.findLast(([, from]) => (score / max) * 100 >= from)[0];

/* The state of an analysis in words. A score of 0 is a score */
export function scoreText({ status, score }) {
  if (status === 'pending') return 'Not analyzed';
  return score == null ? 'No score' : `${score} ${bandOf(score)}`;
}

/* The passage behind an evidence key. Answers come from the case, so a quote is always what the organizer wrote */
export function evidenceFor(analysis, key, { answers, newestVersion }) {
  const answer = /^a(\d+)$/.exec(key);
  if (answer) {
    const text = answers[answer[1] - 1];
    return text
      ? { key, text, place: 'Answers', version: newestVersion, page: null }
      : null;
  }
  const passage = analysis.evidence[key];
  if (!passage) return null;
  const version = passage.version ?? 1;
  return {
    key,
    text: passage.text,
    page: passage.page,
    version,
    place: `Page\u00a0${passage.page}${version === newestVersion ? '' : `, version\u00a0${version}`}`,
  };
}

const WEAK = [
  'The audience does not fit',
  'Few guests need a ride',
  'The results cannot be counted',
  'Guests hardly see Grab',
];
/* Reasons to decline that follow from the analysis */
export function declineReasons(analysis) {
  return analysis
    ? WEAK.filter(
        (_, i) =>
          analysis.criteria[i].points != null &&
          analysis.criteria[i].points / CRITERIA[i][1] < 0.5,
      )
    : [];
}
