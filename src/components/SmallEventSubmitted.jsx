export default function SmallEventSubmitted({ formData, onNavigate }) {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
            <path d="M8 16l5 5 11-11" stroke="#00B14F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Request Submitted</h1>
        <p className="text-sm text-gray-500">
          Your promotional code request has been submitted successfully.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Summary</p>
        <div className="space-y-2">
          <Row label="Event" value={formData.eventName} />
          <Row label="Organizer" value={formData.organizer} />
          <Row label="Attendees" value={formData.attendees} />
          <Row label="Promo codes" value={formData.promoCodesRequested} />
          <Row label="Promo type" value={formData.promoType} />
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-6 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
        <p className="text-sm text-green-800">
          <span className="font-semibold">Submitted to Grab</span> — The Grab Partnership team will review your request. You'll be notified once they respond.
        </p>
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={() => onNavigate('small-status')} className="bg-grab-green text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-grab-green-dark transition-colors">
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
    <div className="flex justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value || '—'}</span>
    </div>
  );
}
