import { Icon } from '@/shared/ui/index.js';
import { useDownload } from '../hooks/useDocuments.js';
import '../documents.css';

/* The name of a file. A stored file downloads, a sample has no file behind it */
export function FileLink({ session, document, chip }) {
  const download = useDownload(session);
  const icon = chip && <Icon name="file-text" />;
  if (document.sample)
    return (
      <span className={chip ? 'file' : undefined}>
        {icon}
        {document.name}
      </span>
    );
  return (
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
}
