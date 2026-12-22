import { useState, useCallback } from 'react';
import DocumentList from '../shared/DocumentList';
import { Ticket, TicketHeader, TicketStatus, TicketSection, TicketField, TicketTear } from '../shared/Ticket';

const EMPTY = {
  contactName: '',
  contactPhone: '',
  contactEmail: '',
};

const SAMPLE = {
  contactName: 'Sari Vong',
  contactPhone: '+855 12 345 678',
  contactEmail: 'sari@seaevents.com',
};

export default function EventForm({ onBack, onSubmitted }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null); // { name, size, url? }
  const [currentStep, setCurrentStep] = useState(1);

  const isFilled = form.contactName !== '';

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

  const goNext = () => setCurrentStep(s => Math.min(2, s + 1));
  const goPrev = () => setCurrentStep(s => Math.max(1, s - 1));

  const STEPS = [
    { num: 1, label: 'Information' },
    { num: 2, label: 'Review & Submit' },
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
        {/* Step 1: Upload Document & Contact Info */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <Section title="Contact Information" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>} defaultOpen>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field id="contactName" label="Full Name" placeholder="Your full name" value={form.contactName} onChange={v => update('contactName', v)} />
                <Field id="contactPhone" label="Phone" type="tel" placeholder="+855 12 345 678" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
                <Field id="contactEmail" label="Email" type="email" placeholder="you@example.com" value={form.contactEmail} onChange={v => update('contactEmail', v)} />
              </div>
            </Section>

            <Section title="Upload Proposal Document" icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" /></svg>} defaultOpen>
              <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 rounded-lg py-6 cursor-pointer hover:border-[#00B14F] hover:bg-green-50/30 transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className="mb-2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
                </svg>
                <span className="text-sm font-medium text-gray-600">Upload your proposal document</span>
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

            <div className="flex justify-between pt-2">
              <button type="button" onClick={onBack} className="h-12 px-6 rounded-grab-md text-sm font-bold border border-[#E5E5E5] text-[#6E6E6E] hover:bg-[#F7F7F7] transition-colors cursor-pointer bg-white flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
                Cancel
              </button>
              <button type="button" onClick={goNext} className="h-12 bg-[#00B14F] text-white px-8 rounded-grab-md text-sm font-bold hover:bg-[#009E47] active:bg-[#00873D] transition-colors cursor-pointer border-none flex items-center gap-2">
                Next: Review & Submit
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Review & Submit */}
        {currentStep === 2 && (
          <div className="space-y-4">
            {/* Review summary — ticket style */}
            <Ticket>
              <TicketHeader
                variant="plain"
                status={<TicketStatus tone="draft">Draft</TicketStatus>}
                title="Partnership Application"
                subtitle={form.contactName || 'Applicant'}
              />

              <TicketSection
                title="Contact Information"
                action={<button type="button" onClick={() => setCurrentStep(1)} className="text-xs text-[#00B14F] font-semibold bg-transparent border-none cursor-pointer hover:underline">Edit</button>}
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                  <TicketField label="Full Name" value={form.contactName} />
                  <TicketField label="Phone" value={form.contactPhone} />
                  <TicketField label="Email" value={form.contactEmail} />
                </div>
              </TicketSection>

              <TicketTear />

              <TicketSection
                title="Proposal Document"
                action={<button type="button" onClick={() => setCurrentStep(1)} className="text-xs text-[#00B14F] font-semibold bg-transparent border-none cursor-pointer hover:underline">Edit</button>}
              >
                <div className="min-w-0">
                  <DocumentList documents={file ? [file] : []} source={form} emptyText="None uploaded" />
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

