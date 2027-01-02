import { ActionError, Button, Field, Form } from '@/shared/ui/index.js';
import '../discussion.css';

/* onSend(text) resolves when the message is stored. Until then the text stays in the field */
export function Composer({ label, onSend, busy, error, attach }) {
  const send = async (data, form) => {
    if (busy) return;
    try {
      await onSend(data.get('text'));
    } catch {
      return;
    }
    form.reset();
    form.elements.text.focus();
  };
  return (
    <Form className="compose" onSubmit={send}>
      <Field id="text" label={label} rows={2} error="Write a message" />
      <ActionError error={error} />
      <div className="actions">
        {attach}
        <Button kind="main" type="submit" loading={busy}>
          {busy ? 'Sending…' : 'Send'}
        </Button>
      </div>
    </Form>
  );
}
