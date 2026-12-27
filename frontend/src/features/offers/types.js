/**
 * The terms of an offer. total is the sum of the parts. A sent offer is stored by the case with an id and a version.
 * @typedef {'cash' | 'ride' | 'food' | 'express' | 'app'} PartKey
 * @typedef {{ parts: Partial<Record<PartKey, { value: number, terms: string }>>, duties: string[], note: string, total: number }} OfferTerms
 * @typedef {{ parts: OfferTerms['parts'], duties: string[], note: string }} OfferDraft
 */
export {};
