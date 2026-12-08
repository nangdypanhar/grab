import { useState, useCallback } from 'react';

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

export default function BigEventForm({ onBack, onSubmitted }) {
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
    <div className="max-w-5xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-5 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex items-start justify-between mb-6">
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
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 text-gray-500 hover:border-purple-400 hover:text-purple-600 transition-colors cursor-pointer bg-white"
          >
            Fill sample
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="Proposal Document" number={1} defaultOpen>
          <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 rounded-lg py-6 cursor-pointer hover:border-purple-400 hover:bg-purple-50/30 transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className="mb-2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
            </svg>
            <span className="text-sm font-medium text-gray-600">Upload your proposal</span>
            <span className="text-xs text-gray-400 mt-0.5">PDF, DOC, DOCX, or PPTX (max 10MB)</span>
            <input type="file" className="hidden" accept=".pdf,.doc,.docx,.pptx" onChange={e => setFileName(e.target.files?.[0]?.name || '')} />
          </label>
          {fileName && (
            <div className="flex items-center gap-2 bg-purple-50 px-3 py-2 rounded-lg text-sm text-purple-700">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              {fileName}
              <button type="button" onClick={() => setFileName('')} className="ml-auto text-purple-400 hover:text-purple-600 bg-transparent border-none cursor-pointer p-0">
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
            <div className="flex flex-col gap-1.5">
              <label htmlFor="orgType" className="text-xs font-medium text-gray-600">Organization Type</label>
              <select id="orgType" value={form.orgType} required className={inputClass} onChange={e => update('orgType', e.target.value)}>
                <option value="">Select type</option>
                <option>University</option>
                <option>Non-profit</option>
                <option>Corporate</option>
                <option>Government</option>
                <option>Community Group</option>
                <option>Event Agency</option>
              </select>
            </div>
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
            <div className="flex flex-col gap-1.5">
              <label htmlFor="budgetRange" className="text-xs font-medium text-gray-600">Budget Range</label>
              <select id="budgetRange" value={form.budgetRange} required className={inputClass} onChange={e => update('budgetRange', e.target.value)}>
                <option value="">Select range</option>
                <option>Under $5,000</option>
                <option>$5,000 - $15,000</option>
                <option>$15,000 - $50,000</option>
                <option>Over $50,000</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="eventDetails" className="text-xs font-medium text-gray-600">Description</label>
            <textarea id="eventDetails" value={form.eventDetails} placeholder="Describe your event, goals, and what you're looking for from Grab..." rows={4} className={inputClass + ' resize-y'} onChange={e => update('eventDetails', e.target.value)} />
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
          <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer bg-white">
            Cancel
          </button>
          <button type="submit" className="bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 transition-colors cursor-pointer border-none">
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
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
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
        <div className="px-6 pb-6 pt-2 space-y-4 border-t border-gray-100">
          {children}
        </div>
      )}
    </div>
  );
}

const inputClass = 'w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 transition';

function Field({ id, label, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-600">{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} required className={inputClass} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
