/* Every address of the portal. The route table and the links of all features use the same list */
const caseTab =
  (base) =>
  (id, tab = '', query = '') =>
    `${base}/${encodeURIComponent(id)}${tab ? `/${tab}` : ''}${query}`;

export const paths = {
  start: '/',
  signIn: '/sign-in',
  organizer: {
    home: '/organizer/proposals',
    newProposal: '/organizer/proposals/new',
    proposal: caseTab('/organizer/proposals'),
    account: '/organizer/account',
    howItWorks: '/organizer/how-it-works',
  },
  reviewer: {
    home: '/reviewer',
    queue: '/reviewer/proposals',
    proposal: caseTab('/reviewer/proposals'),
    account: '/reviewer/account',
    people: '/reviewer/people',
    help: '/reviewer/help',
  },
};
export const stageQuery = (...stages) => `?stage=${stages.join(',')}`;
