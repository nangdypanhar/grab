export default function EventSubmitted({ formData, onNavigate }) {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
            <path d="M8 16l5 5 11-11" stroke="#00B14F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Proposal Submitted</h1>
        <p className="text-sm text-gray-500">
          Your partnership proposal has been received. The Grab team will review it.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Summary</p>
        <div className="space-y-2">
          <Row label="Organization" value={formData.orgName} />
          <Row label="Event" value={formData.eventTitle} />
          <Row label="Date" value={formData.eventDate} />
          <Row label="Location" value={formData.eventLocation} />
          <Row label="Attendees" value={formData.expectedAttendees} />
          <Row label="Budget" value={formData.budgetRange} />
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-6">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Progress</p>
        <div className="flex items-center gap-0">
          <Step num="1" label="Submitted" done />
          <StepLine />
          <Step num="2" label="With Grab Team" active />
          <StepLine />
          <Step num="3" label="Decision" />
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-6 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
        <p className="text-sm text-green-800">
          <span className="font-semibold">Submitted to Grab</span> — Your proposal is now with the Grab team. You'll be notified when they respond.
        </p>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={() => onNavigate('status')} className="bg-[#00B14F] text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-[#009E47] transition-colors">
          View Status
        </button>
        <button onClick={() => onNavigate('dashboard')} className="px-5 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
          My Submissions
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{value || '—'}</span>
    </div>
  );
}

function Step({ num, label, done, active }) {
  return (
    <div className="flex flex-col items-center gap-1.5 w-14 sm:w-auto shrink-0">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-[#00B14F] text-white' : active ? 'bg-green-50 text-[#00B14F] ring-2 ring-[#00B14F]/40' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? '✓' : num}
      </div>
      <span className={`text-xs text-center leading-tight font-medium ${done || active ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function StepLine() {
  return <div className="flex-1 min-w-[16px] h-px mx-1 sm:mx-2 self-start mt-[14px] bg-gray-200" />;
}
