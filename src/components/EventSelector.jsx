export default function EventSelector({ onSelect }) {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <div className="mb-10">
        <p className="text-sm font-semibold text-grab-green mb-1">Document Submission</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Event Organizer Portal
        </h1>
        <p className="text-gray-500 text-sm">
          Submit your event for Grab promotional support or partnership.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <button
          className="group bg-white border border-gray-200 rounded-lg p-6 text-left hover:border-grab-green transition-colors cursor-pointer"
          onClick={() => onSelect('small-form')}
        >
          <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center mb-4">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" className="text-grab-green">
              <path d="M8 6h16a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V8a2 2 0 012-2z" stroke="currentColor" strokeWidth="2" fill="none" />
              <path d="M12 4v4M20 4v4M6 12h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-gray-900 mb-1">Small Event</h2>
          <p className="text-sm text-gray-500 mb-4 leading-relaxed">
            Standard form for community events, workshops, meetups, and university events. Quick review for promo code requests.
          </p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Default form</span>
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Promo codes</span>
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Quick review</span>
          </div>
          <span className="text-sm font-semibold text-grab-green group-hover:underline">
            Fill in Event Form →
          </span>
        </button>

        <button
          className="group bg-white border border-gray-200 rounded-lg p-6 text-left hover:border-purple-500 transition-colors cursor-pointer"
          onClick={() => onSelect('big-form')}
        >
          <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center mb-4">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" className="text-purple-600">
              <path d="M4 26h24M6 22h20V12l-4-6H10l-4 6v10z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
              <path d="M13 22v-5h6v5" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-gray-900 mb-1">Big Event</h2>
          <p className="text-sm text-gray-500 mb-4 leading-relaxed">
            Upload your own proposal for large-scale events, festivals, or partnerships requiring Grab co-sponsorship.
          </p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Own proposal</span>
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Partnership</span>
            <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Full support</span>
          </div>
          <span className="text-sm font-semibold text-purple-600 group-hover:underline">
            Submit Partnership Proposal →
          </span>
        </button>
      </div>
    </div>
  );
}
