import { Button, ErrorText, Icon } from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import '../documents.css';

/* The small version of the PDF field, for answers and messages. attachment comes from useAttachment */
export function AttachButton({ attachment, id = 'file' }) {
  const { document, isSaving, error, attach, remove } = attachment;
  return (
    <div className="attach">
      <label className="btn btn-line pick">
        <Icon name="paperclip" />
        <span>
          {isSaving ? 'Saving the PDF' : (document?.name ?? 'Add a PDF')}
        </span>
        <input
          className="sr"
          type="file"
          id={id}
          accept=".pdf,application/pdf"
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            const [file] = event.target.files;
            event.target.value = '';
            attach(file);
          }}
        />
      </label>
      {document && (
        <Button kind="quiet" onClick={remove}>
          Remove<span className="sr"> {document.name}</span>
        </Button>
      )}
      {error && (
        <div role="alert">
          <ErrorText id={`${id}-error`}>{messageOf(error)}</ErrorText>
        </div>
      )}
    </div>
  );
}
