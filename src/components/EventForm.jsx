import { useState, useCallback, useRef, useEffect } from 'react';
import DocumentList from './DocumentList';
import { Ticket, TicketHeader, TicketStatus, TicketSection, TicketField, TicketTear } from './Ticket';
import { formatTicketDate } from '../data/ticketFormat';

const EMPTY = {
  orgName: '',
  orgType: '',
  eventTitle: '',
  eventDate: '',
  eventLocation: '',
  targetAudience: '',
  expectedAttendees: '',
  eventBudget: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  eventDetails: '',
  sponsorshipType: '',
  whatYouOffer: '',
  whatGrabGets: '',
};

const SAMPLE = {
  orgName: 'Southeast Asia Events Co.',
  orgType: 'Event Agency',
  eventTitle: 'National Youth Festival 2027',
  eventDate: '2027-01-15',
  eventLocation: 'Koh Pich Convention Center',
  targetAudience: 'University students',
  expectedAttendees: '2000',
  eventBudget: '$5,000 - $15,000',
  contactName: 'Sari Vong',
  contactPhone: '+855 12 345 678',
  contactEmail: 'sari@seaevents.com',
  eventDetails: 'A large-scale youth festival targeting university students across Cambodia. We plan to feature live music, tech demos, food stalls, and career workshops.',
  sponsorshipType: 'In-kind + Cash',
  whatYouOffer: 'Logo placement on all event materials, dedicated Grab booth area, MC mentions throughout the event, social media promotion (50K+ reach), and exclusive ride discount codes distributed to all attendees.',
  whatGrabGets: 'Brand visibility to 2,000+ university students, direct user acquisition through promo codes, data on student transport patterns, and co-branded content for Grab\'s social channels.',
};

const SPONSORSHIP_TYPES = [
  { label: 'In-kind Only', desc: 'Grab provides services only — ride vouchers, food credits, logistics support. No cash funding.' },
  { label: 'In-kind + Cash', desc: 'Grab provides both services and direct funding to support event costs.' },
  { label: 'Title Sponsorship', desc: 'Grab becomes the main sponsor with top-level branding, naming rights, and full package.' },
  { label: 'Strategic Partnership', desc: 'Long-term collaboration with shared goals, co-branding, and joint promotion.' },
];

export default function EventForm({ onBack, onSubmitted }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null); // { name, size, url? }
  const [currentStep, setCurrentStep] = useState(1);

  const isFilled = form.orgName !== '';

  const update = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const fillSample = useCallback(() => {
    setForm(SAMPLE);
    setFile({ name: 'Partnership_Proposal_Youth_Festival.pdf', size: 2_400_000 });
  }, []);

  const clearForm = useCallback(() => {
    setForm(EMPTY);
    setFile(null);
    setCurrentStep(1);
  }, []);

  const handleSubmit = useCallback(e => {
    e.preventDefault();
    onSubmitted({ ...form, documents: file ? [file] : [] });
  }, [form, file, onSubmitted]);

  const goNext = () => setCurrentStep(s => Math.min(3, s + 1));
  const goPrev = () => setCurrentStep(s => Math.max(1, s - 1));

  const STEPS = [
    { num: 1, label: 'Event Details' },
    { num: 2, label: 'Sponsorship' },
    { num: 3, label: 'Review & Submit' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Partnership Application</h1>
          <p className="text-sm text-gray-500 mt-0.5">Submit your proposal for event partnership with Grab.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isFilled && (
            <button type="button" onClick={clearForm} className="text-xs font-medium text-red-500 hover:text-red-600 bg-transparent border-none cursor-pointer">
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={fillSample}
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 text-gray-500 hover:border-[#00B14F] hover:text-[#00B14F] transition-colors cursor-pointer bg-white"
          >
            Fill sample
          </button>
        </div>
      </div>

      {/* Step indicator */}
      <div className="bg-white border border-gray-200 rounded-grab-lg px-6 py-5 mb-6">
        <div className="flex items-center">
          {STEPS.map((step, i) => (
            <div key={step.num} className="contents">
              <button
                type="button"
                onClick={() => setCurrentStep(step.num)}
                className="flex items-center gap-2.5 bg-transparent border-none cursor-pointer group"
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                  currentStep > step.num ? 'bg-[#00B14F] text-white shadow-sm shadow-[#00B14F]/20' :
                  currentStep === step.num ? 'bg-[#00B14F] text-white shadow-sm shadow-[#00B14F]/20' :
                  'bg-gray-100 text-gray-400 group-hover:bg-gray-200'
                }`}>
                  {currentStep > step.num ? (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>
                  ) : step.num}
                </div>
                <div className="hidden sm:block text-left">
                  <span className={`text-[11px] uppercase tracking-wider font-semibold block ${
                    currentStep >= step.num ? 'text-[#00B14F]' : 'text-gray-300'
                  }`}>Step {step.num}</span>
                  <span className={`text-sm font-semibold block -mt-0.5 ${currentStep >= step.num ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</span>
                </div>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-3 sm:mx-5 transition-colors ${currentStep > step.num ? 'bg-[#00B14F]' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Step 1: Event Details */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <Section title="Supporting Documents" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" /></svg>} defaultOpen>
              <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 rounded-lg py-6 cursor-pointer hover:border-[#00B14F] hover:bg-green-50/30 transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className="mb-2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
                </svg>
                <span className="text-sm font-medium text-gray-600">Upload supporting documents</span>
                <span className="text-xs text-gray-400 mt-0.5">PDF, DOC, DOCX, or PPTX (max 10MB)</span>
                <input type="file" className="hidden" accept=".pdf,.doc,.docx,.pptx" onChange={e => { const f = e.target.files?.[0]; setFile(f ? { name: f.name, size: f.size, url: URL.createObjectURL(f) } : null); }} />
              </label>
              {file && (
                <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg text-sm text-green-700">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <path d="M14 2v6h6" />
                  </svg>
                  {file.name}
                  <button type="button" onClick={() => setFile(null)} className="ml-auto text-green-400 hover:text-green-600 bg-transparent border-none cursor-pointer p-0">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                  </button>
                </div>
              )}
            </Section>

            <Section title="Organization" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 21h18M3 7v14M21 7v14M9 21V11h6v10M6 11h.01M6 15h.01M18 11h.01M18 15h.01" /></svg>} defaultOpen>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Field id="orgName" label="Organization Name" placeholder="e.g. Southeast Asia Events Co." value={form.orgName} onChange={v => update('orgName', v)} />
                </div>
                <Dropdown
                  label="Organization Type"
                  placeholder="Select type"
                  value={form.orgType}
                  onChange={v => update('orgType', v)}
                  options={['University', 'Non-profit', 'Corporate', 'Government', 'Community Group', 'Event Agency']}
                />
              </div>
            </Section>

            <Section title="Event Details" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>} defaultOpen>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Field id="eventTitle" label="Event Title" placeholder="e.g. National Youth Festival 2027" value={form.eventTitle} onChange={v => update('eventTitle', v)} />
                </div>
                <Field id="eventDate" label="Event Date" type="date" value={form.eventDate} onChange={v => update('eventDate', v)} />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field id="eventLocation" label="Location" placeholder="e.g. Koh Pich Convention Center" value={form.eventLocation} onChange={v => update('eventLocation', v)} />
                <Field id="targetAudience" label="Target Audience" placeholder="e.g. University students" value={form.targetAudience} onChange={v => update('targetAudience', v)} />
                <Field id="expectedAttendees" label="Expected Attendees" type="number" placeholder="e.g. 2000" value={form.expectedAttendees} onChange={v => update('expectedAttendees', v)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="eventDetails" className="text-xs font-medium text-gray-600">Event Description</label>
                <textarea id="eventDetails" value={form.eventDetails} placeholder="Describe your event, goals, and what you're looking for from Grab..." rows={3} className={inputClass + ' !h-auto min-h-[80px] py-3 leading-relaxed resize-y'} onChange={e => update('eventDetails', e.target.value)} />
              </div>
            </Section>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={onBack} className="h-12 px-6 rounded-grab-md text-sm font-bold border border-[#E5E5E5] text-[#6E6E6E] hover:bg-[#F7F7F7] transition-colors cursor-pointer bg-white flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
                Cancel
              </button>
              <button type="button" onClick={goNext} className="h-12 bg-[#00B14F] text-white px-8 rounded-grab-md text-sm font-bold hover:bg-[#009E47] active:bg-[#00873D] transition-colors cursor-pointer border-none flex items-center gap-2">
                Next: Sponsorship
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Sponsorship */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <Section title="Sponsorship Type" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>} defaultOpen>
              <p className="text-sm text-gray-500 -mt-1 mb-3">Select the type of partnership you're looking for with Grab.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {SPONSORSHIP_TYPES.map(type => {
                  const selected = form.sponsorshipType === type.label;
                  return (
                    <button
                      key={type.label}
                      type="button"
                      onClick={() => update('sponsorshipType', type.label)}
                      className={`flex items-start gap-3 px-4 py-3.5 rounded-grab-md border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#00B14F] bg-[#00B14F]/5 ring-2 ring-[#00B14F]/15'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        selected ? 'border-[#00B14F] bg-[#00B14F]' : 'border-gray-300'
                      }`}>
                        {selected && (
                          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg>
                        )}
                      </div>
                      <div>
                        <span className={`text-sm font-medium block ${selected ? 'text-gray-900' : 'text-gray-600'}`}>{type.label}</span>
                        <span className="text-xs text-gray-400 mt-0.5 block leading-relaxed">{type.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid sm:grid-cols-2 gap-4 pt-1">
                <Dropdown
                  label="Estimated Event Budget"
                  placeholder="Total budget for the event"
                  value={form.eventBudget}
                  onChange={v => update('eventBudget', v)}
                  options={['Under $1,000', '$1,000 - $5,000', '$5,000 - $15,000', '$15,000 - $50,000', 'Over $50,000']}
                  customInput="Enter custom amount..."
                />
              </div>
            </Section>

            <Section title="Mutual Benefits" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2" /><circle cx="8.5" cy="7" r="4" /><path d="M20 8v6M23 11h-6" /></svg>} defaultOpen>
              <p className="text-sm text-gray-500 -mt-1 mb-4">Describe what each side brings to the partnership.</p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-grab-md border border-gray-200 overflow-hidden">
                  <div className="flex items-center gap-2.5 px-4 py-3 bg-[#00B14F]/[0.04] border-b border-[#00B14F]/10">
                    <div className="w-7 h-7 rounded-full bg-[#00B14F]/10 flex items-center justify-center shrink-0">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2.5" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">What You Offer to Grab</p>
                    </div>
                  </div>
                  <div className="p-4">
                    <textarea
                      id="whatYouOffer"
                      value={form.whatYouOffer}
                      placeholder="e.g. Logo placement on event materials, social media promotion, booth space, MC mentions, attendee promo codes..."
                      rows={4}
                      className={inputClass + ' !h-auto min-h-[100px] py-3 leading-relaxed resize-y'}
                      onChange={e => update('whatYouOffer', e.target.value)}
                    />
                  </div>
                </div>

                <div className="rounded-grab-md border border-gray-200 overflow-hidden">
                  <div className="flex items-center gap-2.5 px-4 py-3 bg-purple-50/60 border-b border-purple-100">
                    <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">What You Expect from Grab</p>
                    </div>
                  </div>
                  <div className="p-4">
                    <textarea
                      id="whatGrabGets"
                      value={form.whatGrabGets}
                      placeholder="e.g. Funding support, ride vouchers for attendees, co-branded merchandise, marketing support, logistics fleet..."
                      rows={4}
                      className={inputClass + ' !h-auto min-h-[100px] py-3 leading-relaxed resize-y'}
                      onChange={e => update('whatGrabGets', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </Section>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={goPrev} className="h-12 px-6 rounded-grab-md text-sm font-bold border border-[#E5E5E5] text-[#6E6E6E] hover:bg-[#F7F7F7] transition-colors cursor-pointer bg-white flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
                Back
              </button>
              <button type="button" onClick={goNext} className="h-12 bg-[#00B14F] text-white px-8 rounded-grab-md text-sm font-bold hover:bg-[#009E47] active:bg-[#00873D] transition-colors cursor-pointer border-none flex items-center gap-2">
                Next: Review & Submit
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Review & Submit */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <Section title="Contact Information" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4-4v2" /><circle cx="12" cy="7" r="4" /></svg>} defaultOpen>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field id="bcontact" label="Full Name" placeholder="Your full name" value={form.contactName} onChange={v => update('contactName', v)} />
                <Field id="bphone" label="Phone" type="tel" placeholder="+855 12 345 678" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
                <Field id="bemail" label="Email" type="email" placeholder="you@example.com" value={form.contactEmail} onChange={v => update('contactEmail', v)} />
              </div>
            </Section>

            {/* Review summary — ticket style */}
            <Ticket>
              <TicketHeader
                variant="plain"
                status={<TicketStatus tone="draft">Draft</TicketStatus>}
                title={form.eventTitle}
                subtitle={[form.orgName, form.orgType].filter(Boolean).join(' · ')}
              />

              <TicketSection
                title="Event details"
                action={<button type="button" onClick={() => setCurrentStep(1)} className="text-xs text-[#00B14F] font-semibold bg-transparent border-none cursor-pointer hover:underline">Edit</button>}
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
                  <TicketField label="Date" value={formatTicketDate(form.eventDate)} />
                  <TicketField label="Attendees" value={form.expectedAttendees ? Number(form.expectedAttendees).toLocaleString() : ''} />
                  <TicketField label="Org type" value={form.orgType} />
                  <TicketField label="Location" value={form.eventLocation} className="col-span-2 sm:col-span-4" />
                  <div className="col-span-2 sm:col-span-4 min-w-0">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Event description</p>
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap ${form.eventDetails ? 'text-gray-700' : 'text-gray-300'}`}>{form.eventDetails || 'Not filled in'}</p>
                  </div>
                  <div className="col-span-2 sm:col-span-4 min-w-0">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Supporting documents</p>
                    <DocumentList documents={file ? [file] : []} source={form} emptyText="None uploaded" />
                  </div>
                </div>
              </TicketSection>

              <TicketTear />

              <TicketSection
                title="Sponsorship"
                action={<button type="button" onClick={() => setCurrentStep(2)} className="text-xs text-[#00B14F] font-semibold bg-transparent border-none cursor-pointer hover:underline">Edit</button>}
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 mb-4">
                  <TicketField label="Type" value={form.sponsorshipType} />
                  <TicketField label="Event budget" value={form.eventBudget} />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-dashed border-[#00B14F]/30 bg-[#00B14F]/[0.04] p-3.5">
                    <p className="text-[10px] font-bold text-[#00875A] uppercase tracking-wider mb-1">What you offer</p>
                    <p className={`text-sm leading-relaxed ${form.whatYouOffer ? 'text-gray-700' : 'text-gray-300'}`}>{form.whatYouOffer || 'Not filled in'}</p>
                  </div>
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-3.5">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">What you expect from Grab</p>
                    <p className={`text-sm leading-relaxed ${form.whatGrabGets ? 'text-gray-700' : 'text-gray-300'}`}>{form.whatGrabGets || 'Not filled in'}</p>
                  </div>
                </div>
              </TicketSection>

            </Ticket>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={goPrev} className="h-12 px-6 rounded-grab-md text-sm font-bold border border-[#E5E5E5] text-[#6E6E6E] hover:bg-[#F7F7F7] transition-colors cursor-pointer bg-white flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
                Back
              </button>
              <button type="submit" className="h-12 bg-[#00B14F] text-white px-8 rounded-grab-md text-sm font-bold hover:bg-[#009E47] active:bg-[#00873D] transition-colors cursor-pointer border-none flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                Submit Application
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

function Section({ title, icon, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-200 rounded-grab-md">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-3.5 bg-transparent border-none cursor-pointer text-left hover:bg-gray-50/50 transition-colors"
      >
        <span className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-gray-400">{icon}</span>
        <span className="text-sm font-semibold text-gray-900 flex-1">{title}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="px-4 sm:px-6 pb-6 pt-2 space-y-4 border-t border-gray-100">
          {children}
        </div>
      )}
    </div>
  );
}

const inputClass = 'w-full h-12 px-4 rounded-grab-md border border-[#E5E5E5] text-sm text-[#1C1C1C] placeholder:text-[#9A9A9A] bg-[#F7F7F7] focus:outline-none focus:bg-white focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/15 transition';

function Field({ id, label, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-600">{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        required
        className={inputClass}
        {...(type === 'number' && {
          min: 0,
          step: 1,
          inputMode: 'numeric',
          onKeyDown: e => { if (['-', '+', 'e', 'E', '.'].includes(e.key)) e.preventDefault(); },
          onWheel: e => e.currentTarget.blur(),
        })}
        onChange={e => onChange(type === 'number' ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
      />
    </div>
  );
}

function Dropdown({ label, placeholder, value, onChange, options, customInput }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const ref = useRef(null);
  const inputRef = useRef(null);
  const isCustomValue = value && !options.includes(value);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open && customInput && isCustomValue) setCustom(value);
  }, [open]);

  return (
    <div className="flex flex-col gap-1.5" ref={ref}>
      <span className="text-xs font-medium text-gray-600">{label}</span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border bg-white text-sm font-medium transition-colors cursor-pointer ${
            open
              ? 'border-[#00B14F] ring-2 ring-[#00B14F]/15'
              : 'border-gray-200 hover:bg-gray-50'
          } ${value ? 'text-gray-900' : 'text-gray-400'}`}
        >
          {value || placeholder}
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`shrink-0 transition-transform text-gray-400 ${open ? 'rotate-180' : ''}`}>
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>

        {open && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-30">
            {options.map((opt) => {
              const selected = value === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => { onChange(opt); setCustom(''); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer border-none ${
                    selected ? 'bg-green-50 text-[#00B14F] font-semibold' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  style={{ borderBottom: '1px solid #f3f4f6' }}
                >
                  <span className="flex-1">{opt}</span>
                  {selected && (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
                      <path d="M3.5 8.5l3 3 6-6" />
                    </svg>
                  )}
                </button>
              );
            })}
            {customInput && (
              <div className="px-3 py-2.5 flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={customInput}
                  value={custom}
                  onChange={e => setCustom(e.target.value.replace(/-/g, ''))}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && custom.trim()) {
                      e.preventDefault();
                      onChange(custom.trim());
                      setOpen(false);
                    }
                  }}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/15 transition"
                  autoFocus={isCustomValue}
                />
                <button
                  type="button"
                  onClick={() => { if (custom.trim()) { onChange(custom.trim()); setOpen(false); } }}
                  disabled={!custom.trim()}
                  className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#00B14F] text-white border-none cursor-pointer hover:bg-[#009E47] transition-colors disabled:opacity-40 disabled:cursor-default"
                >
                  Set
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
