import { useState } from 'react';
import {
  ActionError,
  Avatar,
  Button,
  Dialog,
  Field,
  FilterLinks,
  Form,
  ReadState,
  Tag,
  useToast,
} from '@/shared/ui/index.js';
import { isMock } from '@/shared/api/index.js';
import { day, many, today } from '@/shared/lib/index.js';
import { usePeople, usePeopleAction } from '../hooks/useSession.js';
import '../identity.css';

const SHOW = [
  ['', 'Everyone'],
  ['reviewer', 'Reviewers'],
  ['organizer', 'Organizers'],
  /* Live lists staff only: organizers are not the company's people */
].filter(([key]) => isMock || key !== 'organizer');
const STATUS_ICON = {
  Active: 'circle-check',
  Invited: 'mail',
  'No access': 'circle-minus',
};
const seen = (date) =>
  !date ? 'Not yet' : date === today() ? 'Today' : day(date);

function PersonRow({ person, isMe, onRemove, onRestore }) {
  const blocked = person.status === 'No access';
  return (
    <tr>
      <th scope="row">
        <span className="event">
          <Avatar name={person.name} light={person.role === 'organizer'} />
          <span className="event-text">
            <b>{person.name}</b>
            <span className="muted">{person.email}</span>
          </span>
        </span>
      </th>
      <td>{person.org}</td>
      <td>{person.role === 'reviewer' ? 'Reviewer' : 'Organizer'}</td>
      <td>
        <Tag
          kind={person.status === 'Active' ? 'ok' : ''}
          icon={STATUS_ICON[person.status]}
        >
          {person.status}
        </Tag>
      </td>
      <td>
        <span className="small-only">Last active </span>
        {seen(person.lastActive)}
      </td>
      <td>
        {isMe ? (
          <span className="muted">You</span>
        ) : !isMock && person.status === 'Invited' ? (
          <span className="muted">Not accepted yet</span>
        ) : (
          <button
            className="link"
            type="button"
            onClick={() => (blocked ? onRestore(person) : onRemove(person))}
          >
            {blocked ? 'Give access' : 'Remove access'}
            <span className="sr"> for {person.name}</span>
          </button>
        )}
      </td>
    </tr>
  );
}

export function People({ session, role }) {
  const say = useToast();
  const people = usePeople(session);
  const invite = usePeopleAction(session, 'invite');
  const access = usePeopleAction(session, 'access');
  const [inviting, setInviting] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [asking, setAsking] = useState(false);
  if (!people.data) return <ReadState query={people} />;

  const at = SHOW.some(([key]) => key === role) ? role : '';
  const shown = people.data.filter((person) => !at || person.role === at);
  const change = (person, allowed) =>
    access.mutate(
      { accountId: person.id, allowed },
      {
        onSuccess: () => {
          setAsking(false);
          say(allowed ? 'Access is back' : 'Access removed');
        },
      },
    );
  const send = (data, form) => {
    if (invite.isPending) return;
    const email = data.get('email').trim();
    invite.mutate(
      { name: data.get('name'), email },
      {
        onSuccess: () => {
          form.reset();
          setInviting(false);
          say(
            `Invitation for ${email} added${isMock ? '. The demo sends no email' : ''}`,
          );
        },
      },
    );
  };
  return (
    <>
      <div className="head">
        <div>
          <h1>People</h1>
          <p>{many(shown.length, 'person', 'people')}</p>
        </div>
        <Button
          kind="main"
          icon="user-plus"
          onClick={() => {
            invite.reset();
            setInviting(true);
          }}
        >
          Invite reviewer
        </Button>
      </div>
      <FilterLinks
        label="Role"
        items={SHOW.map(([key, name]) => ({
          name,
          to: key ? `?role=${key}` : '?',
          count: people.data.filter((person) => !key || person.role === key)
            .length,
          current: key === at,
        }))}
      />
      {!asking && !inviting && <ActionError error={access.error} />}
      <section className="card">
        <table className="table people">
          <caption className="sr">People with an account</caption>
          <thead>
            <tr>
              {['Name', 'Organization', 'Role', 'Status', 'Last active'].map(
                (name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ),
              )}
              <th scope="col">
                <span className="sr">Access</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                isMe={person.id === session.accountId}
                onRemove={(who) => {
                  access.reset();
                  setLeaving(who);
                  setAsking(true);
                }}
                onRestore={(who) => change(who, true)}
              />
            ))}
          </tbody>
        </table>
      </section>
      <Dialog
        open={inviting}
        onClose={() => setInviting(false)}
        labelledBy="t-invite"
      >
        <Form onSubmit={send}>
          <h2 id="t-invite">Invite a reviewer</h2>
          <Field
            id="name"
            label="Full name"
            error="Write a name"
            data-autofocus
            maxLength={60}
          />
          <Field
            id="email"
            label="Work email"
            type="email"
            error="Write an email address, such as name@example.com"
          />
          <ActionError error={invite.error} />
          <div className="actions">
            <Button onClick={() => setInviting(false)}>Go back</Button>
            <Button kind="main" type="submit">
              Send invitation
            </Button>
          </div>
        </Form>
      </Dialog>
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        labelledBy="t-remove"
      >
        <h2 id="t-remove" tabIndex={-1} data-autofocus>
          Remove access for {leaving?.name}?
        </h2>
        <p className="muted">
          They can no longer sign in. You can give access again later
        </p>
        <ActionError error={access.error} />
        <div className="actions">
          <Button onClick={() => setAsking(false)}>Go back</Button>
          <Button kind="danger" onClick={() => change(leaving, false)}>
            Remove access
          </Button>
        </div>
      </Dialog>
    </>
  );
}
