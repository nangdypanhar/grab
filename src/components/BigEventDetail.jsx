import { useState } from 'react';

export default function BigEventDetail({ event, onBack }) {
  const [action, setAction] = useState(null); // 'accepted', 'rejected', 'clarification'

  if (!event) return null;

  const potentialColors = { high: 'text-grab-green bg-grab-green-light', medium: 'text-amber-600 bg-amber-50', low: 'text-red-600 bg-red-50' };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-5 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-grab-gray hover:text-grab-dark mb-6 transition-colors bg-transparent border-none cursor-pointer">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back to Applications
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold text-purple-500 uppercase tracking-[0.12em] mb-1">Big Event Application</p>
          <h1 className="text-2xl font-extrabold text-grab-dark">{event.title}</h1>
        </div>
        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold capitalize ${potentialColors[event.potential]}`}>
          {event.potential} potential
        </span>
      </div>

      {/* Action results */}
      {action === 'rejected' && <RejectedBanner />}
      {action === 'clarification' && <ClarificationBanner />}
      {action === 'accepted' && <AcceptedBanner event={event} />}

      {!action && (
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Main */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            {/* AI Score */}
            <div className="bg-white border border-gray-100 rounded-grab-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-grab-dark">AI Potential Score</h3>
                <div className="text-3xl font-extrabold text-purple-600">{event.aiScore}<span className="text-sm text-grab-gray-text font-medium">/100</span></div>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden mb-4">
                <div className="h-full rounded-full bg-purple-500 transition-all" style={{ width: `${event.aiScore}%` }} />
              </div>
              <div className="flex flex-col gap-2 text-sm text-grab-gray">
                <div className="flex items-center gap-2">
                  <Dot color={event.aiScore > 70 ? 'green' : 'amber'} />
                  Large target audience reach
                </div>
                <div className="flex items-center gap-2">
                  <Dot color="green" />
                  Strong brand visibility opportunity
                </div>
                <div className="flex items-center gap-2">
                  <Dot color={event.potential === 'high' ? 'green' : 'amber'} />
                  Good potential for long-term collaboration
                </div>
              </div>
            </div>

            {/* Proposal Summary */}
            <div className="bg-white border border-gray-100 rounded-grab-md p-6">
              <h3 className="text-sm font-bold text-grab-dark mb-4">Proposal Summary</h3>
              <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
                <InfoRow label="Organization" value={event.organizer} />
                <InfoRow label="Location" value={event.location} />
                <InfoRow label="Attendees" value={event.attendees?.toLocaleString()} />
                <InfoRow label="Budget" value={`$${event.budget?.toLocaleString()}`} />
                <InfoRow label="Target audience" value={event.targetAudience} />
                <InfoRow label="Event type" value="Long-term" />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-white border border-gray-100 rounded-grab-md p-6">
              <h3 className="text-sm font-bold text-grab-dark mb-4">Grab Team Actions</h3>
              <div className="flex flex-col gap-2.5">
                <button onClick={() => setAction('accepted')} className="w-full bg-grab-green text-white py-3 rounded-grab-md text-sm font-bold hover:bg-grab-green-dark transition-all">
                  Accept Partnership
                </button>
                <button onClick={() => setAction('clarification')} className="w-full py-3 rounded-grab-md text-sm font-bold border border-purple-200 text-purple-600 hover:bg-purple-50 transition-colors">
                  Request Clarification
                </button>
                <button onClick={() => setAction('rejected')} className="w-full py-3 rounded-grab-md text-sm font-bold border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                  Reject Proposal
                </button>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-grab-md p-6">
              <h3 className="text-sm font-bold text-grab-dark mb-3">Documents</h3>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 2h8l4 4v10a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z" stroke="#7c3aed" strokeWidth="1.5" fill="none" /></svg>
                <div>
                  <p className="text-sm font-semibold text-grab-dark">Proposal.pdf</p>
                  <p className="text-xs text-grab-gray-text">2.4 MB</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RejectedBanner() {
  return (
    <div className="bg-red-50 border border-red-200 rounded-grab-md p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
      </div>
      <h2 className="text-xl font-extrabold text-grab-dark mb-2">Partnership Proposal Unsuccessful</h2>
      <div className="max-w-lg mx-auto text-left mt-6">
        <p className="text-sm font-bold text-grab-dark mb-2">Message from Grab:</p>
        <p className="text-sm text-grab-gray leading-relaxed">
          Thank you for submitting your partnership proposal. After careful evaluation, we are unable to move forward with this partnership opportunity at this time.
        </p>
        <p className="text-sm text-grab-gray leading-relaxed mt-3">Reasons:</p>
        <ul className="text-sm text-grab-gray list-disc pl-5 mt-1">
          <li>Partnership objectives do not align with current priorities</li>
          <li>The proposed audience does not match our current partnership criteria</li>
        </ul>
        <p className="text-sm text-purple-600 font-semibold mt-4">Proposal Rejected</p>
      </div>
    </div>
  );
}

function ClarificationBanner() {
  return (
    <div className="bg-purple-50 border border-purple-200 rounded-grab-md p-8">
      <h2 className="text-lg font-extrabold text-grab-dark mb-1">Proposal Clarification Required</h2>
      <div className="mt-4">
        <p className="text-sm font-bold text-grab-dark mb-2">Message from Grab:</p>
        <p className="text-sm text-grab-gray leading-relaxed mb-4">
          Thank you for your proposal. We would like to clarify some details before proceeding with our evaluation.
        </p>
        <p className="text-sm font-bold text-grab-dark mb-2">Questions from Grab:</p>
        <ol className="text-sm text-grab-gray list-decimal pl-5 flex flex-col gap-1.5">
          <li>What specific benefits will Grab receive from this partnership?</li>
          <li>What promotional opportunities are in your event plan?</li>
          <li>Can you provide more details about the expected audience reach?</li>
        </ol>
        <p className="text-sm font-bold text-grab-dark mt-5 mb-2">Additional documents:</p>
        <div className="border-2 border-dashed border-purple-200 rounded-grab-md p-6 text-center">
          <label className="cursor-pointer text-sm font-bold text-purple-600 hover:underline">
            Upload revised proposal
            <input type="file" className="hidden" />
          </label>
        </div>
        <button className="mt-4 bg-purple-500 text-white px-6 py-3 rounded-grab-md text-sm font-bold hover:bg-purple-600 transition-all">
          Submit Updated Proposal
        </button>
      </div>
    </div>
  );
}

function AcceptedBanner({ event }) {
  return (
    <div className="bg-grab-green-50 border border-grab-green-light rounded-grab-md p-8">
      <div className="text-center mb-6">
        <p className="text-xs font-bold text-grab-green uppercase tracking-[0.12em] mb-1">Partnership Accepted</p>
        <h2 className="text-xl font-extrabold text-grab-dark">Let's Partner Together!</h2>
      </div>

      <div className="bg-white rounded-grab-md p-6 mb-6">
        <h3 className="text-sm font-bold text-grab-dark mb-4">Proposed Partnership Terms</h3>

        <div className="mb-4">
          <p className="text-xs font-bold text-grab-gray uppercase mb-2">Grab's contribution:</p>
          <ul className="text-sm text-grab-gray list-disc pl-5 flex flex-col gap-1">
            <li>Promotional codes for attendees</li>
            <li>Transportation discounts</li>
            <li>Brand promotional support</li>
          </ul>
        </div>

        <div className="mb-4">
          <p className="text-xs font-bold text-grab-gray uppercase mb-2">Expected contribution from organizer:</p>
          <ul className="text-sm text-grab-gray list-disc pl-5 flex flex-col gap-1">
            <li>Grab logo placement</li>
            <li>Grab stall/booth provision</li>
            <li>Social media promotion</li>
            <li>Data on attendee demographics</li>
            <li>Promotional signage for Grab</li>
          </ul>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <p className="text-xs font-bold text-grab-gray uppercase mb-2">Key Tracking Deadlines</p>
          <div className="flex flex-col gap-1 text-sm text-grab-gray">
            <div className="flex justify-between"><span>Logo acceptance:</span><span className="font-semibold text-grab-dark">3 days</span></div>
            <div className="flex justify-between"><span>Brief due:</span><span className="font-semibold text-grab-dark">1 week</span></div>
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-gray-100 text-sm text-grab-gray">
          <p className="font-bold text-grab-dark mb-1">Next Steps</p>
          <p>Review the proposed terms and confirm whether your organization would like to proceed with the partnership discussion.</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="flex-1 bg-grab-green text-white py-3 rounded-grab-md text-sm font-bold hover:bg-grab-green-dark transition-all">
          Accept Partnership Offer
        </button>
        <button className="flex-1 py-3 rounded-grab-md text-sm font-bold border border-gray-200 text-grab-dark hover:bg-white transition-colors">
          Request Negotiation
        </button>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-sm text-grab-gray">{label}</span>
      <span className="text-sm font-semibold text-grab-dark">{value || '—'}</span>
    </div>
  );
}

function Dot({ color }) {
  const c = { green: 'bg-grab-green', amber: 'bg-amber-500', red: 'bg-red-500' };
  return <span className={`w-2 h-2 rounded-full shrink-0 ${c[color]}`} />;
}
