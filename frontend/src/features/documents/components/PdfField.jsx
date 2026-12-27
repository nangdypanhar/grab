import { useState } from 'react';
import { Button, Icon } from '@/shared/ui/index.js';
import { megabytes } from '@/shared/lib/index.js';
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

/* Choose, drop, replace and remove one PDF. error is text, so that the form can add its own.
   The input stays in the page in both states, so it keeps the keyboard focus */
export function PdfField({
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
            <label className="btn btn-quiet pick" htmlFor="pdf">
              <span>Replace</span>
            </label>
            <Button kind="quiet" onClick={onRemove} disabled={busy || locked}>
              Remove
            </Button>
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
