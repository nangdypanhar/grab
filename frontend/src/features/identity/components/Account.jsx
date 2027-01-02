import {
  ActionError,
  Avatar,
  Button,
  Card,
  Field,
  Form,
  useToast,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { useUpdateAccount } from '../hooks/useSession.js';
import '../identity.css';

export function Account({ session }) {
  const say = useToast();
  const update = useUpdateAccount(session);
  const organizer = session.role === 'organizer';
  const save = (data) =>
    !update.isPending &&
    update.mutate(Object.fromEntries(data), {
      onSuccess: () => say('Changes saved'),
    });
  return (
    <>
      <div className="head">
        <h1>Account</h1>
      </div>
      <div className="work short">
        <Card as={Form} className="wide" onSubmit={save}>
          <h2 className="big-name">Your details</h2>
          <p className="muted">
            {organizer
              ? 'New proposals use these details, and Grab uses them to reach you'
              : isMock
                ? 'Organizers see your name in the discussion'
                : 'Your name is kept on the offers you send'}
          </p>
          <div className="field-grid">
            <Field
              id="name"
              label="Full name"
              defaultValue={session.name}
              error="Enter your name"
              autoComplete="name"
              maxLength={60}
            />
            <Field
              id="phone"
              label="Phone"
              type="tel"
              defaultValue={session.phone}
              error="Enter a phone number"
              autoComplete="tel"
              pattern="[0-9 +\(\)\-]{6,24}"
            />
            <Field
              id="email"
              label="Email"
              type="email"
              defaultValue={session.email}
              error="Enter an email address"
              autoComplete="email"
              readOnly={!isMock}
              hint={isMock ? undefined : 'It cannot be changed here yet'}
            />
            {organizer && (
              <Field
                id="org"
                label="Organization"
                defaultValue={session.org}
                error="Enter the name of your organization"
                autoComplete="organization"
                maxLength={60}
              />
            )}
          </div>
          <ActionError error={update.error} />
          <div className="actions">
            <Button kind="main" type="submit" loading={update.isPending}>
              {update.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </Card>
        <Card className="slim me">
          <Avatar name={session.name} size="big" />
          <h2 className="big-name">{session.name}</h2>
          <p className="muted">{session.org}</p>
          <dl className="sums rows">
            <div>
              <dt>Role</dt>
              <dd>{organizer ? 'Organizer' : 'Reviewer'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{session.email}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
