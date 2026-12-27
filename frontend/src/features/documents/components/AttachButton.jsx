import { ErrorText, Icon } from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import { PdfPreview } from './PdfPreview.jsx';
import '../documents.css';

/* The small version of the PDF field, for answers and messages. attachment comes from useAttachment */
export function AttachButton({ session, attachment, id = 'file' }) {
  const { document, isSaving, error, attach, remove } = attachment;
  return (
    <div className="attach">
      {document && (
        <>
          <span className="attached">
            <Icon name="file-text" />
            <span>{isSaving ? 'Saving the PDF' : document.name}</span>
          </span>
          <PdfPreview
            session={session}
            document={document}
            disabled={isSaving}
          />
        </>
      )}
      {/* One label in both states, so the field keeps the keyboard focus */}
      <label
        className={`pick ${document ? 'icon-btn' : 'btn btn-line'}`}
        data-tip={document ? 'Replace' : undefined}
      >
        <Icon name={document ? 'refresh-cw' : 'paperclip'} />
        <span className={document ? 'sr' : undefined}>
          {document
            ? `Replace ${document.name}`
            : isSaving
              ? 'Saving the PDF'
              : 'Add a PDF'}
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
        <button
          className="icon-btn is-danger"
          type="button"
          data-tip="Remove"
          onClick={remove}
          disabled={isSaving}
        >
          <Icon name="trash" />
          <span className="sr">Remove {document.name}</span>
        </button>
      )}
      {error && (
        <div role="alert">
          <ErrorText id={`${id}-error`}>{messageOf(error)}</ErrorText>
        </div>
      )}
    </div>
  );
}
