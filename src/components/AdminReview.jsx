import { useState } from 'react';

const POTENTIAL_COLOR = { High: '#10b981', Medium: '#f59e0b', Low: '#ef4444' };

const CRITERIA = [
  { key: 'audienceReach', label: 'Audience reach', max: 30, desc: 'How many people the event will reach through attendance and media coverage.' },
  { key: 'audienceFit', label: 'Audience fit', max: 25, desc: 'How closely the event audience matches Grab\'s target user demographics.' },
  { key: 'brandVisibility', label: 'Brand visibility', max: 25, desc: 'Quality and quantity of logo placement, digital mentions, and brand exposure.' },
  { key: 'partnershipPotential', label: 'Partnership potential', max: 20, desc: 'Likelihood of repeat collaboration and long-term strategic value.' },
];

function getScoreGrade(score) {
  if (score >= 80) return { label: 'Excellent', color: '#10b981' };
  if (score >= 60) return { label: 'Good', color: '#f59e0b' };
  if (score >= 40) return { label: 'Fair', color: '#f97316' };
  return { label: 'Low', color: '#ef4444' };
}

export default function AdminReview({ event, onBack, onUpdateLifecycle }) {
  const [action, setAction] = useState(null);
  const [expandedCriterion, setExpandedCriterion] = useState(null);
  const [openSections, setOpenSections] = useState({ scores: true, brief: false, details: false });

  if (!event) return null;

  const isSmall = event.type === 'Small';
  const criteria = event.criteria || {};
  const grade = getScoreGrade(event.aiScore);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-[#00875A] mb-5 bg-transparent border-none cursor-pointer transition-colors">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Review queue
      </button>

      {/* Hero header */}
      <div className="bg-gradient-to-r from-[#00875A] via-[#007A36] to-[#00873D] rounded-grab-lg p-5 sm:p-6 mb-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                isSmall ? 'bg-white/10 text-green-200' : 'bg-white/20 text-green-100'
              }`}>{isSmall ? 'Small Event' : 'Large Event'}</span>
              <span className="text-[10px] text-green-300">·</span>
              <span className="text-[10px] text-green-200">{event.refId}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold mb-1">{event.title}</h1>
            <p className="text-green-200 text-sm">{event.organizer} · Received {event.receivedAgo}</p>
          </div>

          {/* Score badge */}
          <div className="sm:text-right shrink-0 sm:ml-6">
            <p className="text-[10px] uppercase tracking-widest text-green-200 mb-1">AI Score</p>
            <div className="flex items-baseline gap-1 sm:justify-end">
              <span className="text-4xl font-extrabold">{event.aiScore}</span>
              <span className="text-green-300 text-sm">/100</span>
            </div>
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-md" style={{
              backgroundColor: grade.color + '25',
              color: grade.color,
            }}>{event.potential} potential</span>
          </div>
        </div>
      </div>

      {action === 'rejected' && <div className="fade-slide-up"><RejectedScreen onBack={onBack} /></div>}
      {action === 'ask-form' && (
        <div className="fade-slide-up">
          <AskMoreForm
            event={event}
            onCancel={() => setAction(null)}
            onSend={() => { setAction('clarification'); onUpdateLifecycle?.(event.id, 'waiting'); }}
          />
        </div>
      )}
      {action === 'clarification' && <div className="fade-slide-up"><ClarificationScreen onBack={onBack} /></div>}
      {action === 'accepted' && <div className="fade-slide-up"><AcceptedScreen event={event} onBack={onBack} /></div>}

      {!action && (
        <>
          {/* Organizer response (if they replied to Ask for More) */}
          {event.organizerResponse && (
            <div className="bg-white border border-[#00B14F]/30 rounded-grab-lg mb-5 overflow-hidden">
              <div className="px-4 sm:px-6 py-4 flex items-center gap-3 bg-[#00B14F]/5 border-b border-[#00B14F]/10">
                <div className="w-8 h-8 rounded-lg bg-[#00B14F]/10 flex items-center justify-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Organizer Response</h2>
                  <p className="text-xs text-gray-400">{event.organizer} replied to your questions</p>
                </div>
              </div>
              <div className="p-5 space-y-3">
                {event.organizerResponse.text && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Reply</p>
                    <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg p-3">{event.organizerResponse.text}</p>
                  </div>
                )}
                {event.organizerResponse.fileName && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Attachment</p>
                    <div className="inline-flex flex-wrap items-center gap-2.5 max-w-full break-all bg-[#00B14F]/5 border border-[#00B14F]/20 px-3 py-2 rounded-lg">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="#00B14F"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
                      <span className="text-sm font-medium text-[#00875A]">{event.organizerResponse.fileName}</span>
                      {event.organizerResponse.fileUrl && (
                        <a
                          href={event.organizerResponse.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#00B14F] text-white text-xs font-semibold hover:bg-[#009E47] transition-colors no-underline"
                          title="View file"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                          View
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Score breakdown — collapsible */}
          <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
            <button
              onClick={() => setOpenSections(p => ({ ...p, scores: !p.scores }))}
              className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer bg-white border-none hover:bg-gray-50/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#00875A] flex items-center justify-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
                </div>
                <div className="text-left">
                  <h2 className="text-sm font-bold text-gray-900">AI Evaluation Breakdown</h2>
                  <p className="text-xs text-gray-400">Scored across 4 dimensions</p>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${openSections.scores ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
            </button>

            <div className={`collapsible ${openSections.scores ? 'open' : ''}`}>
              <div className="collapsible-inner">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-gray-100 border-t border-gray-100">
                  {CRITERIA.map(c => {
                    const val = criteria[c.key] || 0;
                    const pct = Math.round((val / c.max) * 100);
                    const isExpanded = expandedCriterion === c.key;
                    const barColor = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
                    return (
                      <button
                        key={c.key}
                        onClick={() => setExpandedCriterion(isExpanded ? null : c.key)}
                        className={`text-left p-4 sm:p-5 transition-colors cursor-pointer border-none ${
                          isExpanded ? 'bg-gray-50' : 'bg-white hover:bg-gray-50/50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-gray-500 mb-3">{c.label}</p>
                        <div className="flex items-baseline gap-1 mb-2">
                          <span className="text-2xl font-extrabold text-gray-900">{val}</span>
                          <span className="text-xs text-gray-400">/ {c.max}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                        </div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: barColor }}>
                          {pct}%
                        </p>
                        {isExpanded && (
                          <p className="text-xs text-gray-500 mt-3 leading-relaxed border-t border-gray-200 pt-3">
                            {c.desc}
                            <br />
                            <span className="font-medium mt-1 inline-block" style={{ color: barColor }}>
                              {pct >= 75 ? 'Strong contributor to the overall score.' : pct >= 50 ? 'Moderate, room for improvement.' : 'Weak area pulling the score down.'}
                            </span>
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* AI Brief — chatbot style */}
          <AiBrief event={event} criteria={criteria} grade={grade} open={openSections.brief} onToggle={() => setOpenSections(p => ({ ...p, brief: !p.brief }))} />

          {/* Proposal details + sidebar — collapsible */}
          <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
            <button
              onClick={() => setOpenSections(p => ({ ...p, details: !p.details }))}
              className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer bg-white border-none hover:bg-gray-50/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 9h6M9 13h4M9 17h5" /></svg>
                </div>
                <div className="text-left">
                  <h2 className="text-sm font-bold text-gray-900">Proposal Details & Info</h2>
                  <p className="text-xs text-gray-400">Event details, quick info, and AI notes</p>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${openSections.details ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
            </button>

            <div className={`collapsible ${openSections.details ? 'open' : ''}`}>
              <div className="collapsible-inner">
                <div className="border-t border-gray-100">
                <div className="grid lg:grid-cols-[1fr_320px] gap-5 p-3 sm:p-5">
                  {/* Proposal details */}
                  <div className="border border-gray-200 rounded-grab-md overflow-hidden">
                    <div className="divide-y divide-gray-100">
                      <DetailRow label="Organization" value={event.organizer} />
                      <DetailRow label="Event" value={event.title} />
                      <DetailRow label="Type" value={isSmall ? 'Small Event (Promo Codes)' : 'Big Event (Partnership)'} />
                      <DetailRow label="Expected attendees" value={event.attendees?.toLocaleString()} />
                      <DetailRow label="Event date" value={formatDate(event.date)} />
                      <DetailRow label="Target audience" value={isSmall ? 'General community' : 'University students & young professionals'} />
                      <DetailRow label="Partnership type" value={isSmall ? 'Promotional codes' : 'Long-term partnership'} />
                      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
                        <span className="text-sm text-gray-500">Impact assessment</span>
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: POTENTIAL_COLOR[event.potential] }}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: POTENTIAL_COLOR[event.potential] }} />
                          {event.potential} impact
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sidebar */}
                  <div className="space-y-4">
                    <div className="border border-gray-200 rounded-grab-md p-4">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-3">Quick Info</h3>
                      <div className="space-y-3">
                        <MiniRow label="Stage" value={
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg ${
                            event.lifecycle === 'review' ? 'bg-gray-100 text-gray-600' :
                            event.lifecycle === 'waiting' ? 'bg-blue-50 text-blue-600' :
                            event.lifecycle === 'decision' ? 'bg-amber-50 text-amber-700' :
                            'bg-emerald-50 text-emerald-700'
                          }`}>{
                            event.lifecycle === 'review' ? 'To Review' :
                            event.lifecycle === 'waiting' ? 'Waiting on Reply' :
                            event.lifecycle === 'decision' ? 'Offer Sent' : 'Completed'
                          }</span>
                        } />
                        <MiniRow label="Date" value={formatDate(event.date)} />
                        <MiniRow label="Attendees" value={event.attendees?.toLocaleString()} />
                        {isSmall && event.promo && <MiniRow label="Promo codes" value={event.promo.toLocaleString()} />}
                        {event.reviewer && <MiniRow label="Reviewer" value={event.reviewer} />}
                      </div>
                    </div>

                    <div className="border border-gray-200 rounded-grab-md p-4">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-3">AI Notes</h3>
                      <div className="space-y-2">
                        <AiNote positive={criteria.audienceReach >= 20} text={`${event.attendees?.toLocaleString()} projected attendees`} />
                        <AiNote positive={criteria.brandVisibility >= 17} text="Good brand exposure opportunity" />
                        <AiNote positive={criteria.audienceFit >= 17} text="Demographic alignment with Grab users" />
                        <AiNote positive={event.potential !== 'Low'} text={`${event.potential} collaboration potential`} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </div>
          </div>

          {/* Action bar — changes based on lifecycle */}
          {event.lifecycle === 'decision' && (
            <div className="bg-white border border-green-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-grab-md bg-green-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Offer Sent</p>
                  <p className="text-xs text-gray-400 mt-0.5">Sent to {event.organizer}</p>
                </div>
              </div>
              <div className="bg-green-50 border border-green-100 rounded-grab-md px-4 py-3 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
                <p className="text-sm text-green-800">
                  <span className="font-semibold">Waiting for organizer response.</span> They'll review and accept or decline the offer.
                </p>
              </div>
            </div>
          )}
          {event.lifecycle === 'closed' && event.closedAs === 'success' && (
            <div className="bg-white border border-emerald-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-grab-md bg-emerald-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Partnership Confirmed</p>
                  <p className="text-xs text-gray-400 mt-0.5">{event.organizer} accepted the partnership offer for "{event.title}"</p>
                </div>
              </div>
            </div>
          )}
          {event.lifecycle === 'closed' && event.closedAs === 'declined' && (
            <div className="bg-white border border-red-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-grab-md bg-red-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Application Declined</p>
                  <p className="text-xs text-gray-400 mt-0.5">This application has been declined</p>
                </div>
              </div>
            </div>
          )}
          {event.lifecycle !== 'decision' && event.lifecycle !== 'closed' && (
            <div className="bg-white border border-gray-200 rounded-grab-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-gray-900">Team Decision</p>
                <p className="text-xs text-gray-400 mt-0.5">Choose how to proceed with this application</p>
              </div>
              <div className="grid grid-cols-3 md:flex md:items-center gap-2">
                <button
                  onClick={() => { setAction('rejected'); onUpdateLifecycle?.(event.id, 'closed', 'declined'); }}
                  className="px-3 sm:px-5 py-2.5 rounded-grab-md text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer bg-white"
                >
                  Reject
                </button>
                <button
                  onClick={() => setAction('ask-form')}
                  className="px-3 sm:px-5 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer bg-white"
                >
                  Ask for More
                </button>
                <button
                  onClick={() => { setAction('accepted'); onUpdateLifecycle?.(event.id, 'decision'); }}
                  className="px-3 sm:px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none"
                >
                  Provide Offer
                </button>
              </div>
            </div>
          )}
        </>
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

function DetailRow({ label, value }) {
  return (
    <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
}

function MiniRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-400">{label}</span>
      {typeof value === 'string' ? (
        <span className="text-xs font-semibold text-gray-700">{value}</span>
      ) : value}
    </div>
  );
}

function AiNote({ positive, text }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg p-2.5 ${positive ? 'bg-emerald-50' : 'bg-amber-50'}`}>
      <span className={`text-xs mt-px shrink-0 ${positive ? 'text-emerald-500' : 'text-amber-500'}`}>
        {positive ? '●' : '○'}
      </span>
      <span className={`text-xs ${positive ? 'text-emerald-700' : 'text-amber-700'}`}>{text}</span>
    </div>
  );
}

function RejectedScreen({ onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-red-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Proposal Declined</h2>
        <p className="text-sm text-gray-400 mt-1">The organizer has been notified</p>
      </div>
      <div className="bg-red-50 rounded-grab-md p-4 mb-5 border border-red-100">
        <p className="text-sm font-semibold text-red-800 mb-2">Reason sent to organizer</p>
        <ul className="text-sm text-red-700 list-disc pl-5 space-y-1">
          <li>Partnership objectives do not align with current priorities</li>
          <li>The proposed collaboration does not meet partnership criteria</li>
        </ul>
      </div>
      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Queue
        </button>
      </div>
    </div>
  );
}

function AskMoreForm({ event, onCancel, onSend }) {
  const [questions, setQuestions] = useState([
    'What specific benefits will Grab receive from this partnership?',
    'What promotional opportunities can your event provide?',
    'Can you provide more details about the expected audience reach?',
  ]);
  const [requestDocs, setRequestDocs] = useState(true);

  const updateQ = (i, val) => setQuestions(prev => prev.map((q, j) => j === i ? val : q));
  const removeQ = (i) => setQuestions(prev => prev.filter((_, j) => j !== i));
  const addQ = () => setQuestions(prev => [...prev, '']);

  const canSend = questions.some(q => q.trim() !== '');

  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-grab-md bg-blue-50 flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
        </div>
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Request More Information</h2>
          <p className="text-xs text-gray-400">Customize the questions to send to <span className="font-semibold text-gray-600">{event.organizer}</span></p>
        </div>
      </div>

      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Questions for the organizer</p>
        <div className="space-y-2.5">
          {questions.map((q, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-xs font-bold text-gray-300 mt-2.5 w-5 shrink-0 text-right">{i + 1}.</span>
              <input
                type="text"
                value={q}
                onChange={e => updateQ(i, e.target.value)}
                placeholder="Type your question..."
                className="flex-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition"
              />
              {questions.length > 1 && (
                <button
                  onClick={() => removeQ(i)}
                  className="mt-1.5 text-gray-300 hover:text-red-400 bg-transparent border-none cursor-pointer p-1 transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              )}
            </div>
          ))}
        </div>
        {questions.length < 6 && (
          <button
            onClick={addQ}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-blue-500 hover:text-blue-700 bg-transparent border-none cursor-pointer transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            Add question
          </button>
        )}
      </div>

      <div className="mb-5">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={requestDocs}
            onChange={e => setRequestDocs(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-sm text-gray-700">Request updated proposal document</span>
        </label>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-grab-md p-4 mb-5">
        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1.5">Preview</p>
        <p className="text-xs text-blue-800 leading-relaxed">
          The organizer will receive a notification with {questions.filter(q => q.trim()).length} question{questions.filter(q => q.trim()).length !== 1 ? 's' : ''}
          {requestDocs ? ' and a request to upload a revised proposal.' : '.'}
        </p>
      </div>

      <div className="flex items-center gap-3 justify-end">
        <button
          onClick={onCancel}
          className="px-5 py-2.5 rounded-grab-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none"
        >
          Cancel
        </button>
        <button
          onClick={onSend}
          disabled={!canSend}
          className={`px-5 py-2.5 rounded-grab-md text-sm font-semibold transition-colors cursor-pointer border-none ${
            canSend ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Send to Organizer
        </button>
      </div>
    </div>
  );
}

function ClarificationScreen({ onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-blue-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Questions Sent</h2>
        <p className="text-sm text-gray-400 mt-1">The organizer has been notified</p>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-grab-md px-4 py-3 mb-5 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shrink-0" />
        <p className="text-sm text-blue-800">
          <span className="font-semibold">Waiting for organizer response.</span> They'll see your questions and reply with more details.
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Queue
        </button>
      </div>
    </div>
  );
}

function generateBrief(event, criteria) {
  const isSmall = event.type === 'Small';
  const score = event.aiScore;
  const potential = event.potential;

  const companyBrief = `**${event.organizer}** is submitting a ${isSmall ? 'small event promo code request' : 'large-scale partnership proposal'} for their upcoming event "${event.title}", expecting around **${event.attendees?.toLocaleString()} attendees**${event.date ? ` on **${new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}**` : ''}.`;

  const offerBrief = isSmall
    ? `The organizer is requesting **${event.promo?.toLocaleString() || 'TBD'} promotional codes** for attendees. Grab provides discount codes and gets brand visibility through the event.`
    : `The organizer is proposing a full partnership with on-site Grab branding, transportation discounts for attendees, and social media promotion.`;

  const strengths = [];
  const concerns = [];

  if (criteria.audienceReach >= 20) strengths.push('Strong audience reach with significant scale to generate brand exposure.');
  else concerns.push('Limited audience reach. The event may not generate enough visibility to justify the partnership.');

  if (criteria.audienceFit >= 17) strengths.push('Good demographic fit. The event audience aligns well with Grab\'s target users.');
  else concerns.push('Weak audience fit. The attendee profile doesn\'t closely match Grab\'s core user base.');

  if (criteria.brandVisibility >= 17) strengths.push('High brand visibility with multiple opportunities for logo placement and digital mentions.');
  else concerns.push('Limited brand visibility. There may not be enough exposure opportunities for Grab\'s brand.');

  if (criteria.partnershipPotential >= 14) strengths.push('Good long-term potential. This could lead to repeat collaborations.');
  else concerns.push('Low repeat potential. This looks like a one-time engagement with limited strategic value.');

  let recommendation;
  if (score >= 75) recommendation = `With a score of **${score}/100**, this is a **strong candidate**. I recommend moving forward with an offer. The benefits outweigh the risks and this aligns well with Grab\'s partnership goals.`;
  else if (score >= 55) recommendation = `Scoring **${score}/100**, this is a **moderate candidate**. It has some promising aspects but also areas of concern. Consider requesting more details before making a final decision.`;
  else recommendation = `At **${score}/100**, this is a **weak candidate**. The proposal doesn\'t strongly align with Grab\'s current partnership criteria. I\'d suggest declining unless the organizer can address the key concerns.`;

  return { companyBrief, offerBrief, strengths, concerns, recommendation };
}

function MdText({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**')
      ? <strong key={i} className="font-semibold text-gray-900">{p.slice(2, -2)}</strong>
      : <span key={i}>{p}</span>
  );
}

function AiBrief({ event, criteria, grade, open, onToggle }) {
  const brief = generateBrief(event, criteria);

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer bg-white border-none hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
          </div>
          <div className="text-left">
            <h2 className="text-sm font-bold text-gray-900">AI Partnership Brief</h2>
            <p className="text-xs text-gray-400">Automated analysis of this application</p>
          </div>
        </div>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
      </button>

      <div className={`collapsible ${open ? 'open' : ''}`}>
        <div className="collapsible-inner">
          <div className="p-4 sm:p-6 space-y-4 border-t border-gray-100">
        {/* Company overview */}
        <ChatBubble label="Company & Event">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.companyBrief} /></p>
        </ChatBubble>

        {/* What they offer */}
        <ChatBubble label="What They're Proposing">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.offerBrief} /></p>
        </ChatBubble>

        {/* Strengths */}
        {brief.strengths.length > 0 && (
          <ChatBubble label="Strengths" accent="green">
            <ul className="space-y-1.5">
              {brief.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-emerald-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
                  <span><MdText text={s} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}

        {/* Concerns */}
        {brief.concerns.length > 0 && (
          <ChatBubble label="Concerns" accent="amber">
            <ul className="space-y-1.5">
              {brief.concerns.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-amber-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                  <span><MdText text={c} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}

        {/* Recommendation */}
        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0 mt-0.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-1">AI Recommendation</p>
              <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.recommendation} /></p>
            </div>
          </div>
        </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ label, accent, children }) {
  const bg = accent === 'green' ? 'bg-emerald-50 border-emerald-100' : accent === 'amber' ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100';
  return (
    <div className={`rounded-grab-md border p-4 ${bg}`}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">{label}</p>
      {children}
    </div>
  );
}

function AcceptedScreen({ event, onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-emerald-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Offer Sent!</h2>
        <p className="text-sm text-gray-400 mt-1">Partnership offer for {event.title}</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <div className="border border-gray-200 rounded-grab-md p-4">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-2">Grab provides</p>
          <ul className="text-sm text-gray-600 space-y-1.5">
            <li className="flex items-center gap-2"><span className="text-emerald-500 text-xs">✓</span> Promotional codes for attendees</li>
            <li className="flex items-center gap-2"><span className="text-emerald-500 text-xs">✓</span> Transportation discounts</li>
            <li className="flex items-center gap-2"><span className="text-emerald-500 text-xs">✓</span> Brand promotional support</li>
          </ul>
        </div>
        <div className="border border-gray-200 rounded-grab-md p-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Expected from organizer</p>
          <ul className="text-sm text-gray-600 space-y-1.5">
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Grab logo placement</li>
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Social media promotion</li>
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Brand visibility at event</li>
          </ul>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-grab-md px-4 py-3 mb-5 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
        <p className="text-sm text-green-800">
          <span className="font-semibold">Offer sent to organizer.</span> Waiting for them to review and respond.
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Review Queue
        </button>
      </div>
    </div>
  );
}
