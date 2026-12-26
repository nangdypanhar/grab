// Shared discussion view used by both the admin (Grab) and organizer sides.
// The viewer's own messages sit on the right; the other party's on the left.

import { useState, useRef } from 'react';
import { getThread } from '../../data/discussion';
import { PreviewModal, EyeIcon } from './DocumentList';

function timeAgo(iso) {
  if (!iso) return '';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

const ChatIcon = ({ size = 22, stroke = '#d1d5db' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
);

// `hidePendingOffer`: skip the latest offer message when the page already shows it as a full offer card.
export function DiscussionThread({ event, viewer, emptyText, emptyAction, hidePendingOffer = false }) {
  const [previewing, setPreviewing] = useState(null);
  const all = getThread(event);
  const thread = hidePendingOffer && all[all.length - 1]?.kind === 'offer' ? all.slice(0, -1) : all;

  if (thread.length === 0) {
    if (!emptyText) return null;
    return (
      <div className="py-10 text-center animate-fade-in">
        <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-3">
          <ChatIcon />
        </div>
        <p className="text-sm font-bold text-gray-700 mb-1">No messages yet</p>
        <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">{emptyText}</p>
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {previewing && <PreviewModal doc={previewing} onClose={() => setPreviewing(null)} />}
      {thread.map((m, i) => {
        const mine = (viewer === 'admin') === (m.from === 'grab');
        const name = mine ? 'You' : m.from === 'grab' ? 'Grab Partnership Team' : event.organizer;
        const avatar = m.from === 'grab' ? (
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00B14F] to-[#007A3D] flex items-center justify-center shrink-0 shadow-sm shadow-[#00B14F]/20">
            <span className="text-[11px] font-bold text-white">G</span>
          </div>
        ) : (
          <div className="w-9 h-9 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center shrink-0 text-[11px] font-bold">
            {initials(event.organizer)}
          </div>
        );

        return (
          <div key={i} className={`flex gap-3 animate-fade-in ${mine ? 'flex-row-reverse' : ''}`}>
            {avatar}
            <div className={`min-w-0 max-w-[85%] sm:max-w-[75%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <div className={`flex items-center gap-2 mb-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
                <span className="text-sm font-bold text-gray-800">{name}</span>
                {m.at && <span className="text-[10px] text-gray-400">{timeAgo(m.at)}</span>}
              </div>
              <div className={`p-4 sm:p-5 rounded-2xl border ${
                mine
                  ? 'rounded-tr-md bg-[#00B14F]/[0.06] border-[#00B14F]/15'
                  : 'rounded-tl-md bg-white border-gray-200 shadow-sm'
              }`}>
                {m.from === 'grab' && m.kind === 'offer' ? (
                  <OfferMessage offer={m.offer} />
                ) : m.from === 'grab' && m.kind === 'decline' ? (
                  <DeclineMessage reasons={m.reasons} message={m.message} />
                ) : m.from === 'grab' && m.kind !== 'message' ? (
                  <>
                    <p className="text-sm text-gray-600 mb-3">We'd like a bit more detail before finalizing our review:</p>
                    <div className="space-y-2.5">
                      {(m.questions || []).map((q, j) => (
                        <div key={j} className="flex gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-px">{j + 1}</span>
                          <p className="text-sm text-gray-700">{q}</p>
                        </div>
                      ))}
                    </div>
                    {m.requestDocs && (
                      <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100">Please also attach an updated proposal document.</p>
                    )}
                  </>
                ) : (
                  <div className="space-y-2.5">
                    {m.kind === 'offer-response' && (
                      <p className={`text-sm font-semibold m-0 flex items-center gap-1.5 ${m.accepted ? 'text-emerald-700' : 'text-red-600'}`}>
                        {m.accepted
                          ? <><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>Accepted the partnership offer</>
                          : <><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>Declined the partnership offer</>}
                      </p>
                    )}
                    {m.kind === 'negotiation' && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-orange-50 text-orange-700">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
                        Requested changes to the offer
                      </span>
                    )}
                    {m.text && <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{m.text}</p>}
                    {m.fileName && (
                      <div className="inline-flex flex-wrap items-center gap-2 max-w-full break-all bg-white border border-[#00B14F]/20 px-3 py-2 rounded-lg">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="#00B14F" className="shrink-0"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
                        <span className="text-sm font-medium text-[#00875A]">{m.fileName}</span>
                        {m.fileUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewing({ name: m.fileName, url: m.fileUrl })}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00B14F] text-white text-xs font-semibold hover:bg-[#009E47] transition-colors border-none cursor-pointer"
                          >
                            <EyeIcon size={12} /> Preview
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {mine && (
                <div className="flex items-center gap-1 mt-1.5 mr-1">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#00B14F" strokeWidth="2" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>
                  <span className="text-[11px] text-[#00875A] font-semibold">Delivered</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OfferMessage({ offer }) {
  if (!offer) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">Offer</span>
        <p className="text-sm font-semibold text-gray-800">Partnership offer</p>
      </div>
      {offer.schemes?.length > 0 && (
        <ul className="space-y-1">
          {offer.schemes.map((sc, i) => (
            <li key={i} className="flex items-center justify-between gap-4 text-sm text-gray-700">
              <span>{sc.service} <span className="text-gray-400">· {sc.description}</span></span>
              <span className="font-semibold shrink-0">{sc.estimatedValue}</span>
            </li>
          ))}
        </ul>
      )}
      {!offer.schemes?.length && offer.grabProvides?.length > 0 && (
        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
          {offer.grabProvides.map((g, i) => <li key={i}>{g}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
        {offer.duration && <span>{offer.duration}</span>}
        {offer.totalValue != null && <span>Est. value <strong className="text-[#00875A]">${offer.totalValue.toLocaleString()}</strong></span>}
      </div>
    </div>
  );
}

function DeclineMessage({ reasons = [], message }) {
  return (
    <div className="space-y-2.5">
      <span className="inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-red-50 text-red-600">Application declined</span>
      {reasons.length > 0 && (
        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
          {reasons.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
      )}
      {message && <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{message}</p>}
    </div>
  );
}

const NOTE_TONES = {
  amber: { wrap: 'bg-amber-50 border-amber-100 text-amber-700', dot: 'bg-amber-500' },
  blue: { wrap: 'bg-blue-50 border-blue-100 text-blue-700', dot: 'bg-blue-500' },
  green: { wrap: 'bg-[#00B14F]/5 border-[#00B14F]/20 text-[#00875A]', dot: 'bg-[#00B14F]' },
};

// One-line status under the thread (e.g. "Waiting for your response").
export function DiscussionNote({ tone = 'blue', children }) {
  const t = NOTE_TONES[tone];
  return (
    <div className={`rounded-xl px-4 py-3 flex items-center gap-2.5 border text-xs font-semibold animate-fade-in ${t.wrap}`}>
      <span className="relative flex h-2 w-2 shrink-0">
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${t.dot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${t.dot}`} />
      </span>
      {children}
    </div>
  );
}

// Free-form chat box used by both sides. Enter sends, Shift+Enter adds a new line.
export function MessageComposer({ onSend, placeholder = 'Write a message…', hint }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const ref = useRef(null);
  const canSend = text.trim() || file;

  const send = () => {
    if (!canSend) return;
    onSend({ text: text.trim(), fileName: file?.name || '', fileUrl: file?.url || '' });
    setText('');
    setFile(null);
    ref.current?.focus();
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm focus-within:border-[#00B14F] focus-within:shadow-md focus-within:shadow-[#00B14F]/5 transition-all">
      <textarea
        ref={ref}
        rows={2}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
        placeholder={placeholder}
        className="w-full px-4 pt-3 pb-1 text-sm leading-relaxed text-gray-900 placeholder:text-gray-400 bg-transparent border-none outline-none resize-none"
      />
      <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {!file ? (
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-[#00B14F] rounded-lg hover:bg-[#00B14F]/5 px-2 py-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" /></svg>
              Attach
              <input type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setFile({ name: f.name, url: URL.createObjectURL(f) }); e.target.value = ''; }} />
            </label>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 font-medium px-2 py-1 rounded-lg min-w-0">
              <span className="truncate max-w-[180px]">{file.name}</span>
              <button type="button" onClick={() => setFile(null)} aria-label="Remove attachment" className="text-emerald-500 hover:text-red-500 bg-transparent border-none cursor-pointer p-0 leading-none">×</button>
            </span>
          )}
          <span className="hidden sm:inline text-[11px] text-gray-400 truncate">{hint || 'Enter to send · Shift+Enter for a new line'}</span>
        </div>
        <button
          type="button"
          onClick={send}
          disabled={!canSend}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold border-none transition-colors ${canSend ? 'bg-[#00B14F] text-white hover:bg-[#009E47] cursor-pointer' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
        >
          Send
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
        </button>
      </div>
    </div>
  );
}
