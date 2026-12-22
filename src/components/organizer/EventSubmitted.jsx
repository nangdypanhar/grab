import { Ticket, TicketHeader, TicketStatus, TicketSection, TicketField, TicketTear } from '../shared/Ticket';
import DocumentList from '../shared/DocumentList';
export default function EventSubmitted({ formData, onNavigate }) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="text-center mb-6">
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

      <Ticket className="mb-6 fade-slide-up">
        <TicketHeader
          variant="plain"
          status={<TicketStatus tone="submitted">Submitted</TicketStatus>}
          title="Partnership Application"
          subtitle={formData.contactName || formData.orgName}
        />

        <TicketSection title="Contact Information">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
            <TicketField label="Full Name" value={formData.contactName} />
            <TicketField label="Phone" value={formData.contactPhone} />
            <TicketField label="Email" value={formData.contactEmail} />
          </div>
        </TicketSection>

        <TicketTear />

        <TicketSection title="Proposal Document">
          {formData.documents?.length > 0 ? (
            <DocumentList documents={formData.documents} source={formData} />
          ) : (
            <p className="text-sm text-gray-400">No document uploaded</p>
          )}
        </TicketSection>

        <TicketTear />

        <TicketSection title="Application progress">
          <div className="flex items-center gap-0">
            <Step num="1" label="Submitted" done />
            <StepLine done />
            <Step num="2" label="Under Review" active />
            <StepLine />
            <Step num="3" label="Decision" />
          </div>
          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#00B14F]/[0.06] px-3.5 py-2.5">
            <span className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
            <p className="text-xs sm:text-sm text-[#00875A]">
              <span className="font-semibold">Being reviewed by Grab.</span> You'll be notified when they respond.
            </p>
          </div>
        </TicketSection>

      </Ticket>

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
  return <div className={`flex-1 min-w-[16px] h-px mx-1 sm:mx-2 self-start mt-[16px] ${done ? 'bg-[#00B14F]' : 'bg-[#E5E5E5]'}`} />;
}
