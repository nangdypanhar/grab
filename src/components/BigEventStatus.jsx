import { useState } from 'react';

export default function BigEventStatus({ onBack }) {
  const [response, setResponse] = useState(null);

  const event = {
    title: 'National Youth Festival 2027',
    organization: 'Southeast Asia Events Co.',
    date: 'Jan 15, 2027',
    location: 'Koh Pich Convention Center',
    attendees: '2,000',
    budget: '$5,000 - $15,000',
    audience: 'University students',
    document: 'Partnership_Proposal_Youth_Festival.pdf',
    status: 'clarification',
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-6 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <p className="text-sm font-semibold text-purple-600 mb-0.5">Big Event Application</p>
          <h1 className="text-xl font-bold text-gray-900">{event.title}</h1>
        </div>
        <StatusBadge status={event.status} />
      </div>

      {/* Progress */}
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Application Progress</p>
        <div className="flex items-center gap-0">
          <Step num="1" label="Submitted" done />
          <StepLine done />
          <Step num="2" label="Under Review" done />
          <StepLine done={event.status === 'accepted' || event.status === 'rejected'} />
          <Step num="3" label="Decision" done={event.status === 'accepted' || event.status === 'rejected'} />
        </div>
      </div>

      {/* Submission Details */}
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Submission Details</p>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5">
          <Row label="Organization" value={event.organization} />
          <Row label="Event Date" value={event.date} />
          <Row label="Location" value={event.location} />
          <Row label="Expected Attendees" value={event.attendees} />
          <Row label="Budget Range" value={event.budget} />
          <Row label="Target Audience" value={event.audience} />
        </div>
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M4 2h8l4 4v10a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z" stroke="#9ca3af" strokeWidth="1.5" fill="none" /></svg>
          <span className="text-sm text-gray-500">{event.document}</span>
        </div>
      </div>

      {/* Clarification from Grab */}
      {event.status === 'clarification' && !response && (
        <div className="bg-white border border-blue-200 rounded-lg p-5 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            <p className="text-sm font-semibold text-gray-900">Clarification Requested</p>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            The Grab partnership team needs more information before proceeding.
          </p>
          <div className="bg-gray-50 rounded-md p-4 mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Questions from Grab</p>
            <ol className="text-sm text-gray-700 list-decimal pl-4 space-y-1.5">
              <li>What specific benefits will Grab receive from this partnership?</li>
              <li>What promotional opportunities are included in the event plan?</li>
              <li>Can you provide details about expected audience demographics?</li>
            </ol>
          </div>
          <div className="border border-dashed border-gray-300 rounded-md p-4 text-center mb-4">
            <label className="cursor-pointer text-sm font-medium text-purple-600 hover:underline">
              Upload revised proposal
              <input type="file" className="hidden" />
            </label>
            <p className="text-xs text-gray-400 mt-1">PDF, DOC, DOCX, or PPTX</p>
          </div>
          <button
            onClick={() => setResponse('submitted')}
            className="w-full bg-purple-600 text-white py-2.5 rounded-md text-sm font-semibold hover:bg-purple-700 transition-colors"
          >
            Submit Response
          </button>
        </div>
      )}

      {response === 'submitted' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-5 mb-5 text-center">
          <p className="text-sm font-semibold text-green-800">Response submitted! The Grab team will review your updated proposal.</p>
        </div>
      )}

      {/* What to expect */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">What to Expect</p>
        <ul className="text-sm text-gray-500 space-y-1.5">
          <li>• The Grab partnership team will evaluate your proposal</li>
          <li>• Review typically takes 3–5 business days</li>
          <li>• You'll be notified of any updates or decisions</li>
        </ul>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    pending: { label: 'Pending Review', style: 'bg-amber-50 text-amber-700 border-amber-200' },
    'under-review': { label: 'Under Review', style: 'bg-purple-50 text-purple-700 border-purple-200' },
    clarification: { label: 'Clarification Needed', style: 'bg-blue-50 text-blue-700 border-blue-200' },
    accepted: { label: 'Accepted', style: 'bg-green-50 text-green-700 border-green-200' },
    rejected: { label: 'Rejected', style: 'bg-red-50 text-red-700 border-red-200' },
  };
  const s = map[status] || map.pending;
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded border ${s.style}`}>{s.label}</span>;
}

function Step({ num, label, done }) {
  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? '✓' : num}
      </div>
      <span className={`text-xs font-medium ${done ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }) {
  return <div className={`flex-1 h-px mx-2 mt-[-18px] ${done ? 'bg-purple-600' : 'bg-gray-200'}`} />;
}
