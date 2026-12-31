import { Outlet, useLocation, useParams } from 'react-router';
import { ButtonLink, EmptyCard, ReadState } from '@/shared/ui/index.js';
import {
  paths,
  usePageTitle,
  useProposalRealtime,
} from '@/shared/lib/index.js';
import { useProposal } from '@/features/proposals/index.js';
import { useUnreadTalk } from '@/features/notifications/index.js';
import { useSession } from '../session.js';

function Missing({ role }) {
  usePageTitle('Proposal not found');
  const back =
    role === 'reviewer' ? paths.reviewer.queue : paths.organizer.home;
  return (
    <EmptyCard
      icon="search"
      title="Proposal not found"
      level="h1"
      action={
        <ButtonLink kind="main" to={back}>
          Back to proposals
        </ButtonLink>
      }
    >
      It may have been removed, or it belongs to someone else
    </EmptyCard>
  );
}

/* Loads the proposal of the address. The screens below get { proposal, session, connection } */
export function CaseLayout() {
  const { id } = useParams();
  const session = useSession();
  const query = useProposal(session, id);
  const connection = useProposalRealtime(id);
  const isTalk = /\/discussion\/?$/.test(useLocation().pathname);
  const unread = useUnreadTalk(session, query.data?.events, isTalk);
  if (query.data === undefined)
    return <ReadState page="case" query={query} label="Loading the proposal" />;
  if (!query.data) return <Missing role={session.role} />;
  return (
    <Outlet
      key={id}
      context={{
        /* unread: for the number on the discussion tab */
        proposal: { ...query.data, unread },
        session,
        connection,
      }}
    />
  );
}
