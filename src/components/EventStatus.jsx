import { useState } from 'react';
import CollapsibleText from './CollapsibleText';
import DocumentList, { PreviewModal, EyeIcon } from './DocumentList';
import { DiscussionThread, DiscussionNote } from './DiscussionThread';
import { getThread } from '../data/discussion';

// Demo helper for the Discussion reply: answers Grab's default questions and attaches
// the sample updated proposal (public/samples/…pdf), so a demo needs only "Send".
const SAMPLE_REPLY = `Hi Grab Partnerships team,

Thank you for reviewing our proposal. Please find our answers below. The updated proposal is attached with full details.

1. What Grab will receive
• Ride demand: we expect around 1,200 of our 2,000 attendees (about 60%) to travel by ride-hailing. We will set up a dedicated GrabCar / GrabBike pick-up zone at the main gate.
• New users: every attendee gets an exclusive first-ride code and a GrabFood code.
• Clear results: within two weeks of the event, we will share a report on code redemptions, pick-up zone trips and booth visits.

2. Promotional opportunities
• Grab branding on the main stage, with "Ride with Grab" mentions from the MC throughout the day
• A 6×3 m Grab booth in the food court, next to the GrabFood partner stalls
• Grab logo on tickets, wristbands and all printed materials
• Four co-branded social posts and one sponsored story series

3. Audience reach
• On site: 2,000 students aged 18–25 from 12 universities across Phnom Penh
• Online: 50K+ combined followers, about 120K expected impressions
• Momentum: last year's festival drew 1,600 people, and 900 have already registered for 2027

We're happy to adjust any of these to fit Grab's goals. Looking forward to working together!

Best regards,
Southeast Asia Events Co.`;

const SAMPLE_REPLY_FILE = {
  name: 'Updated_Proposal_National_Youth_Festival.pdf',
  url: `${import.meta.env.BASE_URL}samples/Updated_Proposal_National_Youth_Festival.pdf`,
};

export default function EventStatus({ event, onBack, onRespond, onOfferResponse, onNegotiate }) {
  const [offerResponded, setOfferResponded] = useState(null);
  const [negotiating, setNegotiating] = useState(false);
  const [negotiationText, setNegotiationText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState(null);
  const [previewReply, setPreviewReply] = useState(false);
  const [activeTab, setActiveTab] = useState('details');

  const e = event || { title: 'Unknown Event', organizer: '—', attendees: 0, date: '' };
  const thread = getThread(e);
  const awaitingMyReply = e.lifecycle === 'waiting' && thread[thread.length - 1]?.from !== 'organizer';
  const grabReviewingReply = thread[thread.length - 1]?.from === 'organizer' && e.lifecycle === 'review';

  function statusLabel() {
    if (offerResponded === 'accepted') return { text: 'Accepted', bg: 'bg-emerald-400', dot: 'bg-emerald-300' };
    if (offerResponded === 'declined') return { text: 'Declined', bg: 'bg-red-400', dot: 'bg-red-300' };
    if (e.lifecycle === 'review') return { text: 'Under review', bg: 'bg-blue-400', dot: 'bg-blue-300' };
    if (e.lifecycle === 'waiting') return { text: 'In discussion', bg: 'bg-amber-400', dot: 'bg-amber-300' };
    if (e.lifecycle === 'decision') return { text: 'Offer received', bg: 'bg-purple-400', dot: 'bg-purple-300' };
    if (e.closedAs === 'success') return { text: 'Accepted', bg: 'bg-emerald-400', dot: 'bg-emerald-300' };
    if (e.closedAs === 'declined') return { text: 'Declined', bg: 'bg-red-400', dot: 'bg-red-300' };
    return { text: 'Under review', bg: 'bg-blue-400', dot: 'bg-blue-300' };
  }

  const status = statusLabel();
  const effectiveLifecycle = offerResponded ? 'closed' : e.lifecycle;
  const hasReviewed = e.lifecycle !== 'review';
  const discussionCount = awaitingMyReply ? 1 : 0;
  const grade = e.aiScore != null ? getScoreGrade(e.aiScore) : null;

  const steps = [
    { label: 'Submitted', done: true },
    { label: 'Review', done: hasReviewed, active: effectiveLifecycle === 'review' },
    { label: 'Discussion', done: effectiveLifecycle === 'decision' || effectiveLifecycle === 'closed', active: effectiveLifecycle === 'waiting' },
    { label: 'Decision', done: effectiveLifecycle === 'closed', active: effectiveLifecycle === 'decision' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 animate-page">
      {/* Back */}
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 mb-5 bg-transparent border-none cursor-pointer transition-colors group">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="transition-transform group-hover:-translate-x-0.5"><path d="M10 13l-5-5 5-5" /></svg>
        Back to applications
      </button>

      {/* ── Hero ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-6 animate-fade-in stagger-1">
        <div className="px-6 pt-6 pb-5">
          {/* Title row */}
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight mb-1">{e.title}</h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm text-gray-400">{e.organizer}</span>
                <span className="text-gray-200">·</span>
                <span className="text-xs text-gray-400 font-mono">{e.refId}</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ring-1 ${
              e.lifecycle === 'review' ? 'bg-blue-50 text-blue-700 ring-blue-200' :
              e.lifecycle === 'waiting' ? 'bg-amber-50 text-amber-700 ring-amber-200' :
              e.lifecycle === 'decision' ? 'bg-purple-50 text-purple-700 ring-purple-200' :
              e.closedAs === 'success' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' :
              e.closedAs === 'declined' ? 'bg-red-50 text-red-600 ring-red-200' :
              'bg-blue-50 text-blue-700 ring-blue-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${status.dot} animate-pulse`} />
              {status.text}
            </span>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <LightStatCard label="Event Date" value={formatDate(e.date)} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>} />
            <LightStatCard label="Attendees" value={e.attendees?.toLocaleString() || '—'} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>} />
            <LightStatCard label="Location" value={e.location || '—'} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>} />
            {hasReviewed && grade ? (
              <div className={`rounded-xl px-3.5 py-3 border ${grade.border} ${grade.bg}`}>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">AI Score</p>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-extrabold ${grade.color}`}>{e.aiScore}</span>
                  <span className={`text-xs font-semibold ${grade.color}`}>{grade.label}</span>
                </div>
                <div className="mt-1.5 w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full animate-bar ${grade.bar}`} style={{ width: `${e.aiScore}%` }} />
                </div>
              </div>
            ) : (
              <LightStatCard label="Sponsorship" value={e.sponsorshipType || '—'} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>} />
            )}
          </div>
        </div>

        {/* Progress stepper */}
        <div className="px-6 py-4 bg-gray-50/60 border-t border-gray-100">
          <div className="flex items-center">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center flex-1 last:flex-none">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                    s.done ? 'bg-[#00B14F] text-white shadow-sm shadow-[#00B14F]/25'
                    : s.active ? 'bg-white text-[#00B14F] ring-2 ring-[#00B14F] animate-step-pulse'
                    : 'bg-gray-100 text-gray-400'
                  }`}>
                    {s.done ? <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg> : i + 1}
                  </div>
                  <span className={`text-xs font-semibold hidden sm:inline ${s.done ? 'text-[#00875A]' : s.active ? 'text-[#00B14F]' : 'text-gray-400'}`}>{s.label}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-[2px] mx-3 rounded-full transition-all ${s.done ? 'bg-[#00B14F]' : 'bg-gray-100'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tabs (same card style as the admin review page) ── */}
      <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden animate-fade-in stagger-2">
        <div className={`flex ${activeTab === 'discussion' ? 'border-b border-gray-200' : ''}`}>
          <TabBtn
            active={activeTab === 'details'}
            onClick={() => setActiveTab('details')}
            label="Event Details"
            icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>}
          />
          <TabBtn
            active={activeTab === 'discussion'}
            onClick={() => setActiveTab('discussion')}
            label="Discussion"
            badge={discussionCount}
            icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>}
          />
        </div>

        {/* ── Tab: Discussion ── */}
        {activeTab === 'discussion' && (
          <div className="p-5 space-y-5 animate-fade-in" key="discussion">
            <DiscussionThread
              event={e}
              viewer="organizer"
            hidePendingOffer={e.lifecycle === 'decision' && !offerResponded}
              emptyText={e.lifecycle === 'review' ? 'Your proposal is under review. If Grab needs more information, their questions will appear here.' : null}
            />

            {previewReply && replyFile && <PreviewModal doc={replyFile} onClose={() => setPreviewReply(false)} />}

            {awaitingMyReply && <DiscussionNote tone="amber">Waiting for your response</DiscussionNote>}

            {awaitingMyReply && (
                <div className="animate-bubble bubble-delay-2">
                  <div className="flex gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shrink-0 shadow-sm">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-sm font-bold text-gray-800">Your response</p>
                        {/* Demo helper: fills a ready-made answer and attaches the sample updated proposal */}
                        <button
                          type="button"
                          onClick={() => { setReplyText(SAMPLE_REPLY); setReplyFile(SAMPLE_REPLY_FILE); }}
                          className="text-[11px] font-medium text-gray-500 hover:text-gray-800 border border-dashed border-gray-300 hover:border-gray-400 bg-white rounded-lg px-2.5 py-1 cursor-pointer transition-colors"
                        >
                          Fill sample
                        </button>
                      </div>
                      <div className="bg-white rounded-2xl rounded-tl-lg shadow-sm border border-gray-200 overflow-hidden transition-all focus-within:border-[#00B14F] focus-within:shadow-md focus-within:shadow-[#00B14F]/5">
                        <textarea
                          rows={10}
                          value={replyText}
                          onChange={ev => setReplyText(ev.target.value)}
                          placeholder="Type your answers here..."
                          className="w-full min-h-[240px] px-5 pt-4 pb-2 text-sm leading-relaxed text-gray-900 placeholder:text-gray-300 bg-transparent border-none outline-none resize-y"
                        />
                        <div className="flex items-center justify-between px-4 py-3 bg-gray-50/80 border-t border-gray-100">
                          <div>
                            {!replyFile ? (
                              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-[#00B14F] transition-colors rounded-lg hover:bg-[#00B14F]/5 px-2.5 py-1.5 -ml-2.5">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" /></svg>
                                Attach file
                                <input type="file" className="hidden" onChange={ev => {
                                  const f = ev.target.files?.[0];
                                  if (f) setReplyFile({ name: f.name, url: URL.createObjectURL(f) });
                                }} />
                              </label>
                            ) : (
                              <div className="flex items-center gap-2 text-xs bg-emerald-50 px-2.5 py-1.5 rounded-lg">
                                <svg width="12" height="12" viewBox="0 0 16 16" fill="#00B14F"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
                                <span className="text-emerald-700 font-medium max-w-[160px] truncate">{replyFile.name}</span>
                                {replyFile.url && (
                                  <button type="button" onClick={() => setPreviewReply(true)} title="Preview" aria-label={`Preview ${replyFile.name}`} className="text-emerald-500 hover:text-emerald-800 bg-transparent border-none cursor-pointer p-0 flex">
                                    <EyeIcon size={14} />
                                  </button>
                                )}
                                <button onClick={() => setReplyFile(null)} className="text-emerald-400 hover:text-red-500 bg-transparent border-none cursor-pointer">
                                  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                                </button>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => { onRespond?.(e.id, { text: replyText, fileName: replyFile?.name || '', fileUrl: replyFile?.url || '' }); setReplyText(''); setReplyFile(null); }}
                            disabled={!replyText.trim() && !replyFile}
                            className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-none flex items-center gap-1.5 ${
                              replyText.trim() || replyFile
                                ? 'bg-gradient-to-r from-[#00B14F] to-[#009E47] text-white shadow-sm shadow-[#00B14F]/25 hover:shadow-md hover:shadow-[#00B14F]/30'
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            Send
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
            )}

            {grabReviewingReply && <DiscussionNote tone="blue">Grab is reviewing your response. You'll hear back soon.</DiscussionNote>}

            {/* Offer */}
            {e.lifecycle === 'decision' && !offerResponded && (
              <div className="flex gap-3 animate-bubble">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00B14F] to-[#007A3D] flex items-center justify-center shrink-0 shadow-sm shadow-[#00B14F]/20">
                  <span className="text-[11px] font-bold text-white">G</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-bold text-gray-800">Grab Partnership Team</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-600 font-bold">Offer</span>
                  </div>
                  <div className="bg-white rounded-2xl rounded-tl-lg shadow-sm border border-purple-100 overflow-hidden">
                    <div className="p-5">
                      <div className="mb-4">
                        <p className="text-base font-bold text-gray-900">
                          {e.offer ? `${e.offer.level} Partnership Offer` : 'Partnership Offer'}
                        </p>
                        {e.offer?.letter ? (
                          <p className="text-sm text-gray-600 mt-2 leading-relaxed whitespace-pre-wrap">{e.offer.letter}</p>
                        ) : (
                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                          Thank you for proposing <strong className="text-gray-800">{e.title}</strong>. After reviewing your application, we're pleased to offer
                          {e.offer ? <> a <strong className="text-gray-800">{e.offer.level.toLowerCase()} partnership</strong></> : ' a partnership'}.
                          Here's what Grab will contribute, what we ask in return, and how we'll get started.
                        </p>
                        )}
                      </div>
                      {e.offer ? (
                        <div className="space-y-4 mb-5">
                          {e.offer.grabProvides.length > 0 && (
                            <div className="space-y-2.5">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Grab provides</p>
                              {e.offer.grabProvides.map((t, i) => <OfferItem key={i} text={t} />)}
                            </div>
                          )}
                          {e.offer.schemes.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Promo schemes</p>
                              {e.offer.schemes.map((sc, i) => (
                                <div key={i} className="flex items-start justify-between gap-3 bg-gray-50 rounded-lg px-3 py-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-gray-800">{sc.service}</p>
                                    <p className="text-xs text-gray-500">{sc.description} · {sc.details}</p>
                                  </div>
                                  <span className="text-sm font-bold text-gray-800 shrink-0">{sc.estimatedValue}</span>
                                </div>
                              ))}
                              <p className="text-xs text-gray-500 text-right">Est. total value <strong className="text-[#00875A]">${e.offer.totalValue.toLocaleString()}</strong></p>
                            </div>
                          )}
                          {e.offer.schemes.length === 0 && e.offer.totalValue > 0 && (
                            <p className="text-xs text-gray-500 text-right">Est. total value <strong className="text-[#00875A]">${e.offer.totalValue.toLocaleString()}</strong></p>
                          )}
                          {e.offer.organizerProvides.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">In return, we ask for</p>
                              <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
                                {e.offer.organizerProvides.map((t, i) => <li key={i}>{t}</li>)}
                              </ul>
                            </div>
                          )}
                          {e.offer.notes && (
                            <p className="text-sm text-gray-600 bg-amber-50/60 border border-amber-100 rounded-lg px-3 py-2 whitespace-pre-wrap">{e.offer.notes}</p>
                          )}
                          {(e.offer.duration || e.offer.nextSteps?.length > 0) && (
                            <div className="grid sm:grid-cols-2 gap-3">
                              {e.offer.duration && (
                                <div className="bg-gray-50 rounded-lg px-3 py-2.5">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Duration</p>
                                  <p className="text-sm text-gray-700">{e.offer.duration}</p>
                                </div>
                              )}
                              {e.offer.nextSteps?.length > 0 && (
                                <div className="bg-gray-50 rounded-lg px-3 py-2.5">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Next steps</p>
                                  <ol className="text-sm text-gray-700 list-decimal pl-4 space-y-0.5">
                                    {e.offer.nextSteps.map((st, i) => <li key={i}>{st}</li>)}
                                  </ol>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                      <div className="space-y-2.5 mb-5">
                        <OfferItem text={`GrabRide promo codes for your ${e.attendees ? e.attendees.toLocaleString() + ' ' : ''}attendees travelling to ${e.location || 'the event'}`} />
                        <OfferItem text="Grab branding and logo placement on event materials and at the venue" />
                        <OfferItem text="Promotion of the event to nearby Grab users through in-app placements" />
                        <p className="text-xs text-gray-400 pt-1">Full terms will be shared in the partnership agreement after you accept.</p>
                      </div>
                      )}
                    </div>
                    {negotiating ? (
                      <div className="px-5 py-4 bg-gray-50/70 border-t border-gray-100 space-y-3">
                        <div>
                          <p className="text-sm font-bold text-gray-800">Request changes</p>
                          <p className="text-xs text-gray-400">Tell Grab what you'd like adjusted. Your message goes to the Discussion tab and Grab will send a revised offer.</p>
                        </div>
                        <textarea
                          rows={3}
                          value={negotiationText}
                          onChange={ev => setNegotiationText(ev.target.value)}
                          placeholder="e.g. Could the GrabRide discount run for 3 days instead of 1, and could the cash contribution be $4,000?"
                          className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F] focus:ring-1 focus:ring-[#00B14F]/20 resize-y"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => { setNegotiating(false); setNegotiationText(''); }}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-500 hover:text-gray-700 bg-transparent border-none cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => { onNegotiate?.(e.id, negotiationText.trim()); setNegotiating(false); setNegotiationText(''); }}
                            disabled={!negotiationText.trim()}
                            className={`px-5 py-2 rounded-xl text-sm font-bold border-none transition-colors ${
                              negotiationText.trim() ? 'bg-[#00B14F] text-white hover:bg-[#009E47] cursor-pointer' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            Send request
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 px-5 py-4 bg-gray-50/70 border-t border-gray-100">
                        <button
                          onClick={() => { setOfferResponded('accepted'); onOfferResponse?.(e.id, true); }}
                          className="py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-[#00B14F] to-[#009E47] text-white hover:shadow-lg hover:shadow-[#00B14F]/20 transition-all cursor-pointer border-none shadow-sm"
                        >
                          Accept Offer
                        </button>
                        <button
                          onClick={() => setNegotiating(true)}
                          className="py-2.5 rounded-xl text-sm font-semibold bg-white text-[#00875A] hover:bg-green-50 transition-all cursor-pointer border border-[#00B14F]/30"
                        >
                          Request Changes
                        </button>
                        <button
                          onClick={() => { setOfferResponded('declined'); onOfferResponse?.(e.id, false); }}
                          className="py-2.5 rounded-xl text-sm font-semibold bg-white text-gray-600 hover:bg-gray-50 transition-all cursor-pointer border border-gray-200"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {e.lifecycle === 'decision' && offerResponded === 'accepted' && <Banner color="emerald" title="Offer accepted" desc="Great! Grab will reach out with next steps soon." />}
            {e.lifecycle === 'decision' && offerResponded === 'declined' && <Banner color="red" title="Offer declined" desc="No worries. Feel free to apply again in the future." />}
            {e.lifecycle === 'closed' && e.closedAs === 'success' && <Banner color="emerald" title="Partnership confirmed" desc="Congratulations! The Grab team will be in touch." />}
            {e.lifecycle === 'closed' && e.closedAs === 'declined' && <DeclinedBanner event={e} />}
          </div>
        )}
      </div>

      {/* ── Tab: Event Details ── */}
      {activeTab === 'details' && (
        <div className="space-y-5 animate-tab" key="details">
          {/* Info grid */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in stagger-1">
            <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 9h6M9 13h4" /></svg>
              </div>
              <h2 className="text-sm font-bold text-gray-800">Event Information</h2>
            </div>
            <div className="px-6 py-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
                <InfoTile icon="org" label="Organization" value={e.organizer} />
                <InfoTile icon="date" label="Event date" value={formatDate(e.date)} />
                <InfoTile icon="people" label="Expected attendees" value={e.attendees?.toLocaleString()} />
                <InfoTile icon="pin" label="Location" value={e.location} />
                <InfoTile icon="target" label="Target audience" value={e.targetAudience} />
                <InfoTile icon="tag" label="Sponsorship type" value={e.sponsorshipType} pill />
                <InfoTile icon="money" label="Event budget" value={e.eventBudget} />
                <InfoTile icon="clock" label="Submitted" value={e.receivedAgo} />
              </div>
              {e.description && (
                <div className="mt-4 pt-4 border-t border-gray-50">
                  <CollapsibleText
                    key={e.id}
                    label="Event description"
                    text={e.description}
                    labelClass="text-xs font-bold text-gray-700 uppercase tracking-wide"
                    textClass="text-sm text-gray-600 leading-relaxed"
                  />
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-gray-50">
                <p className="text-xs font-bold text-gray-700 uppercase tracking-wide mb-2">Supporting documents</p>
                <DocumentList documents={e.documents} source={e} />
              </div>
            </div>
          </div>

          {/* Mutual benefits */}
          {(e.whatYouOffer || e.whatGrabGets) && (
            <div className="grid sm:grid-cols-2 gap-4 animate-fade-in stagger-2">
              {e.whatYouOffer && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-200">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                    </div>
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-wide">What you offer Grab</p>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{e.whatYouOffer}</p>
                </div>
              )}
              {e.whatGrabGets && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center shadow-sm shadow-purple-200">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></svg>
                    </div>
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-wide">What you expect from Grab</p>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{e.whatGrabGets}</p>
                </div>
              )}
            </div>
          )}

          {/* What to expect — review only */}
          {effectiveLifecycle === 'review' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in stagger-3">
              <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-50 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                </div>
                <h2 className="text-sm font-bold text-gray-800">What happens next</h2>
              </div>
              <div className="px-6 py-5 space-y-4">
                <TimelineItem color="green" title="Grab reviews your proposal" desc="The team evaluates event details and audience fit" active />
                <TimelineItem color="gray" title="Discussion may start" desc="Grab might ask questions — check the Discussion tab" />
                <TimelineItem color="gray" title="Offer or decision" desc="You'll receive an offer or outcome notification" />
              </div>
            </div>
          )}

          {/* Closed banners */}
          {e.lifecycle === 'closed' && e.closedAs === 'success' && (
            <Banner color="emerald" title="Partnership accepted" desc="Your partnership with Grab is confirmed. The team will be in touch." />
          )}
          {e.lifecycle === 'closed' && e.closedAs === 'declined' && <DeclinedBanner event={e} />}
        </div>
      )}

    </div>
  );
}

/* ── Components ── */

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getScoreGrade(score) {
  if (score >= 85) return { label: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', bar: 'bg-emerald-500' };
  if (score >= 70) return { label: 'Good', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', bar: 'bg-blue-500' };
  if (score >= 50) return { label: 'Fair', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', bar: 'bg-amber-500' };
  return { label: 'Low', color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100', bar: 'bg-red-400' };
}

function LightStatCard({ label, value, icon }) {
  return (
    <div className="rounded-xl px-3.5 py-3 bg-gray-50 border border-gray-100">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-gray-400">{icon}</span>
        <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{label}</p>
      </div>
      <p className="text-sm font-bold text-gray-800 truncate">{value}</p>
    </div>
  );
}

function TabBtn({ active, onClick, label, badge, icon }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-none cursor-pointer transition-colors relative ${
        active ? 'text-[#00875A] bg-white' : 'text-gray-500 bg-transparent hover:text-gray-700 hover:bg-gray-50'
      }`}
    >
      <span className={active ? 'text-[#00B14F]' : 'text-gray-400'}>{icon}</span>
      {label}
      {badge > 0 && (
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#00B14F] text-white text-[10px] font-bold flex items-center justify-center">{badge}</span>
      )}
      {active && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#00B14F]" />}
    </button>
  );
}

const INFO_ICONS = {
  org: <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" />,
  date: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  people: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></>,
  pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></>,
  target: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>,
  tag: <><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><circle cx="7" cy="7" r="1.5" /></>,
  money: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
};

// One fact in the Event Information grid: icon, small label, bold value.
function InfoTile({ icon, label, value, pill }) {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <div className="hidden sm:flex w-8 h-8 rounded-lg bg-[#00B14F]/[0.08] text-[#00875A] items-center justify-center shrink-0">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{INFO_ICONS[icon]}</svg>
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
        {pill && value ? (
          <span className="inline-block mt-1 text-xs font-semibold text-[#00875A] bg-[#00B14F]/10 px-2 py-0.5 rounded-md">{value}</span>
        ) : (
          <p className="text-sm font-semibold text-gray-900 mt-0.5 break-words">{value || '—'}</p>
        )}
      </div>
    </div>
  );
}

function TimelineItem({ color, title, desc, active }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-[#00B14F]/10' : 'bg-gray-50'}`}>
        <div className={`w-2.5 h-2.5 rounded-full ${active ? 'bg-[#00B14F] animate-pulse' : 'bg-gray-200'}`} />
      </div>
      <div>
        <p className={`text-sm font-semibold ${active ? 'text-gray-800' : 'text-gray-400'}`}>{title}</p>
        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function OfferItem({ text }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center shrink-0 mt-0.5">
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>
      </div>
      <span className="text-sm text-gray-700">{text}</span>
    </div>
  );
}

function DeclinedBanner({ event }) {
  if (!event.rejection) {
    return event.offer
      ? <Banner color="red" title="Offer declined" desc="You declined Grab's offer. Feel free to apply again for future events." />
      : <Banner color="red" title="Application declined" desc="Grab wasn't able to move forward. You can apply again for future events." />;
  }
  return (
    <Banner color="red" title="Application declined" desc={event.rejection.message || "Grab wasn't able to move forward with this application."}>
      {event.rejection.reasons?.length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-bold text-red-700 uppercase tracking-wide mb-1">Reasons</p>
          <ul className="text-sm text-gray-700 list-disc pl-5 space-y-0.5">
            {event.rejection.reasons.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </div>
      )}
    </Banner>
  );
}

function Banner({ color, title, desc, children }) {
  const isGreen = color === 'emerald';
  return (
    <div className={`rounded-2xl border p-5 flex items-start gap-3 animate-fade-in ${
      isGreen ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'
    }`}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isGreen ? 'bg-emerald-100' : 'bg-red-100'}`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={isGreen ? '#10b981' : '#ef4444'} strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10" />
          <path d={isGreen ? 'M9 12l2 2 4-4' : 'M15 9l-6 6M9 9l6 6'} />
        </svg>
      </div>
      <div>
        <p className="text-sm font-bold text-gray-800">{title}</p>
        <p className="text-sm text-gray-600 mt-0.5">{desc}</p>
        {children}
      </div>
    </div>
  );
}
