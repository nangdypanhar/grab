export default function EventSubmitted({ formData, onNavigate }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-full bg-[#00B14F]/10 flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <path d="M8 16l5 5 11-11" stroke="#00B14F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Application Submitted</h1>
        <p className="text-sm text-gray-500">
          Your partnership application has been received. The Grab team will review it within 3–5 business days.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden mb-5">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Application Summary</p>
        </div>
        <div className="p-5 space-y-2.5">
          <Row label="Organization" value={formData.orgName} />
          <Row label="Event" value={formData.eventTitle} />
          <Row label="Date" value={formData.eventDate} />
          <Row label="Location" value={formData.eventLocation} />
          <Row label="Attendees" value={formData.expectedAttendees} />
          {formData.eventBudget && <Row label="Event Budget" value={formData.eventBudget} />}
          {formData.sponsorshipType && <Row label="Sponsorship Type" value={formData.sponsorshipType} />}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Application Progress</p>
        <div className="flex items-center gap-0">
          <Step num="1" label="Event Detail" done />
          <StepLine done />
          <Step num="2" label="Sponsorship Review" active />
          <StepLine />
          <Step num="3" label="Final Decision" />
        </div>
      </div>

      <div className="bg-[#00B14F]/[0.06] border border-[#00B14F]/20 rounded-grab-lg px-4 py-3.5 mb-6 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
        <p className="text-sm text-[#00875A]">
          <span className="font-semibold">Submitted to Grab</span> — Your application is now being reviewed. You'll be notified when they respond.
        </p>
      </div>

      <div className="flex justify-center gap-3">
        <button
          onClick={() => onNavigate('status')}
          className="bg-[#00B14F] text-white px-6 py-2.5 rounded-grab-md text-sm font-semibold hover:bg-[#009E47] transition-colors cursor-pointer border-none"
        >
          View Status
        </button>
        <button
          onClick={() => onNavigate('dashboard')}
          className="px-6 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer bg-white"
        >
          My Applications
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
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-[#00B14F] text-white' : active ? 'bg-[#00B14F]/10 text-[#00B14F] ring-2 ring-[#00B14F]/30' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? (
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>
        ) : num}
      </div>
      <span className={`text-xs text-center leading-tight font-medium ${done || active ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }) {
  return <div className={`flex-1 min-w-[16px] h-px mx-1 sm:mx-2 self-start mt-[16px] ${done ? 'bg-[#00B14F]' : 'bg-gray-200'}`} />;
}
