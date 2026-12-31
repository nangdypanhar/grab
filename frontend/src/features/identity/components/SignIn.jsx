import { Link } from 'react-router';
import {
  ActionError,
  Button,
  ButtonLink,
  Field,
  Form,
  Stages,
} from '@/shared/ui/index.js';
import { paths } from '@/shared/lib/index.js';
import {
  useCreateAccount,
  usePasswordLink,
  useSignIn,
} from '../hooks/useSession.js';
import '../identity.css';

const read = (data) =>
  Object.fromEntries([...data].map(([key, value]) => [key, value]));

function SignInForm({ viewLink, demo, onDone }) {
  const signIn = useSignIn();
  /* Still busy while the page fades into the app */
  const busy = signIn.isPending || signIn.isSuccess;
  return (
    <>
      <h1>Sign in</h1>
      <Form
        onSubmit={(data) =>
          !signIn.isPending && signIn.mutate(read(data), { onSuccess: onDone })
        }
      >
        <Field
          id="email"
          label="Email"
          type="email"
          defaultValue={demo?.email}
          error="Enter your email address"
          autoComplete="username"
        />
        <Field
          id="password"
          label="Password"
          type="password"
          defaultValue={demo?.password}
          error="Enter your password"
          autoComplete="current-password"
        />
        <p className="door-forgot">
          <Link className="link" to={viewLink('forgot')}>
            Forgot password?
          </Link>
        </p>
        <ActionError error={signIn.error} />
        <Button kind="main" type="submit" loading={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </Form>
      <div className="door-divider">
        <span>or</span>
      </div>
      <p className="door-create">
        Don't have an account?{' '}
        <Link className="link" to={viewLink('create')}>
          Sign up
        </Link>
      </p>
    </>
  );
}

function ForgotForm({ viewLink, onView }) {
  const send = usePasswordLink();
  return (
    <>
      <h1>Reset your password</h1>
      <p className="muted">We send you a link to choose a new one</p>
      <Form
        onSubmit={(data) =>
          send.mutate(data.get('email'), { onSuccess: () => onView('sent') })
        }
      >
        <Field
          id="email"
          label="Email"
          type="email"
          error="Enter your email address"
          autoComplete="username"
        />
        <ActionError error={send.error} />
        <Button kind="main" type="submit" loading={send.isPending}>
          {send.isPending ? 'Sending…' : 'Send link'}
        </Button>
      </Form>
      <p>
        <Link className="link" to={viewLink('')}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

function CreateForm({ viewLink, onDone }) {
  const create = useCreateAccount();
  const busy = create.isPending || create.isSuccess;
  return (
    <>
      <h1>Create an account</h1>
      <p className="muted">
        For event organizers. Reviewers get an invitation from Grab
      </p>
      <Form
        onSubmit={(data) =>
          !create.isPending && create.mutate(read(data), { onSuccess: onDone })
        }
      >
        <Field
          id="name"
          label="Full name"
          error="Enter your name"
          autoComplete="name"
          maxLength={60}
        />
        <Field
          id="org"
          label="Organization"
          error="Enter the name of your organization"
          autoComplete="organization"
          maxLength={60}
        />
        <Field
          id="email"
          label="Email"
          type="email"
          error="Enter your email address"
          autoComplete="email"
        />
        <Field
          id="password"
          label="Password"
          type="password"
          error="Enter a password with at least 8 characters"
          hint="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
        />
        <ActionError error={create.error} />
        <Button kind="main" type="submit" loading={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </Button>
      </Form>
      <p>
        <Link className="link" to={viewLink('')}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

/* view: '', forgot, sent or create. note is the place for the demo role switch */
export function SignIn({ view, viewLink, onView, onDone, demo, note }) {
  const forms = {
    forgot: <ForgotForm viewLink={viewLink} onView={onView} />,
    sent: (
      <>
        <h1>Check your email</h1>
        <p className="muted">
          If an account uses this address, a link is on its way
        </p>
        <ButtonLink kind="main" to={viewLink('')}>
          Back to sign in
        </ButtonLink>
      </>
    ),
    create: <CreateForm viewLink={viewLink} onDone={onDone} />,
  };
  return (
    <Door>
      <div key={view}>
        {forms[view] ?? (
          <SignInForm viewLink={viewLink} demo={demo} onDone={onDone} />
        )}
      </div>
      {note}
    </Door>
  );
}

const STEPS = [
  ['done', 'Send a proposal'],
  ['mine', 'Get an offer'],
  ['', 'Start the partnership'],
].map(([state, label]) => ({ state, label }));

/* The frame of every page that is open without a session */
export function Door({ children }) {
  return (
    <main id="main" className="door">
      <section className="door-side">
        <div className="door-top">
          <h1 className="lead">
            Let's <span className="lead-grab">grow</span> together
          </h1>
          <p className="lead-sub">From proposal to partnership, made simple.</p>
        </div>
        <img
          className="door-hero"
          src="/partnership.png"
          alt=""
          width="360"
          height="360"
        />
        <Stages items={STEPS} />
      </section>
      <section className="door-form">
        <Link to={paths.start}>
          <img
            src="/logo.svg"
            alt="Grab Partnership, start"
            width="200"
            height="29"
          />
        </Link>
        {children}
      </section>
    </main>
  );
}
