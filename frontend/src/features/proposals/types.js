/**
 * One entry of a case. The stage, the thread, the offer and the notifications all follow from these entries.
 * @typedef {{ id: string, seq: number, commandId?: string, type: EventType, at: string, by: 'organizer' | 'reviewer',
 *   actor: { id: string, name: string }, documentId?: string, questions?: string[], wantsFile?: boolean, answers?: string[], text?: string,
 *   reasons?: string[], offer?: SentOffer, offerId?: string, analysisId?: string | null, score?: number | null, documentVersion?: number,
 *   basedOn?: number, n?: number, done?: boolean }} CaseEvent
 * @typedef {'sent' | 'asked' | 'replied' | 'message' | 'offer' | 'changes' | 'accepted' | 'declined' | 'task' | 'note' | 'approval' | 'analysis' | 'assign'} EventType
 *
 * The terms as the organizer saw them. A new offer gets a new version, an old one never changes.
 * @typedef {{ parts: Record<string, { value: number, terms: string }>, duties: string[], note: string, total: number }} OfferTerms
 * @typedef {OfferTerms & { id: string, version: number }} SentOffer
 *
 * status pending: never analyzed. missing: analyzed, but no score. scored: score may be 0. stale: something new arrived since.
 * evidenceSeq: seq of the newest answer or PDF. A run stores it as basedOn.
 * @typedef {{ status: 'pending' | 'missing' | 'scored', stale: boolean, id: string | null, score: number | null, at: string | null,
 *   documentVersion: number | null, evidenceSeq: number, withAnswers: boolean }} AnalysisState
 *
 * A proposal as a screen gets it. For organizers, analysis, pendingApproval, reviewer and private events are left out.
 * @typedef {{ id: string, ref: string, ownerId: string, name: string, org: string, contact: { name: string, email: string, phone: string },
 *   date: string, place: string, people: number | null, crowd: string, gives: [string, string][], cash: number, asks: [string, string][],
 *   budget: string, documentOnly: boolean, submittedAt: string, stage: Stage, updatedAt: string, events: CaseEvent[], documents: object[],
 *   currentDocument: object, questions: string[], askedId: string | null, wantsFile: boolean, answers: string[],
 *   answered: { questions: string[], answers: string[] } | null, offer: SentOffer | null, offers: SentOffer[],
 *   tasks: object[], analysis?: AnalysisState, pendingApproval?: object | null, reviewer?: { id: string, name: string } | null }} Proposal
 * @typedef {'new' | 'asked' | 'replied' | 'offer' | 'changes' | 'accepted' | 'declined'} Stage
 */
export {};
