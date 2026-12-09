import { useState, useCallback, useRef, useEffect } from 'react';

const EMPTY = {
  orgName: '',
  orgType: '',
  eventTitle: '',
  eventDate: '',
  eventLocation: '',
  targetAudience: '',
  expectedAttendees: '',
  budgetRange: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  eventDetails: '',
};

const SAMPLE = {
  orgName: 'Southeast Asia Events Co.',
  orgType: 'Event Agency',
  eventTitle: 'National Youth Festival 2027',
  eventDate: '2027-01-15',
  eventLocation: 'Koh Pich Convention Center',
  targetAudience: 'University students',
  expectedAttendees: '2000',
  budgetRange: '$5,000 - $15,000',
  contactName: 'Sari Vong',
  contactPhone: '+855 12 345 678',
  contactEmail: 'sari@seaevents.com',
  eventDetails: 'A large-scale youth festival targeting university students across Cambodia. We plan to feature live music, tech demos, food stalls, and career workshops. Grab partnership would provide transportation discounts for attendees and brand visibility through on-site activations.',
};

export default function EventForm({ onBack, onSubmitted }) {
  const [form, setForm] = useState(EMPTY);
  const [fileName, setFileName] = useState('');

  const isFilled = form.orgName !== '';

  const update = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const fillSample = useCallback(() => {
    setForm(SAMPLE);
    setFileName('Partnership_Proposal_Youth_Festival.pdf');
  }, []);

  const clearForm = useCallback(() => {
    setForm(EMPTY);
    setFileName('');
  }, []);

  const handleSubmit = useCallback(e => {
    e.preventDefault();
    onSubmitted(form);
  }, [form, onSubmitted]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-5 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Partnership Application</h1>
          <p className="text-sm text-gray-500 mt-0.5">Submit your proposal for large-scale event partnership.</p>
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="Proposal Document" number={1} defaultOpen>
          <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 rounded-lg py-6 cursor-pointer hover:border-[#00B14F] hover:bg-green-50/30 transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className="mb-2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
            </svg>
            <span className="text-sm font-medium text-gray-600">Upload your proposal</span>
            <span className="text-xs text-gray-400 mt-0.5">PDF, DOC, DOCX, or PPTX (max 10MB)</span>
            <input type="file" className="hidden" accept=".pdf,.doc,.docx,.pptx" onChange={e => setFileName(e.target.files?.[0]?.name || '')} />
          </label>
          {fileName && (
            <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg text-sm text-green-700">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              {fileName}
              <button type="button" onClick={() => setFileName('')} className="ml-auto text-green-400 hover:text-green-600 bg-transparent border-none cursor-pointer p-0">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
          )}
        </Section>

        <Section title="Organization" number={2} defaultOpen>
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

        <Section title="Event Details" number={3} defaultOpen>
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
          <div className="grid sm:grid-cols-2 gap-4">
            <Dropdown
              label="Budget Range"
              placeholder="Select range"
              value={form.budgetRange}
              onChange={v => update('budgetRange', v)}
              options={['Under $5,000', '$5,000 - $15,000', '$15,000 - $50,000', 'Over $50,000']}
              customInput="Enter custom amount..."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="eventDetails" className="text-xs font-medium text-gray-600">Description</label>
            <textarea id="eventDetails" value={form.eventDetails} placeholder="Describe your event, goals, and what you're looking for from Grab..." rows={4} className={inputClass + ' !h-auto min-h-[104px] py-3 leading-relaxed resize-y'} onChange={e => update('eventDetails', e.target.value)} />
          </div>
        </Section>

        <Section title="Contact Information" number={4}>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field id="bcontact" label="Full Name" placeholder="Your full name" value={form.contactName} onChange={v => update('contactName', v)} />
            <Field id="bphone" label="Phone" type="tel" placeholder="+855 12 345 678" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
            <Field id="bemail" label="Email" type="email" placeholder="you@example.com" value={form.contactEmail} onChange={v => update('contactEmail', v)} />
          </div>
        </Section>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onBack} className="h-12 px-6 rounded-grab-md text-sm font-bold border border-[#E5E5E5] text-[#6E6E6E] hover:bg-[#F7F7F7] transition-colors cursor-pointer bg-white">
            Cancel
          </button>
          <button type="submit" className="h-12 bg-[#00B14F] text-white px-6 rounded-grab-md text-sm font-bold hover:bg-[#009E47] active:bg-[#00873D] transition-colors cursor-pointer border-none">
            Submit Proposal
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, number, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-200 rounded-grab-md">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-3.5 bg-transparent border-none cursor-pointer text-left hover:bg-gray-50/50 transition-colors"
      >
        <span className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">{number}</span>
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
