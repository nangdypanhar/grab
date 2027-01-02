import { paths } from '../../shared/lib/paths.js';

/* The view of the table that a proposal was opened from. The link back returns to its filters and its page.
   A proposal that was opened from somewhere else goes back to the plain table */
let opened = { id: null, search: '' };

export const openedFrom = (id, search) => {
  opened = { id, search };
};
export const tableOf = (role, id) =>
  (role === 'reviewer' ? paths.reviewer.queue : paths.organizer.home) +
  (opened.id === id ? opened.search : '');
