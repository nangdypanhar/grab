import {
  ActionError,
  Button,
  ButtonLink,
  Field,
  Form,
} from '@/shared/ui/index.js';
import { paths } from '@/shared/lib/index.js';
import { useAcceptInvitation, useResetPassword } from '../hooks/useSession.js';
import { Door } from './SignIn.jsx';
import '../identity.css';

const NewPassword = () => (
  <Field
    id="password"
    label="Password"
    type="password"
    error="Enter a password with at least 8 characters"
    hint="At least 8 characters"
    autoComplete="new-password"
    minLength={8}
  />
);

/* token: from the link in the mail */
export function ResetPassword({ token }) {
  const reset = useResetPassword();
  if (reset.isSuccess)
    return (
      <Door>
        <div>
          <h1>Password changed</h1>
          <p className="muted">Sign in with the new one</p>
          <ButtonLink kind="main" to={paths.signIn}>
            Sign in
          </ButtonLink>
        </div>
      </Door>
    );
  return (
    <Door>
      <div>
        <h1>Choose a new password</h1>
        <Form
          onSubmit={(data) =>
            !reset.isPending &&
            reset.mutate({ token, password: data.get('password') })
          }
        >
          <NewPassword />
          <ActionError error={reset.error} />
          <Button kind="main" type="submit" loading={reset.isPending}>
            {reset.isPending ? 'Saving…' : 'Save password'}
          </Button>
        </Form>
      </div>
    </Door>
  );
}

export function AcceptInvitation({ token, onDone }) {
  const accept = useAcceptInvitation();
  return (
    <Door>
      <div>
        <h1>Join as a reviewer</h1>
        <p className="muted">Use the email address that was invited</p>
        <Form
          onSubmit={(data) =>
            !accept.isPending &&
            accept.mutate(
              {
                token,
                email: data.get('email'),
                password: data.get('password'),
              },
              { onSuccess: onDone },
            )
          }
        >
          <Field
            id="email"
            label="Email"
            type="email"
            error="Enter your email address"
            autoComplete="username"
          />
          <NewPassword />
          <ActionError error={accept.error} />
          <Button kind="main" type="submit" loading={accept.isPending}>
            {accept.isPending ? 'Accepting…' : 'Accept invitation'}
          </Button>
        </Form>
      </div>
    </Door>
  );
}
