import { useState, useCallback } from 'react';

export default function BigEventForm({ onBack, onSubmitted }) {
  const [form, setForm] = useState({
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
  });
  const [fileName, setFileName] = useState('Partnership_Proposal_Youth_Festival.pdf');

  const update = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = useCallback(e => {
    e.preventDefault();
    onSubmitted(form);
  }, [form, onSubmitted]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-6 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="mb-2">
        <h1 className="text-xl font-bold text-gray-900">Partnership Application</h1>
        <p className="text-sm text-gray-500 mt-0.5">Submit your proposal for large-scale event partnership with Grab</p>
      </div>

      {/* Upload Area */}
      <div className="border border-dashed border-gray-300 rounded-lg p-6 text-center mt-6 mb-6 hover:border-purple-400 transition-colors">
        <label className="cursor-pointer">
          <span className="text-sm font-medium text-purple-600 hover:underline">Upload Your Proposal</span>
          <input type="file" className="hidden" accept=".pdf,.doc,.docx,.pptx" onChange={e => setFileName(e.target.files?.[0]?.name || '')} />
        </label>
        <p className="text-xs text-gray-400 mt-1">PDF, DOC, DOCX, or PPTX — max 10MB</p>
        {fileName && (
          <div className="mt-3 inline-flex items-center gap-2 bg-purple-50 px-3 py-1.5 rounded text-sm text-purple-700">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1h7l3 3v9a2 2 0 01-2 2H3a2 2 0 01-2-2V3a2 2 0 012-2z" /></svg>
            {fileName}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Organization</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="orgName" label="Organization Name" value={form.orgName} onChange={v => update('orgName', v)} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="orgType" className="text-xs font-semibold text-gray-500">Organization Type</label>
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

        <hr className="border-gray-100" />
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Event Details</p>

        <Field id="eventTitle" label="Event Title" value={form.eventTitle} onChange={v => update('eventTitle', v)} />

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="eventDate" label="Event Date" type="date" value={form.eventDate} onChange={v => update('eventDate', v)} />
          <Field id="eventLocation" label="Location" value={form.eventLocation} onChange={v => update('eventLocation', v)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="targetAudience" label="Target Audience" value={form.targetAudience} onChange={v => update('targetAudience', v)} />
          <Field id="expectedAttendees" label="Expected Attendees" type="number" value={form.expectedAttendees} onChange={v => update('expectedAttendees', v)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="budgetRange" className="text-xs font-semibold text-gray-500">Budget Range</label>
          <select id="budgetRange" value={form.budgetRange} required className={inputClass} onChange={e => update('budgetRange', e.target.value)}>
            <option value="">Select range</option>
            <option>Under $5,000</option>
            <option>$5,000 - $15,000</option>
            <option>$15,000 - $50,000</option>
            <option>Over $50,000</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="eventDetails" className="text-xs font-semibold text-gray-500">Event Details</label>
          <textarea id="eventDetails" value={form.eventDetails} rows={4} className={inputClass + ' resize-y'} onChange={e => update('eventDetails', e.target.value)} />
        </div>

        <hr className="border-gray-100" />
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Contact</p>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field id="bcontact" label="Name" value={form.contactName} onChange={v => update('contactName', v)} />
          <Field id="bphone" label="Phone" type="tel" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
          <Field id="bemail" label="Email" type="email" value={form.contactEmail} onChange={v => update('contactEmail', v)} />
        </div>

        <div className="flex justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
          <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit" className="bg-purple-600 text-white px-6 py-2.5 rounded-md text-sm font-semibold hover:bg-purple-700 transition-colors">
            Submit Proposal
          </button>
        </div>
      </form>
    </div>
  );
}

const inputClass = 'w-full px-3 py-2.5 rounded-md border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-grab-green focus:ring-1 focus:ring-grab-green/20 transition';

function Field({ id, label, type = 'text', value, onChange }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-gray-500">{label}</label>
      <input id={id} type={type} value={value} required className={inputClass} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
