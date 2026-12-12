// AI scoring criteria and their weights (max points; they add up to 100).
// These are STARTING weights: validate them against past partnership outcomes
// before treating them as Grab's formal scoring model.
export const SCORING_CRITERIA = [
  { key: 'audienceFit', label: 'Audience fit', max: 30, desc: "How closely the event audience matches Grab's target users." },
  { key: 'mobilityDemand', label: 'Mobility demand', max: 25, desc: 'How likely the event is to drive rides and deliveries: attendees travelling to and from the venue, food orders on site.' },
  { key: 'measurableValue', label: 'Measurable value', max: 20, desc: 'How easily results can be tracked, e.g. promo-code redemptions, app sign-ups and attendance data.' },
  { key: 'brandVisibility', label: 'Brand visibility', max: 25, desc: 'Quality and quantity of logo placement, digital mentions and on-site brand exposure.' },
];

export const SCORING_NOTE = 'Starting weights, to be validated against past partnership outcomes.';
