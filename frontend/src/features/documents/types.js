/**
 * A stored file. The record of a proposal keeps this description, the bytes stay in the file store.
 * @typedef {{ id: string, name: string, size: number }} StoredDocument
 * One version of the proposal PDF as the case lists it. sample: it has sample text and no file.
 * @typedef {StoredDocument & { version: number | null, at: string, sample?: boolean }} DocumentVersion
 */
export {};
