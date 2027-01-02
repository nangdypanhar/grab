import { useState } from 'react';
import { Icon, IconButton } from '@/shared/ui/index.js';
import { megabytes } from '@/shared/lib/index.js';
import { PdfPreview } from './PdfPreview.jsx';
import '../documents.css';

function useDrop(onFile) {
  const [over, setOver] = useState(false);
  const on = (type) => (event) => {
    event.preventDefault();
    setOver(type === 'over');
    if (type === 'drop') onFile(event.dataTransfer.files[0]);
  };
  return [
    over,
    { onDragOver: on('over'), onDragLeave: on('leave'), onDrop: on('drop') },
  ];
}

/* Choose, drop, view, replace and remove one PDF. error is text, so that the form can add its own.
   The input stays in the page in both states, so it keeps the keyboard focus */
export function PdfField({
  session,
  document,
  busy,
  locked,
  error,
  onFile,
  onRemove,
  labelledBy,
}) {
  const [over, drop] = useDrop(onFile);
  return (
    <>
      <p className="muted" id="pdf-hint">
        One PDF, up to 10 MB
      </p>
      <input
        className="sr"
        type="file"
        id="pdf"
        accept=".pdf,application/pdf"
        aria-labelledby={labelledBy}
        aria-describedby="pdf-hint pdf-error"
        disabled={locked}
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = '';
          onFile(file);
        }}
      />
      <p className="sr" role="status">
        {busy ? 'Saving the PDF' : document && `${document.name} is attached`}
      </p>
      {document ? (
        <div className={`upload is-done${over ? ' is-over' : ''}`} {...drop}>
          <span className="round">
            <Icon name="file-text" />
          </span>
          <div>
            <b>{document.name}</b>
            <span className="muted">
              {busy ? 'Saving the PDF' : megabytes(document.size)}
            </span>
          </div>
          <div className="upload-actions">
            <PdfPreview session={session} document={document} disabled={busy} />
            <IconButton asChild className="pick" data-tip="Replace">
              <label htmlFor="pdf">
                <Icon name="refresh-cw" />
                <span className="sr">Replace {document.name}</span>
              </label>
            </IconButton>
            <IconButton
              className="is-danger"
              type="button"
              data-tip="Remove"
              onClick={onRemove}
              disabled={busy || locked}
            >
              <Icon name="trash" />
              <span className="sr">Remove {document.name}</span>
            </IconButton>
          </div>
        </div>
      ) : (
        <label
          htmlFor="pdf"
          className={`upload${over ? ' is-over' : ''}`}
          {...drop}
        >
          <span className="round">
            <Icon name="upload" />
          </span>
          <span>
            <b>{busy ? 'Saving the PDF' : 'Choose a PDF'}</b>
            <span className="muted">or drop it here</span>
          </span>
        </label>
      )}
      <p className="error" id="pdf-error" role="alert">
        {error && (
          <>
            <Icon name="circle-alert" />
            {error}
          </>
        )}
      </p>
    </>
  );
}
