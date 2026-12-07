import { useState } from 'react';

const POTENTIAL_COLOR = { High: '#10b981', Medium: '#f59e0b', Low: '#ef4444' };

export default function AdminReview({ event, onBack }) {
  const [action, setAction] = useState(null);

  if (!event) return null;

  const isSmall = event.type === 'Small';

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Back + Header row */}
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back to Applications
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-gray-900">{event.title}</h1>
          <span className="text-xs font-semibold px-2.5 py-1 rounded" style={{
            backgroundColor: POTENTIAL_COLOR[event.potential] + '18',
            color: POTENTIAL_COLOR[event.potential],
          }}>
            {event.potential} Potential
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-500 font-medium">{event.type} Event</span>
        </div>
        <span className="text-sm text-gray-400">by {event.organizer}</span>
      </div>

      {/* Action result screens */}
      {action === 'rejected' && <RejectedScreen onBack={onBack} />}
      {action === 'clarification' && <ClarificationScreen onBack={onBack} />}
      {action === 'accepted' && <AcceptedScreen event={event} onBack={onBack} />}

      {/* Main review content — two column */}
      {!action && (
        <>
          <div className="grid lg:grid-cols-3 gap-5 mb-5">
            {/* Left column — AI Score compact */}
            <div className="lg:col-span-1 flex flex-col gap-5">
              {/* Score card */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">AI Potential Score</p>
                <div className="flex items-end gap-1 mb-3">
                  <span className="text-4xl font-bold text-gray-900 leading-none">{event.aiScore}</span>
                  <span className="text-sm text-gray-400 mb-0.5">/100</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden mb-4">
                  <div className="h-full rounded-full transition-all" style={{
                    width: `${event.aiScore}%`,
                    backgroundColor: POTENTIAL_COLOR[event.potential],
                  }} />
                </div>
                <div className="space-y-2">
                  <EvalItem color="#10b981" text={`${event.attendees?.toLocaleString()} expected attendees`} />
                  <EvalItem color="#3b82f6" text="Strong brand visibility" />
                  <EvalItem color="#8b5cf6" text="Relevant audience segment" />
                  <EvalItem color="#f59e0b" text="Collaboration potential" />
                </div>
              </div>

              {/* Quick stats */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Quick Stats</p>
                <div className="space-y-3">
                  <StatRow label="Status" value={event.status} />
                  <StatRow label="Date" value={formatDate(event.date)} />
                  <StatRow label="Attendees" value={event.attendees?.toLocaleString()} />
                  {isSmall && event.promo && <StatRow label="Promo codes" value={event.promo.toLocaleString()} />}
                  {!isSmall && <StatRow label="Partnership" value="Long-term" />}
                </div>
              </div>
            </div>

            {/* Right column — Proposal details */}
            <div className="lg:col-span-2 flex flex-col gap-5">
              {/* Proposal Summary table */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">Proposal Summary</p>
                  <span className="text-xs text-gray-400">Source: application and AI evaluation</span>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left font-medium text-gray-500 px-5 py-2.5 w-1/3">Information</th>
                      <th className="text-left font-medium text-gray-500 px-5 py-2.5">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    <SummaryRow label="Organization" value={event.organizer} />
                    <SummaryRow label="Event name" value={event.title} />
                    <SummaryRow label="Event type" value={isSmall ? 'Small Event — Promo Code Request' : 'Big Event — Partnership Proposal'} />
                    <SummaryRow label="Expected attendees" value={event.attendees?.toLocaleString()} />
                    <SummaryRow label="Event date" value={formatDate(event.date)} />
                    <SummaryRow label="Event duration" value="1 day" />
                    <SummaryRow label="Target audience" value={isSmall ? 'General community' : 'University students & young professionals'} />
                    <SummaryRow label="Partnership type" value={isSmall ? 'Promotional codes' : 'Long-term partnership'} />
                    <SummaryRow label="Impact assessment" value={
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: POTENTIAL_COLOR[event.potential] }} />
                        {event.potential} impact
                      </span>
                    } last />
                  </tbody>
                </table>
              </div>

              {/* AI Evaluation notes */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-sm font-semibold text-gray-900 mb-3">AI Evaluation Notes</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <NoteCard title="Audience Reach" desc={`${event.attendees?.toLocaleString()} projected attendees with strong local presence`} positive />
                  <NoteCard title="Brand Visibility" desc="High exposure through event branding and digital channels" positive />
                  <NoteCard title="Audience Fit" desc="Target demographic aligns well with Grab's user base" positive={event.aiScore > 60} />
                  <NoteCard title="Growth Potential" desc={`${event.potential} potential for long-term partnership and repeat collaboration`} positive={event.potential !== 'Low'} />
                </div>
              </div>
            </div>
          </div>

          {/* Action bar — full width, inline buttons */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-gray-900">Grab Team Actions</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAction('rejected')}
                className="px-5 py-2 rounded-md text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
              >
                Reject
              </button>
              <button
                onClick={() => setAction('clarification')}
                className="px-5 py-2 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Ask for More
              </button>
              <button
                onClick={() => setAction('accepted')}
                className="px-5 py-2 rounded-md text-sm font-semibold bg-grab-green text-white hover:bg-grab-green-dark transition-colors"
              >
                Provide Offer
              </button>
            </div>
          </div>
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

function EvalItem({ color, text }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-sm text-gray-600">{text}</span>
    </div>
  );
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

function NoteCard({ title, desc, positive }) {
  return (
    <div className={`rounded-lg p-3 border ${positive ? 'bg-green-50 border-green-100' : 'bg-amber-50 border-amber-100'}`}>
      <div className="flex items-center gap-1.5 mb-1">
        <span className={`text-xs ${positive ? 'text-green-600' : 'text-amber-600'}`}>
          {positive ? '✓' : '!'}
        </span>
        <p className={`text-xs font-semibold ${positive ? 'text-green-800' : 'text-amber-800'}`}>{title}</p>
      </div>
      <p className={`text-xs ${positive ? 'text-green-700' : 'text-amber-700'}`}>{desc}</p>
    </div>
  );
}

function SummaryRow({ label, value, last }) {
  return (
    <tr className={last ? '' : 'border-b border-gray-100'}>
      <td className="px-5 py-2.5 text-gray-500">{label}</td>
      <td className="px-5 py-2.5 text-gray-900 font-medium">{value}</td>
    </tr>
  );
}

/* ===== Rejected Screen ===== */
function RejectedScreen({ onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-lg p-8">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </div>
        <h2 className="text-lg font-bold text-gray-900">Partnership Proposal Unsuccessful</h2>
      </div>

      <p className="text-sm font-semibold text-gray-900 mb-2">Message from Grab</p>
      <p className="text-sm text-gray-600 leading-relaxed mb-4">
        Thank you for submitting your partnership proposal. After careful evaluation, we are unable to move forward with this partnership opportunity at this time.
      </p>

      <p className="text-sm font-semibold text-gray-900 mb-2">Reason</p>
      <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1 mb-4">
        <li>Partnership objectives do not align with current priorities</li>
        <li>The proposed collaboration does not meet our partnership criteria</li>
      </ul>

      <p className="text-sm text-gray-500 mb-4">We appreciate your interest in working with Grab.</p>

      <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-red-600">Proposal Rejected</span>
        <button onClick={onBack} className="px-5 py-2 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
          Back to Applications
        </button>
      </div>
    </div>
  );
}

/* ===== Clarification Screen ===== */
function ClarificationScreen({ onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-lg p-8">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
        </div>
        <p className="text-sm font-semibold text-blue-600">Proposal Clarification Required</p>
      </div>

      <p className="text-sm text-gray-600 leading-relaxed mb-5">
        Thank you for your proposal. We would like to clarify some details before proceeding with our partnership evaluation.
      </p>

      <p className="text-sm font-semibold text-gray-900 mb-2">Questions from Grab</p>
      <ol className="text-sm text-gray-600 list-decimal pl-5 space-y-1.5 mb-6">
        <li>What specific benefits will Grab receive from this partnership?</li>
        <li>What promotional opportunities can your event provide?</li>
        <li>Can you provide more details about the expected audience reach?</li>
      </ol>

      <p className="text-sm font-semibold text-gray-900 mb-3">Additional documents</p>
      <div className="border border-dashed border-gray-300 rounded-lg p-5 text-center mb-5">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className="mx-auto mb-1.5"><path d="M12 15V3M12 3l-4 4M12 3l4 4" /><path d="M2 17v2a2 2 0 002 2h16a2 2 0 002-2v-2" /></svg>
        <label className="cursor-pointer">
          <span className="text-sm font-medium text-gray-700">Upload revised proposal</span>
          <p className="text-xs text-gray-400 mt-0.5">PDF, DOCX — max 10MB</p>
          <input type="file" className="hidden" />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button className="flex-1 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
          Submit Updated Proposal
        </button>
        <button onClick={onBack} className="px-5 py-2.5 rounded-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors">
          Back
        </button>
      </div>
    </div>
  );
}

/* ===== Accepted / Partnership Screen ===== */
function AcceptedScreen({ event, onBack }) {
  return (
    <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-lg p-8">
      <div className="text-center mb-6">
        <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
        </div>
        <h2 className="text-lg font-bold text-gray-900">Let's Partner Together!</h2>
        <p className="text-sm text-gray-500 mt-1">Partnership offer for {event.title}</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <div className="border border-gray-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-grab-green uppercase tracking-wide mb-2">Grab's contribution</p>
          <ul className="text-sm text-gray-600 space-y-1.5">
            <li className="flex items-center gap-2"><span className="text-grab-green text-xs">✓</span> Promotional codes for attendees</li>
            <li className="flex items-center gap-2"><span className="text-grab-green text-xs">✓</span> Transportation discounts</li>
            <li className="flex items-center gap-2"><span className="text-grab-green text-xs">✓</span> Brand promotional support</li>
          </ul>
        </div>
        <div className="border border-gray-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Expected from organizer</p>
          <ul className="text-sm text-gray-600 space-y-1.5">
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Grab logo placement</li>
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Social media promotion</li>
            <li className="flex items-center gap-2"><span className="text-gray-400 text-xs">•</span> Brand visibility at event</li>
          </ul>
        </div>
      </div>

      <div className="flex gap-4 mb-5 text-sm">
        <div className="flex-1 bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-400 font-medium mb-0.5">Duration</p>
          <p className="font-semibold text-gray-900">1 event (renewable)</p>
        </div>
        <div className="flex-1 bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-400 font-medium mb-0.5">Next Steps</p>
          <p className="font-semibold text-gray-900">Review & confirm terms</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="flex-1 py-2.5 rounded-md text-sm font-semibold bg-grab-green text-white hover:bg-grab-green-dark transition-colors">
          Accept Offer
        </button>
        <button className="flex-1 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
          Negotiate
        </button>
        <button onClick={onBack} className="px-5 py-2.5 rounded-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors">
          Decline
        </button>
      </div>
    </div>
  );
}
