/**
 * The person who is signed in. The account owns proposals, the contact on a proposal only says whom to reach.
 * @typedef {{ accountId: string, role: 'organizer' | 'reviewer', name: string, org: string, email: string, phone: string }} Session
 * @typedef {{ id: string, role: 'organizer' | 'reviewer', name: string, org: string, email: string, phone: string,
 *   status: 'Active' | 'Invited' | 'No access', lastActive: string }} Account
 */
export {};
