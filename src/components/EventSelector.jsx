export default function EventSelector({ onSelect }) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900 mb-1">New Submission</h1>
        <p className="text-sm text-gray-500">Select the type of event you'd like to submit.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <button
          className="group bg-white border border-gray-200 rounded-xl p-5 text-left hover:border-[#00B14F] transition-colors cursor-pointer"
          onClick={() => onSelect('small-form')}
        >
          <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center mb-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="1.5" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <h2 className="text-sm font-bold text-gray-900 mb-1">Small Event</h2>
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">
            Community events, workshops, and meetups. Request promo codes for attendees.
          </p>
          <span className="text-xs font-semibold text-[#00B14F] group-hover:underline">Get started &rarr;</span>
        </button>

        <button
          className="group bg-white border border-gray-200 rounded-xl p-5 text-left hover:border-purple-400 transition-colors cursor-pointer"
          onClick={() => onSelect('big-form')}
        >
          <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center mb-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.5" strokeLinecap="round">
              <path d="M4 22h16M6 18h12V10l-3-5H9L6 10v8z" strokeLinejoin="round" />
              <path d="M10 18v-4h4v4" />
            </svg>
          </div>
          <h2 className="text-sm font-bold text-gray-900 mb-1">Big Event</h2>
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">
            Large-scale events and festivals. Upload a proposal for Grab co-sponsorship.
          </p>
          <span className="text-xs font-semibold text-purple-600 group-hover:underline">Submit proposal &rarr;</span>
        </button>
      </div>
    </div>
  );
}
