import { GRAB_CONFIG } from '../company-config/defaults.js';
import { checkOffer, sentTerms } from './policy.js';

const terms = (parts: Record<string, number>, extra = {}) => ({
  parts: Object.fromEntries(
    Object.entries(parts).map(([key, value]) => [key, { value, terms: ' x ' }]),
  ),
  duties: ['logo'],
  note: ' hi ',
  total: Object.values(parts).reduce((a, b) => a + b, 0),
  ...extra,
});
const cashAllowed = {
  ...GRAB_CONFIG,
  policy: {
    ...GRAB_CONFIG.policy,
    cash: {
      sendsEnabled: true,
      tiers: [{ minScore: 60, maxScore: 100, limit: 500 }],
    },
  },
};
const problems = (...args: Parameters<typeof checkOffer>) =>
  checkOffer(...args).problems.join(' ');

describe('offer policy', () => {
  it('lets in-kind terms through without a score', () => {
    expect(
      checkOffer(GRAB_CONFIG, terms({ ride: 100 }), null).problems,
    ).toEqual([]);
  });
  it('refuses forged totals, empty offers, unknown products and bad amounts', () => {
    expect(
      problems(GRAB_CONFIG, terms({ ride: 100 }, { total: 1 }), null),
    ).toContain('total');
    expect(problems(GRAB_CONFIG, terms({}), null)).toContain('at least one');
    expect(problems(GRAB_CONFIG, terms({ jet: 1 }), null)).toContain('product');
    expect(problems(GRAB_CONFIG, terms({ ride: 0 }), null)).toContain(
      'whole amount',
    );
    expect(problems(GRAB_CONFIG, terms({ ride: 1.5 }), null)).toContain(
      'whole amount',
    );
    expect(
      problems(
        GRAB_CONFIG,
        terms({ ride: 100 }, { duties: ['logo', 'logo'] }),
        null,
      ),
    ).toContain('duty');
  });
  it('holds cash until it is enabled and within the tier of the score', () => {
    expect(problems(GRAB_CONFIG, terms({ cash: 10 }), 100)).toContain(
      'Cash cannot be sent yet',
    );
    expect(problems(cashAllowed, terms({ cash: 500 }), 60)).toBe('');
    expect(problems(cashAllowed, terms({ cash: 501 }), 60)).toContain(
      'above your limit',
    );
    expect(problems(cashAllowed, terms({ cash: 1 }), null)).toContain(
      'above your limit',
    );
  });
  it('keeps the names and duty texts that were sent', () => {
    const sent = sentTerms(GRAB_CONFIG, terms({ ride: 100 }));
    expect(sent.note).toBe('hi');
    expect(sent.parts.ride.terms).toBe('x');
    expect(Object.keys(sent.labels!.products)).toEqual(['ride']);
    expect(Object.keys(sent.labels!.duties)).toEqual(['logo']);
  });
});
