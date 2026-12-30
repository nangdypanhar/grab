import { useEffect, useRef } from 'react';
import { Button, ErrorText, Loading } from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import { useDownload, useFile } from '../hooks/useDocuments.js';
import '../documents.css';

/* A stored PDF in the viewer of the browser */
export function PdfFrame({ session, document, page = 1 }) {
  const { data: blob, error } = useFile(session, document.id);
  const download = useDownload(session);
  const frame = useRef(null);
  const canShow = navigator.pdfViewerEnabled !== false;
  useEffect(() => {
    if (!blob || !frame.current) return undefined;
    const url = URL.createObjectURL(blob);
    frame.current.src = `${url}#page=${page}`;
    return () => URL.revokeObjectURL(url);
  }, [blob, page]);
  if (error)
    return (
      <div className="pdf-note">
        <ErrorText>{messageOf(error)}</ErrorText>
      </div>
    );
  if (!blob)
    return (
      <div className="pdf-note">
        <Loading label="Loading the PDF" />
      </div>
    );
  /* Most phones cannot show a PDF inside a page */
  if (!canShow) {
    return (
      <div className="pdf-note">
        <p>This browser cannot show a PDF inside the page</p>
        <Button kind="main" icon="download" onClick={() => download(document)}>
          Download the PDF
        </Button>
      </div>
    );
  }
  return (
    <iframe
      ref={frame}
      key={page}
      className="pdf-frame"
      title={`${document.name}, page ${page}`}
    />
  );
}
