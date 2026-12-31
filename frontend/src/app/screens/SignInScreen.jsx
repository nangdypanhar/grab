import { useNavigate, useSearchParams } from 'react-router';
import { ActionError, Button, DemoNote } from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { paths, usePageTitle } from '@/shared/lib/index.js';
import { SignIn, useDemoSignIn, useSignIn } from '@/features/identity/index.js';

/* Shortcuts into the seeded accounts, for `npm run dev` only: a build has no DEV.
   The password stays in the ignored .env.development.local */
const devPassword = import.meta.env.DEV && import.meta.env.VITE_DEV_PASSWORD;
const DEV_ACCOUNTS = [
  ['dara.k@example.com', 'Dara K., admin'],
  ['maly.s@example.com', 'Maly S., reviewer'],
  ['sari.vong@example.com', 'Sari Vong, organizer'],
];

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
  const dev = useSignIn();
  const next = params.get('next');
  const search = (view) =>
    `?${new URLSearchParams({ ...(view && { view }), ...(next && { next }) })}`;
  const enter = (session) =>
    navigate(landing(session, next), { viewTransition: true });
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
        isMock ? (
          <>
            <DemoNote>
              Any password works. Sign in as{' '}
              {as('organizer', 'Sari Vong, organizer')} or{' '}
              {as('reviewer', 'Dara K., reviewer')}
            </DemoNote>
            <ActionError error={demo.error} />
          </>
        ) : (
          devPassword && (
            <>
              <p className="muted">Development accounts</p>
              <div className="specs">
                {DEV_ACCOUNTS.map(([email, name]) => (
                  <Button
                    key={email}
                    disabled={dev.isPending}
                    onClick={() =>
                      dev.mutate(
                        { email, password: devPassword },
                        { onSuccess: enter },
                      )
                    }
                  >
                    {name}
                  </Button>
                ))}
              </div>
              <ActionError error={dev.error} />
            </>
          )
        )
      }
    />
  );
}
