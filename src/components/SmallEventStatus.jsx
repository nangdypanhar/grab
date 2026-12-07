import { useState } from 'react';

export default function SmallEventStatus({ onBack }) {
  const [offerResponse, setOfferResponse] = useState(null);

  const event = {
    title: 'University Tech Festival',
    organizer: 'ABC University',
    attendees: 200,
    date: 'Dec 16, 2026',
    location: 'Phnom Penh',
    codesRequested: 500,
    promoType: 'Ride promotion',
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-6 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <p className="text-sm font-semibold text-grab-green mb-0.5">Small Event Application</p>
          <h1 className="text-xl font-bold text-gray-900">{event.title}</h1>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded border bg-green-50 text-green-700 border-green-200">
          Offer Received
        </span>
      </div>

      {/* Progress */}
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Application Progress</p>
        <div className="flex items-center gap-0">
          <Step num="1" label="Submitted" done />
          <StepLine done />
          <Step num="2" label="Under Review" done />
          <StepLine done={false} />
          <Step num="3" label="Completed" />
        </div>
      </div>

      {/* Submission Details */}
      <div className="bg-white border border-gray-200 rounded-lg p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Submission Details</p>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5">
          <Row label="Organizer" value={event.organizer} />
          <Row label="Attendees" value={event.attendees} />
          <Row label="Event Date" value={event.date} />
          <Row label="Location" value={event.location} />
          <Row label="Codes Requested" value={event.codesRequested} />
          <Row label="Promo Type" value={event.promoType} />
        </div>
      </div>

      {/* Offer from Grab */}
      {!offerResponse && (
        <div className="bg-white border border-grab-green rounded-lg p-5 mb-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-grab-green" />
            <p className="text-sm font-semibold text-gray-900">Promo Code Offer from Grab</p>
          </div>
          <div className="space-y-2">
            <Row label="Number of codes" value="500" />
            <Row label="Discount per ride" value="$2.00" />
            <Row label="Total promotional value" value="$1,000" />
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm font-semibold text-gray-900">Your price</span>
            <span className="text-lg font-bold text-grab-green">$350</span>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-400 font-medium mb-1.5">Conditions</p>
            <ul className="text-xs text-gray-500 list-disc pl-4 space-y-0.5">
              <li>Valid for the specified event only</li>
              <li>Codes assigned to Grab users at the event</li>
              <li>Active 48 hours after payment confirmation</li>
            </ul>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={() => setOfferResponse('accepted')} className="flex-1 bg-grab-green text-white py-2.5 rounded-md text-sm font-semibold hover:bg-grab-green-dark transition-colors">
              Accept Offer
            </button>
            <button onClick={() => setOfferResponse('declined')} className="flex-1 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
              Decline
            </button>
          </div>
        </div>
      )}

      {offerResponse === 'accepted' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-5 mb-5 text-center">
          <p className="text-sm font-semibold text-green-800">Offer accepted! You'll receive payment instructions shortly.</p>
        </div>
      )}
      {offerResponse === 'declined' && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-5 mb-5 text-center">
          <p className="text-sm text-gray-600">Offer declined. You can contact the Grab team for further discussion.</p>
        </div>
      )}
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

function Step({ num, label, done }) {
  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-grab-green text-white' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? '✓' : num}
      </div>
      <span className={`text-xs font-medium ${done ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function StepLine({ done }) {
  return <div className={`flex-1 h-px mx-2 mt-[-18px] ${done ? 'bg-grab-green' : 'bg-gray-200'}`} />;
}
