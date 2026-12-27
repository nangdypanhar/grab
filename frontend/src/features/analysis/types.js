/**
 * A finished analysis. An evidence key such as "who" or "a2" names a passage. "a2" is the second answer of the organizer.
 * points is null when the PDF holds no evidence. 0 is a score.
 * @typedef {{ id: string, score: number, action: 'offer' | 'counter' | 'decline', verdict: string,
 *   reasons: { claim: string, evidence: string }[], risks: { claim: string, evidence: string }[],
 *   criteria: { points: number | null, why: string, evidence: string[], gap: string, assumption: string }[],
 *   suggestedOffer: { parts: Record<string, { value: number, terms: string }>, duties: string[], note: string }, assumption: string,
 *   requests: { request: string, answer: string }[], askFor: string[], evidence: Record<string, { text: string, page: number, version?: number }> }} Analysis
 */
export {};
