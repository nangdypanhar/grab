import { useNavigate, useSearchParams } from 'react-router';
import { ActionError, DemoNote } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths, usePageTitle } from '@/shared/lib/index.js';
import { SignIn, useDemoSignIn } from '@/features/identity/index.js';

/* Only an address of this site, and only of the role that has signed in */
const landing = (session, next) =>
  next?.startsWith(`/${session.role}/`) || next === `/${session.role}`
    ? next
    : paths[session.role].home;

export function SignInScreen() {
  usePageTitle('Sign in');
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const demo = useDemoSignIn();
  const next = params.get('next');
  const search = (view) =>
    `?${new URLSearchParams({ ...(view && { view }), ...(next && { next }) })}`;
  const enter = (session) => navigate(landing(session, next));
  const as = (role, text) => (
    <button
      className="link"
      type="button"
      onClick={() => demo.mutate(role, { onSuccess: enter })}
    >
      {text}
    </button>
  );
  return (
    <SignIn
      view={params.get('view') ?? ''}
      viewLink={search}
      onView={(view) => setParams(search(view).slice(1))}
      onDone={enter}
      demo={
        isMock ? { email: 'sari.vong@example.com', password: 'sample' } : null
      }
      note={
        isMock && (
          <>
            <DemoNote>
              Any password works. Sign in as{' '}
              {as('organizer', 'Sari Vong, organizer')} or{' '}
              {as('reviewer', 'Dara K., reviewer')}
            </DemoNote>
            <ActionError error={demo.error} />
          </>
        )
      }
    />
  );
}
