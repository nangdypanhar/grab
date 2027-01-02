/**
 * The person who is signed in. The account owns proposals, the contact on a proposal only says whom to reach.
 * @typedef {{ accountId: string, role: 'organizer' | 'reviewer', name: string, org: string, email: string, phone: string,
 *   companyId?: string, permissions?: string[] }} Session
 * @typedef {{ id: string, role: 'organizer' | 'reviewer', name: string, org: string, email: string, phone: string,
 *   status: 'Active' | 'Invited' | 'No access', lastActive: string }} Account
 * lastActive is a day (2026-12-26), or '' for a person who was never here.
 * The list of people starts with the own account, then come reviewers, then organizers.
 */
export {};
