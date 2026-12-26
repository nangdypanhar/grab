import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

// Files the organizer uploaded with their application. Each is { name, size?, url? }.
// A file with a url (uploaded in this session) previews its real content; a demo sample file
// (no url) previews a mock proposal drawn from `source`, the application it belongs to.
export default function DocumentList({ documents, source, emptyText = 'No documents uploaded', stacked = false }) {
  const [previewing, setPreviewing] = useState(null);

  if (!documents?.length) return <p className="text-sm text-gray-400">{emptyText}</p>;

  return (
    <>
      <ul className={`grid gap-2 list-none p-0 m-0 ${stacked ? '' : 'sm:grid-cols-2'}`}>
        {documents.map((doc, i) => {
          const ext = extOf(doc.name);
          return (
            <li key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-200 bg-white min-w-0">
              <FileBadge ext={ext} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-800 truncate" title={doc.name}>{doc.name}</p>
                {doc.size != null && <p className="text-[11px] text-gray-400">{formatSize(doc.size)}</p>}
              </div>
              <button
                type="button"
                onClick={() => setPreviewing(doc)}
                title="Preview"
                aria-label={`Preview ${doc.name}`}
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-gray-500 hover:text-[#00875A] hover:bg-green-50 bg-transparent border-none cursor-pointer transition-colors"
              >
                <EyeIcon />
              </button>
            </li>
          );
        })}
      </ul>
      {previewing && <PreviewModal doc={previewing} source={source} onClose={() => setPreviewing(null)} />}
    </>
  );
}

export function PreviewModal({ doc, source, onClose }) {
  const ext = extOf(doc.name);
  // Browsers can show PDFs, images and plain text inline; Word / PowerPoint files need downloading.
  const inline = doc.url && (ext === 'PDF' || ['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'TXT'].includes(ext));
  const isImage = ['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP'].includes(ext);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Preview of ${doc.name}`}>
      <div className="bg-white rounded-grab-lg shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <FileBadge ext={ext} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 truncate">{doc.name}</p>
            {doc.size != null && <p className="text-[11px] text-gray-400">{formatSize(doc.size)}</p>}
          </div>
          {doc.url && (
            <a href={doc.url} download={doc.name} className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 no-underline">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13h10" /></svg>
              Download
            </a>
          )}
          <button type="button" onClick={onClose} aria-label="Close preview" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 bg-transparent border-none cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 bg-gray-100 min-h-0">
          {inline && isImage && (
            <div className="w-full h-full flex items-center justify-center p-4"><img src={doc.url} alt={doc.name} className="max-w-full max-h-full object-contain" /></div>
          )}
          {inline && !isImage && <iframe src={doc.url} title={doc.name} className="w-full h-full border-0 bg-white" />}
          {!doc.url && <SamplePreview ext={ext} info={sampleInfo(source)} />}
          {doc.url && !inline && (
            <div className="w-full h-full flex flex-col items-center justify-center text-center px-6">
              <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center mb-3 text-gray-400"><EyeIcon size={24} /></div>
              <p className="text-sm font-semibold text-gray-700">Preview not available</p>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">
                {ext} files can't be shown in the browser. Download the file to open it.
              </p>
              <a href={doc.url} download={doc.name} className="mt-4 px-4 py-2 rounded-lg bg-[#00B14F] text-white text-sm font-semibold hover:bg-[#009E47] no-underline">Download</a>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ---- Mock preview for demo sample files ----

// Accepts either an event (title, organizer…) or raw form data (eventTitle, orgName…).
function sampleInfo(s = {}) {
  const attendees = s.attendees ?? s.expectedAttendees;
  const date = s.date ?? s.eventDate;
  return {
    title: s.title ?? s.eventTitle ?? 'Event proposal',
    organizer: s.organizer ?? s.orgName ?? '',
    date: date ? new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
    location: s.location ?? s.eventLocation ?? '',
    attendees: attendees ? Number(attendees).toLocaleString() : '',
    audience: s.targetAudience ?? '',
    budget: s.eventBudget ?? '',
    sponsorship: s.sponsorshipType ?? '',
    description: s.description ?? s.eventDetails ?? '',
    offer: s.whatYouOffer ?? '',
    expect: s.whatGrabGets ?? '',
  };
}

function SamplePreview({ ext, info }) {
  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="sticky top-0 z-10 flex justify-center pt-3 pointer-events-none">
        <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shadow-sm">
          Sample document: generated from this application for the demo
        </span>
      </div>
      <div className="px-4 sm:px-8 pb-8 pt-4">
        {ext === 'PPTX' ? <SampleSlides info={info} /> : <SamplePages info={info} />}
      </div>
    </div>
  );
}

function SamplePages({ info }) {
  const facts = [
    ['Organizer', info.organizer], ['Event date', info.date], ['Location', info.location],
    ['Expected attendees', info.attendees], ['Target audience', info.audience],
    ['Sponsorship sought', info.sponsorship], ['Estimated budget', info.budget],
  ].filter(([, v]) => v);
  return (
    <div className="mx-auto max-w-[680px] bg-white shadow-md px-8 sm:px-14 py-12 text-gray-800">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#00B14F]">Partnership proposal</p>
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-2 leading-tight">{info.title}</h1>
      {info.organizer && <p className="text-sm text-gray-500 mt-1">Prepared by {info.organizer} for Grab</p>}
      <div className="h-px bg-gray-200 my-6" />

      {facts.length > 0 && (
        <table className="w-full text-sm mb-8 border-collapse">
          <tbody>
            {facts.map(([k, v]) => (
              <tr key={k} className="border-b border-gray-100">
                <td className="py-2 pr-4 text-gray-500 w-44 align-top">{k}</td>
                <td className="py-2 font-medium text-gray-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <DocSection n="1" title="About the event" text={info.description} />
      <DocSection n="2" title="What we offer Grab" text={info.offer} />
      <DocSection n="3" title="What we are asking from Grab" text={info.expect} />

      <p className="text-[11px] text-gray-400 mt-12 pt-4 border-t border-gray-100">{info.organizer || 'Organizer'} · Partnership proposal · Page 1</p>
    </div>
  );
}

function DocSection({ n, title, text }) {
  if (!text) return null;
  return (
    <section className="mb-6">
      <h2 className="text-base font-bold text-gray-900 mb-1.5">{n}. {title}</h2>
      <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">{text}</p>
    </section>
  );
}

function SampleSlides({ info }) {
  const slides = [
    { cover: true },
    { title: 'About the event', text: info.description },
    { title: 'What we offer Grab', text: info.offer },
    { title: 'What we are asking from Grab', text: info.expect },
  ].filter(sl => sl.cover || sl.text);
  return (
    <div className="mx-auto max-w-[720px] space-y-5">
      {slides.map((sl, i) => (
        <div key={i} className="relative aspect-video shadow-md overflow-hidden">
          {sl.cover ? (
            <div className="absolute inset-0 bg-gradient-to-br from-[#00875A] to-[#00B14F] text-white p-[6%] flex flex-col justify-end">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-white/70">Partnership proposal</p>
              <p className="text-xl sm:text-3xl font-bold mt-1 leading-tight">{info.title}</p>
              <p className="text-xs sm:text-sm text-white/80 mt-2">{[info.organizer, info.date, info.location].filter(Boolean).join(' · ')}</p>
            </div>
          ) : (
            <div className="absolute inset-0 bg-white p-[6%] flex flex-col">
              <div className="w-10 h-1 bg-[#00B14F] rounded mb-3" />
              <p className="text-base sm:text-xl font-bold text-gray-900">{sl.title}</p>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mt-3 overflow-hidden">{sl.text}</p>
            </div>
          )}
          <span className="absolute bottom-2 right-3 text-[10px] text-gray-400">{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

function FileBadge({ ext }) {
  return (
    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-[9px] font-bold ${EXT_STYLE[ext] || 'bg-gray-100 text-gray-500'}`}>
      {ext.slice(0, 4)}
    </div>
  );
}

export function EyeIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

const extOf = name => name.split('.').pop().toUpperCase();

const EXT_STYLE = {
  PDF: 'bg-red-50 text-red-600',
  DOC: 'bg-blue-50 text-blue-600',
  DOCX: 'bg-blue-50 text-blue-600',
  PPTX: 'bg-orange-50 text-orange-600',
};

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
