import { Icon } from '@/shared/ui/index.js';
import { useDownload } from '../hooks/useDocuments.js';
import { PdfPreview } from './PdfPreview.jsx';
import '../documents.css';

/* The name of a file. A stored file downloads, a sample has no file behind it.
   chip: a box with the eye next to it, to read the PDF here */
export function FileLink({ session, document, chip }) {
  const download = useDownload(session);
  const icon = chip && <Icon name="file-text" />;
  const name = document.sample ? (
    <span className={chip ? 'file' : undefined}>
      {icon}
      {document.name}
    </span>
  ) : (
    <button
      type="button"
      className={chip ? 'file' : 'link'}
      onClick={() => download(document)}
    >
      {icon}
      {document.name}
      <span className="sr">, download</span>
    </button>
  );
  if (!chip) return name;
  return (
    <span className="file-view">
      {name}
      <PdfPreview session={session} document={document} />
    </span>
  );
}
