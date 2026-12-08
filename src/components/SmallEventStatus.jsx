import { useState } from 'react';

export default function SmallEventStatus({ event, onBack, onRespond, onOfferResponse }) {
  const [responded, setResponded] = useState(false);
  const [offerResponded, setOfferResponded] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState(null);

  const e = event || {
    title: 'Unknown Event',
    organizer: '—',
    attendees: 0,
    date: '',
    promo: 0,
  };

  function statusLabel() {
    if (offerResponded === 'accepted') return { text: 'Accepted', style: 'bg-emerald-50 text-emerald-700' };
    if (offerResponded === 'declined') return { text: 'Declined', style: 'bg-red-50 text-red-600' };
    if (responded) return { text: 'Under review', style: 'bg-blue-50 text-blue-700' };
    if (e.lifecycle === 'review') return { text: 'Under review', style: 'bg-blue-50 text-blue-700' };
    if (e.lifecycle === 'waiting') return { text: 'Action required', style: 'bg-amber-50 text-amber-700' };
    if (e.lifecycle === 'decision') return { text: 'Offer received', style: 'bg-purple-50 text-purple-700' };
    if (e.closedAs === 'success') return { text: 'Accepted', style: 'bg-emerald-50 text-emerald-700' };
    if (e.closedAs === 'declined') return { text: 'Declined', style: 'bg-red-50 text-red-600' };
    return { text: 'Under review', style: 'bg-blue-50 text-blue-700' };
  }

  const status = statusLabel();
  const effectiveLifecycle = offerResponded ? 'closed' : responded ? 'review' : e.lifecycle;
  const stepDone = (stage) => {
    const order = ['review', 'waiting', 'decision', 'closed'];
    const current = effectiveLifecycle === 'closed' ? 3 : order.indexOf(effectiveLifecycle);
    return order.indexOf(stage) < current;
  };
  const stepActive = (stage) => {
    if (effectiveLifecycle === 'closed') return stage === 'closed';
    return effectiveLifecycle === stage;
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-6 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <p className="text-sm font-semibold text-grab-green mb-0.5">Small Event Application</p>
          <h1 className="text-xl font-bold text-gray-900">{e.title}</h1>
          <p className="text-xs text-gray-400 mt-1">{e.organizer} · {e.refId}</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${status.style}`}>
          {status.text}
        </span>
      </div>

      {/* Progress */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Application Progress</p>
        <div className="flex items-center gap-0">
          <Step num="1" label="Submitted" done />
          <StepLine done={stepDone('waiting') || stepActive('waiting') || stepDone('decision') || stepActive('decision') || e.lifecycle === 'closed'} />
          <Step num="2" label="Under Review" done={stepDone('waiting') || stepDone('decision') || e.lifecycle === 'closed'} active={stepActive('review')} />
          <StepLine done={stepDone('decision') || stepActive('decision') || e.lifecycle === 'closed'} />
          <Step num="3" label="Offer / Decision" done={e.lifecycle === 'closed'} active={stepActive('decision')} />
          <StepLine done={e.lifecycle === 'closed'} />
          <Step num="4" label="Completed" done={e.lifecycle === 'closed'} />
        </div>
      </div>

      {/* Submission Details */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Submission Details</p>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5">
          <Row label="Organizer" value={e.organizer} />
          <Row label="Attendees" value={e.attendees?.toLocaleString()} />
          <Row label="Event Date" value={formatDate(e.date)} />
          <Row label="Codes Requested" value={e.promo} />
        </div>
      </div>

      {/* Status-specific message */}
      {effectiveLifecycle === 'review' && !responded && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          bg="bg-blue-50 border-blue-200"
          title="Your request is being reviewed"
          desc="The Grab Partnership team is evaluating your promotional code request. This typically takes 3–5 business days."
        />
      )}
      {e.lifecycle === 'waiting' && !responded && (
        <div className="border rounded-xl p-5 bg-amber-50 border-amber-200 mb-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Action required — Grab needs more information</p>
              <p className="text-sm text-gray-600 mt-1">Please answer the questions below so Grab can continue reviewing your application.</p>
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Questions from Grab</p>
            <ol className="text-sm text-gray-700 list-decimal pl-4 space-y-1.5">
              <li>What specific benefits will Grab receive from this partnership?</li>
              <li>What promotional opportunities can your event provide?</li>
              <li>Can you provide more details about the expected audience reach?</li>
            </ol>
          </div>
          <div className="bg-white rounded-lg p-4 mb-4">
            <label htmlFor="waitingReply" className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 block">Your response</label>
            <textarea id="waitingReply" rows={3} value={replyText} onChange={ev => setReplyText(ev.target.value)} placeholder="Type your answers here..." className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-[#00B14F] focus:ring-1 focus:ring-[#00B14F]/20 transition resize-y" />
          </div>
          <div className="border border-dashed border-gray-300 rounded-lg p-4 text-center bg-white mb-4">
            {!replyFile ? (
              <>
                <label className="cursor-pointer text-sm font-medium text-[#00B14F] hover:underline">
                  Attach a file (optional)
                  <input type="file" className="hidden" onChange={ev => {
                    const f = ev.target.files?.[0];
                    if (f) setReplyFile({ name: f.name, url: URL.createObjectURL(f) });
                  }} />
                </label>
                <p className="text-xs text-gray-400 mt-1">PDF, DOC, DOCX — max 10MB</p>
              </>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="#00B14F"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
                <span className="text-sm font-medium text-gray-700">{replyFile.name}</span>
                <a href={replyFile.url} target="_blank" rel="noopener noreferrer" className="text-[#00B14F] hover:text-[#00573F] p-0.5" title="Preview file">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                </a>
                <button onClick={() => setReplyFile(null)} className="text-gray-400 hover:text-red-500 bg-transparent border-none cursor-pointer p-0.5">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => { setResponded(true); onRespond?.(e.id, { text: replyText, fileName: replyFile?.name || '', fileUrl: replyFile?.url || '' }); }}
            disabled={!replyText.trim() && !replyFile}
            className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer border-none ${
              replyText.trim() || replyFile ? 'bg-[#00B14F] text-white hover:bg-[#009A44]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            Send Response
          </button>
        </div>
      )}
      {e.lifecycle === 'waiting' && responded && (
        <div className="border rounded-xl p-5 bg-emerald-50 border-emerald-200">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">Response submitted</p>
              <p className="text-sm text-gray-600 mt-1">The Grab team will review your response. You'll be notified when there's an update.</p>
            </div>
          </div>
          <div className="bg-white rounded-lg p-3 space-y-2">
            {replyText.trim() && (
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Your reply</p>
                <p className="text-sm text-gray-700">{replyText}</p>
              </div>
            )}
            {replyFile && (
              <div className="flex items-center gap-2 pt-1">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="#10b981"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
                <span className="text-xs font-medium text-emerald-700">{replyFile.name}</span>
                <a href={replyFile.url} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:text-emerald-700" title="View file">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
      {responded && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          bg="bg-blue-50 border-blue-200"
          title="Back under review"
          desc="Your response has been sent. The Grab team is now reviewing your updated application."
        />
      )}
      {e.lifecycle === 'decision' && !offerResponded && (
        <div className="border rounded-xl p-5 bg-purple-50 border-purple-200 mb-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">You have an offer from Grab</p>
              <p className="text-sm text-gray-600 mt-1">The Grab team has sent you a partnership offer. Review the details below and respond.</p>
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Offer Details</p>
            <div className="space-y-2.5">
              <div className="flex items-start gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" className="shrink-0 mt-0.5"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg>
                <span className="text-sm text-gray-700">Grab promotional codes for event attendees ({e.promo || 'TBD'} codes)</span>
              </div>
              <div className="flex items-start gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" className="shrink-0 mt-0.5"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg>
                <span className="text-sm text-gray-700">Co-branding on event materials</span>
              </div>
              <div className="flex items-start gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" className="shrink-0 mt-0.5"><path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" /></svg>
                <span className="text-sm text-gray-700">Grab logo placement at the event venue</span>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => { setOfferResponded('accepted'); onOfferResponse?.(e.id, true); }}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-[#00B14F] text-white hover:bg-[#009A44] transition-colors cursor-pointer border-none"
            >
              Accept Offer
            </button>
            <button
              onClick={() => { setOfferResponded('declined'); onOfferResponse?.(e.id, false); }}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer border border-gray-300"
            >
              Decline Offer
            </button>
          </div>
        </div>
      )}
      {e.lifecycle === 'decision' && offerResponded === 'accepted' && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>}
          bg="bg-emerald-50 border-emerald-200"
          title="Offer accepted"
          desc="You've accepted the partnership offer. The Grab team will follow up with next steps."
        />
      )}
      {e.lifecycle === 'decision' && offerResponded === 'declined' && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>}
          bg="bg-red-50 border-red-200"
          title="Offer declined"
          desc="You've declined the partnership offer. Thank you for your interest."
        />
      )}
      {e.lifecycle === 'closed' && e.closedAs === 'success' && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>}
          bg="bg-emerald-50 border-emerald-200"
          title="Partnership accepted"
          desc="Congratulations! Your partnership with Grab has been confirmed."
        />
      )}
      {e.lifecycle === 'closed' && e.closedAs === 'declined' && (
        <StatusMessage
          icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>}
          bg="bg-red-50 border-red-200"
          title="Application declined"
          desc="Unfortunately, Grab was unable to proceed with this application at this time."
        />
      )}

      {/* What to expect */}
      {(effectiveLifecycle === 'review' || effectiveLifecycle === 'waiting') && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 mt-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">What happens next</p>
          <div className="space-y-3">
            <ExpectRow step="1" title="Grab reviews your request" desc="The team checks event details and audience fit" active={effectiveLifecycle === 'review'} done={effectiveLifecycle !== 'review'} />
            <ExpectRow step="2" title="You may receive questions" desc="Grab might ask for more details — you'll see it here" active={effectiveLifecycle === 'waiting'} />
            <ExpectRow step="3" title="Offer or decision" desc="Grab will send you an offer or let you know the outcome" />
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function StatusMessage({ icon, bg, title, desc }) {
  return (
    <div className={`border rounded-xl p-5 ${bg}`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 mt-0.5">{icon}</div>
        <div>
          <p className="text-sm font-semibold text-gray-800">{title}</p>
          <p className="text-sm text-gray-600 mt-1">{desc}</p>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value ?? '—'}</span>
    </div>
  );
}

function ExpectRow({ step, title, desc, active, done }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
        done ? 'bg-[#00B14F] text-white' : active ? 'bg-[#00B14F] text-white' : 'bg-gray-100 text-gray-400'
      }`}>{done ? '✓' : step}</div>
      <div>
        <p className={`text-sm font-semibold ${done || active ? 'text-gray-900' : 'text-gray-500'}`}>{title}</p>
        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function Step({ num, label, done, active }) {
  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-grab-green text-white' : active ? 'bg-green-50 text-grab-green ring-2 ring-grab-green/30' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? '✓' : num}
      </div>
      <span className={`text-xs font-medium ${done || active ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }) {
  return <div className={`flex-1 h-px mx-2 mt-[-18px] ${done ? 'bg-grab-green' : 'bg-gray-200'}`} />;
}
