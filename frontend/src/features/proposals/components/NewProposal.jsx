import { useState } from 'react';
import { Link } from 'react-router';
import {
  ActionError,
  Button,
  Card,
  Field,
  Form,
  Icon,
  ReadState,
  Tear,
} from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import { paths } from '@/shared/lib/index.js';
import { nameFromFile } from '../model.js';
import {
  useDraft,
  useSaveDraft,
  useSubmitProposal,
} from '../hooks/useProposals.js';
import '../proposals.css';

const FIELDS = [
  [
    'name',
    'Full name',
    'Enter your name',
    { autoComplete: 'name', maxLength: 80 },
  ],
  [
    'org',
    'Organization',
    'Enter your organization',
    { autoComplete: 'organization', maxLength: 100 },
  ],
  [
    'email',
    'Email',
    'Enter a valid email address',
    { type: 'email', autoComplete: 'email', maxLength: 254 },
  ],
  [
    'phone',
    'Phone',
    'Enter your phone number',
    { type: 'tel', autoComplete: 'tel', maxLength: 40 },
  ],
];

function LiveTicket({ contact, document }) {
  return (
    <Card
      className="slim ticket beside proposal-preview"
      aria-label="Proposal preview"
    >
      <div className="preview">
        <h2>Your proposal</h2>
        <p className="big-name">
          {document ? nameFromFile(document.name) : 'New proposal'}
        </p>
        <dl className="facts">
          <div>
            <dt>Contact</dt>
            <dd>{contact.name.trim() || 'Not entered'}</dd>
          </div>
          <div>
            <dt>Organization</dt>
            <dd>{contact.org.trim() || 'Not entered'}</dd>
          </div>
        </dl>
        <Tear />
        <p className="proposal-preview-file">
          <Icon name="file-text" />
          <span>{document ? document.name : 'PDF not attached'}</span>
        </p>
      </div>
    </Card>
  );
}

function Entry({ session, draft, files, renderPdfField, onSent }) {
  const [contact, setContact] = useState({
    name: session.name,
    org: session.org,
    email: session.email,
    phone: session.phone,
    ...draft?.contact,
  });
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const save = useSaveDraft(session);
  const submit = useSubmitProposal(session);
  const document = draft?.document ?? null;
  /* One file change at a time. A text save that is still on its way does not block it: the saves
     run in order, and dropping the picked file would go unnoticed */
  const [changing, setChanging] = useState(false);

  /* The old PDF goes only after the draft holds the new one */
  const replace = async (file) => {
    if (!file || changing || sending) return;
    setChanging(true);
    setProblem('');
    try {
      const next = await files.save(file);
      try {
        await save.mutateAsync({ document: next });
      } catch (error) {
        files.discard(next.id);
        throw error;
      }
      if (document) files.discard(document.id);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setChanging(false);
    }
  };
  const remove = async () => {
    if (changing || sending) return;
    setChanging(true);
    try {
      await save.mutateAsync({ document: null });
      files.discard(document.id);
      setProblem('');
      window.document.getElementById('pdf')?.focus();
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setChanging(false);
    }
  };
  const edit = ({ target }) => {
    const next = { ...contact, [target.name]: target.value };
    setContact(next);
    save.mutate({ contact: next });
  };
  const send = async () => {
    if (sending || files.isSaving) return;
    if (!document) {
      setProblem('Attach your proposal as a PDF.');
      window.document.getElementById('pdf').focus();
      return;
    }
    setSending(true);
    setProblem('');
    try {
      await files.verify(document.id);
    } catch {
      setProblem(
        'This PDF is no longer available. Remove it and attach it again.',
      );
      setSending(false);
      return;
    }
    try {
      onSent(
        await submit.mutateAsync({
          submissionId: draft.submissionId,
          contact,
          document,
        }),
      );
    } catch {
      setSending(false);
    }
  };
  return (
    <div className="work short proposal-work">
      <Card
        as={Form}
        className="wide proposal-entry"
        aria-label="New proposal"
        onSubmit={send}
      >
        <fieldset>
          <legend>Contact information</legend>
          <div className="field-grid">
            {FIELDS.map(([id, label, error, more]) => (
              <Field
                key={id}
                id={id}
                label={label}
                error={error}
                value={contact[id]}
                onChange={edit}
                {...more}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend id="t-pdf">Proposal document</legend>
          {renderPdfField({
            document,
            busy: files.isSaving,
            locked: sending,
            error: problem,
            onFile: replace,
            onRemove: remove,
            labelledBy: 't-pdf',
          })}
        </fieldset>
        <ActionError error={submit.error} />
        <div className="actions">
          <Button
            kind="main"
            type="submit"
            disabled={sending || files.isSaving}
          >
            Send proposal
          </Button>
        </div>
      </Card>
      <LiveTicket contact={contact} document={document} />
    </div>
  );
}

/* files: { save, discard, verify, isSaving } for the PDF. renderPdfField draws the upload. onSent gets the new proposal */
export function NewProposal({ session, files, renderPdfField, onSent }) {
  const draft = useDraft(session);
  return (
    <>
      <div className="head">
        <div>
          <Link className="back" to={paths.organizer.home}>
            <Icon name="arrow-left" />
            My proposals
          </Link>
          <h1>New proposal</h1>
        </div>
      </div>
      {draft.isSuccess ? (
        <Entry
          session={session}
          draft={draft.data}
          files={files}
          renderPdfField={renderPdfField}
          onSent={onSent}
        />
      ) : (
        <ReadState query={draft} label="Loading your draft" />
      )}
    </>
  );
}
