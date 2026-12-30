import { useNavigate, useRouteError } from 'react-router';
import {
  ActionError,
  Button,
  ButtonLink,
  DemoNote,
  EmptyCard,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths, usePageTitle } from '@/shared/lib/index.js';
import { useDemoSignIn, useSignOut } from '@/features/identity/index.js';

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <EmptyCard
      icon="search"
      title="Page not found"
      level="h1"
      action={
        <ButtonLink kind="main" to={paths.start}>
          Go to the start
        </ButtonLink>
      }
    >
      Check the address, or start again
    </EmptyCard>
  );
}

export function RouteError() {
  const error = useRouteError();
  usePageTitle('Something went wrong');
  return (
    <main id="main">
      <EmptyCard
        icon="circle-alert"
        title="Something went wrong"
        level="h1"
        action={
          <Button kind="main" onClick={() => location.reload()}>
            Reload the page
          </Button>
        }
      >
        This page could not be shown. Your saved work is still there
      </EmptyCard>
      {import.meta.env.DEV && <pre>{String(error?.stack ?? error)}</pre>}
    </main>
  );
}

/* A link for the other role. The page stays closed until the person signs in with that role */
export function WrongRole({ role, session }) {
  usePageTitle('No access');
  const navigate = useNavigate();
  const signOut = useSignOut();
  const demo = useDemoSignIn();
  return (
    <main id="main">
      <EmptyCard
        icon="lock"
        title={`This page is for ${role}s`}
        level="h1"
        action={
          <ButtonLink kind="main" to={paths[session.role].home}>
            Back to my pages
          </ButtonLink>
        }
      >
        You are signed in as {session.name}, {session.role}
      </EmptyCard>
      {isMock ? (
        <DemoNote>
          <button
            className="link"
            type="button"
            onClick={() => demo.mutate(role)}
          >
            Switch to{' '}
            {role === 'reviewer' ? 'Dara K., reviewer' : 'Sari Vong, organizer'}
          </button>
        </DemoNote>
      ) : (
        <p>
          <Button
            onClick={() =>
              signOut.mutate(undefined, {
                onSuccess: () => navigate(paths.signIn),
              })
            }
          >
            Sign in with another account
          </Button>
        </p>
      )}
      <ActionError error={demo.error} />
    </main>
  );
}
