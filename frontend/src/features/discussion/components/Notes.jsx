import {
  ActionError,
  Button,
  Card,
  Field,
  Form,
  Icon,
  Lines,
} from '@/shared/ui/index.js';
import { dayTime } from '@/shared/lib/index.js';
import '../discussion.css';

/* Only reviewers get these entries. The case leaves them out of everything that an organizer can read */
export function InternalNotes({ notes, onAdd, busy, error }) {
  const add = async (data, form) => {
    if (busy) return;
    try {
      await onAdd(data.get('note'));
    } catch {
      return;
    }
    form.reset();
    form.elements.note.focus();
  };
  return (
    <Card className="slim private" aria-labelledby="t-notes">
      <h2 id="t-notes">
        <Icon name="lock" />
        Internal notes
      </h2>
      <p className="muted">Only Grab can see this</p>
      <ul className="notes">
        {notes.map((note) => (
          <li key={note.id}>
            <p>
              <Lines text={note.text} />
            </p>
            <p className="muted">
              {note.actor.name}, {dayTime(note.at)}
            </p>
          </li>
        ))}
      </ul>
      <Form onSubmit={add}>
        <Field id="note" label="New note" rows={2} error="Write a note" />
        <ActionError error={error} />
        <div className="actions">
          <Button type="submit" disabled={busy}>
            Add note
          </Button>
        </div>
      </Form>
    </Card>
  );
}
