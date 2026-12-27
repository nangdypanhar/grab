import { AppError } from '../../shared/api/errors.js';
import { createStore, tabSession } from '../../shared/lib/storage.js';
import { today } from '../../shared/lib/format.js';

const grab = (id, name, email, phone, lastActive) => ({
  id,
  role: 'reviewer',
  name,
  org: 'Grab',
  email,
  phone,
  status: 'Active',
  lastActive,
});
const organizer = (
  id,
  name,
  org,
  email,
  phone,
  lastActive,
  status = 'Active',
) => ({ id, role: 'organizer', name, org, email, phone, status, lastActive });

const store = createStore('identity', 1, () => ({
  accounts: [
    grab(
      'acc-dara',
      'Dara K.',
      'dara.k@example.com',
      '+855 12 000 200',
      '2026-12-26',
    ),
    grab(
      'acc-maly',
      'Maly S.',
      'maly.s@example.com',
      '+855 12 000 201',
      '2026-12-26',
    ),
    grab(
      'acc-rithy',
      'Rithy P.',
      'rithy.p@example.com',
      '+855 12 000 202',
      '2026-12-24',
    ),
    organizer(
      'acc-sari',
      'Sari Vong',
      'SE Asia Events Co.',
      'sari.vong@example.com',
      '+855 12 000 100',
      '2026-12-24',
    ),
    organizer(
      'acc-sophea',
      'Sophea M.',
      'Golden Rice Events',
      'hello@golden-rice-events.example',
      '+855 12 000 307',
      '2026-12-22',
    ),
    organizer(
      'acc-victor',
      'Victor L.',
      'Crown Events',
      'hello@crown-events.example',
      '+855 12 000 377',
      '2026-11-10',
      'No access',
    ),
  ],
}));
const DEMO = { organizer: 'acc-sari', reviewer: 'acc-dara' };

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const sessionOf = ({ id, role, name, org, email, phone }) => ({
  accountId: id,
  role,
  name,
  org,
  email,
  phone,
});
const asReviewer = (session) => {
  if (session?.role !== 'reviewer')
    throw new AppError('forbidden', 'Only reviewers can do this');
};
const emailTaken = (accounts, email, id) =>
  accounts.some((account) => account.id !== id && same(account.email, email));

export function getSession() {
  const account = store
    .read()
    .accounts.find((item) => item.id === tabSession.get());
  return account?.status === 'Active' ? sessionOf(account) : null;
}

function open(find) {
  const session = store.update(({ accounts }) => {
    const account = accounts.find(find);
    if (!account)
      throw new AppError('unknown', 'No account uses this email address');
    if (account.status === 'No access')
      throw new AppError(
        'no-access',
        'This account has no access. Ask Grab to give it back',
      );
    account.status = 'Active';
    account.lastActive = today();
    return sessionOf(account);
  });
  tabSession.set(session.accountId);
  return session;
}
/* A simulated sign-in: the password is neither checked nor kept */
export const signIn = ({ email }) =>
  open((account) => same(account.email, email));
export const signInAsDemo = (role) =>
  open((account) => account.id === DEMO[role]);
export const signOut = () => {
  tabSession.clear();
  return null;
};

export function createAccount({ name, org, email }) {
  const id = `acc-${crypto.randomUUID()}`;
  store.update(({ accounts }) => {
    if (emailTaken(accounts, email))
      throw new AppError('taken', 'An account already uses this email address');
    accounts.push(
      organizer(id, name.trim(), org.trim(), email.trim(), '', today()),
    );
  });
  return open((account) => account.id === id);
}

export function updateAccount(session, details) {
  return store.update(({ accounts }) => {
    const account = accounts.find((item) => item.id === session.accountId);
    if (emailTaken(accounts, details.email, account.id))
      throw new AppError(
        'taken',
        'Another account already uses this email address',
      );
    for (const key of ['name', 'org', 'email', 'phone'])
      if (key in details) account[key] = details[key].trim();
    return sessionOf(account);
  });
}

export function listPeople(session) {
  asReviewer(session);
  const { accounts } = store.read();
  const rank = (account) =>
    account.id === session.accountId ? 0 : account.role === 'reviewer' ? 1 : 2;
  return accounts.toSorted((a, b) => rank(a) - rank(b));
}

export function inviteReviewer(session, { name, email }) {
  asReviewer(session);
  store.update(({ accounts }) => {
    if (emailTaken(accounts, email))
      throw new AppError('taken', 'This person already has an account');
    accounts.push({
      ...grab(`acc-${crypto.randomUUID()}`, name.trim(), email.trim(), '', ''),
      status: 'Invited',
    });
  });
}

export function setAccess(session, { accountId, allowed }) {
  asReviewer(session);
  if (accountId === session.accountId)
    throw new AppError('forbidden', 'You cannot change your own access');
  store.update(({ accounts }) => {
    accounts.find((account) => account.id === accountId).status = allowed
      ? 'Active'
      : 'No access';
  });
}
