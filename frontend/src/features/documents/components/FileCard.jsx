import { Icon } from '@/shared/ui/index.js';
import { day } from '@/shared/lib/index.js';
import { useDownload } from '../hooks/useDocuments.js';
import { PdfPreview } from './PdfPreview.jsx';
import '../documents.css';

/* One version of a sent PDF: view it here, or download it. A sample has no file to download */
export function FileCard({ session, document }) {
  const download = useDownload(session);
  return (
    <div className="file-card">
      <span className="round">
        <Icon name="file-text" />
      </span>
      <p>
        <b>{document.name}</b>
        <span className="muted">
          Version {document.version}, sent {day(document.at)}
        </span>
      </p>
      <div className="upload-actions">
        <PdfPreview session={session} document={document} />
        {!document.sample && (
          <button
            className="icon-btn"
            type="button"
            data-tip="Download"
            onClick={() => download(document)}
          >
            <Icon name="download" />
            <span className="sr">Download {document.name}</span>
          </button>
        )}
      </div>
    </div>
  );
}
