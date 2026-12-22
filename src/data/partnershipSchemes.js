// Partnership scheme rules — the single source of truth for what an offer can include
// and what counts as a "special case" (outside the standard schemes).
// Documented for non-developers in docs/partnership-schemes.md; keep both in sync.

// Partnership levels by AI score, with the cash contribution allowed within the standard scheme.
export const PARTNERSHIP_LEVELS = [
  { level: 'Premium', minScore: 75, cashCap: 5000 },
  { level: 'Standard', minScore: 55, cashCap: 3000 },
  { level: 'Basic', minScore: 0, cashCap: 0 },
];

// Requested budget above this needs leadership approval.
export const BUDGET_APPROVAL_LIMIT = 50000;

export function levelForScore(score = 0) {
  return PARTNERSHIP_LEVELS.find(l => score >= l.minScore);
}

// Cash amount asked for in "What they want from Grab" (e.g. "$3,000 funding"); 0 if none.
export function requestedCash(event) {
  const asks = event.whatGrabGets || '';
  const wantsCash = /cash/i.test(event.sponsorshipType || '') || /fund|cash/i.test(asks);
  if (!wantsCash) return 0;
  const m = asks.match(/\$\s?([\d,]+)/);
  return m ? parseInt(m[1].replace(/,/g, ''), 10) : 0;
}

// Requests no standard scheme covers. Each rule: pattern on the organizer's ask → special case.
export const SPECIAL_CASE_RULES = [
  {
    match: /merchandise|\bmerch\b/i,
    title: 'Co-branded merchandise',
    why: 'Needs brand-team sign-off and a production budget outside promo schemes.',
    suggestion: 'Confirm quantity and cost; route to the brand team for approval.',
  },
  {
    match: /recruit/i,
    title: 'Recruitment booth',
    why: 'Talent acquisition is owned by HR, not the partnerships budget.',
    suggestion: 'Loop in the HR/recruitment team to decide whether they want to attend.',
  },
  {
    match: /training|facility|refreshment|catering|starter kit/i,
    title: 'Venue, training or catering support',
    why: 'Operational costs are not part of any promo scheme.',
    suggestion: 'Agree a fixed cap, or decline and offer vouchers instead.',
  },
  {
    match: /logistic/i,
    title: 'Logistics support',
    why: 'Physical logistics are outside promo schemes; GrabExpress credits only partly cover it.',
    suggestion: 'Offer GrabExpress credits as a substitute, or quote separately.',
  },
  {
    match: /vendor partnership|merchant (onboarding|partnership)/i,
    title: 'Merchant / vendor partnerships',
    why: 'Merchant onboarding is handled by the merchant team, not through event promos.',
    suggestion: 'Introduce the organizer to the merchant team and keep it out of this offer.',
  },
];

export function detectSpecialCases(event) {
  const cases = [];
  const { cashCap } = levelForScore(event.aiScore);
  const cash = requestedCash(event);
  const asksCash = cash > 0 || /cash/i.test(event.sponsorshipType || '');

  // Cash is in-scheme up to the score's cash limit; anything above (or any cash when the limit is 0) is a special case.
  if (asksCash && (cash === 0 ? cashCap === 0 : cash > cashCap)) {
    cases.push({
      title: cash ? `Cash funding of $${cash.toLocaleString()} requested` : 'Cash sponsorship requested',
      why: cashCap > 0
        ? `Grab usually gives up to $${cashCap.toLocaleString()} cash for an event like this. The request is above that and needs budget-owner approval.`
        : 'At this score Grab would not normally give cash. Any cash contribution needs budget-owner approval.',
      suggestion: cashCap > 0
        ? `Offer $${cashCap.toLocaleString()} within the standard scheme, tied to deliverables (logo placement, social posts); escalate the remaining $${(cash - cashCap).toLocaleString()} only if the event justifies it.`
        : 'Offer in-kind value (vouchers, in-app placement) instead of cash.',
    });
  }

  const asks = event.whatGrabGets || '';
  SPECIAL_CASE_RULES.forEach(rule => {
    if (rule.match.test(asks)) cases.push({ title: rule.title, why: rule.why, suggestion: rule.suggestion });
  });

  const budgetTop = parseInt((event.eventBudget || '').split('-').pop().replace(/[^\d]/g, ''), 10) || 0;
  if (budgetTop >= BUDGET_APPROVAL_LIMIT) {
    cases.push({
      title: 'Budget above standard limit',
      why: `Requested budget (${event.eventBudget}) is at or above the $${BUDGET_APPROVAL_LIMIT.toLocaleString()} partnership limit.`,
      suggestion: 'Needs leadership approval before an offer can be sent.',
    });
  }
  return cases;
}
