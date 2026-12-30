import { useState } from 'react';
import {
  Dialog,
  DialogHead,
  Icon,
  IconButton,
  Loading,
} from '@/shared/ui/index.js';
import { useSampleText } from '../hooks/useDocuments.js';
import { PdfFrame } from './PdfFrame.jsx';
import { SamplePage } from './SamplePage.jsx';

/* A sample has no file behind it, only the text of its pages */
function SampleText({ document }) {
  const { data, isPending } = useSampleText(document.id, true);
  if (isPending)
    return (
      <div className="pdf-note">
        <Loading label="Loading the PDF" />
      </div>
    );
  if (!data?.length)
    return (
      <p className="pdf-note muted" role="status">
        This sample PDF has no pages to show
      </p>
    );
  return (
    <div
      className="pages"
      tabIndex={0}
      role="region"
      aria-label={`${document.name}, sample text`}
    >
      {data.map((blocks, i) => (
        <SamplePage key={i} blocks={blocks} />
      ))}
    </div>
  );
}

/* The eye next to a PDF. It opens over the page, so a form that is being filled in stays as it is */
export function PdfPreview({ session, document, disabled }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <IconButton
        type="button"
        data-tip="View"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Icon name="eye" />
        <span className="sr">View {document.name}</span>
      </IconButton>
      <Dialog open={open} onClose={close} className="pdf-dialog">
        <DialogHead title={document.name} onClose={close} />
        <div className="pdf-body">
          {open &&
            (document.sample ? (
              <SampleText document={document} />
            ) : (
              <PdfFrame session={session} document={document} />
            ))}
        </div>
      </Dialog>
    </>
  );
}
