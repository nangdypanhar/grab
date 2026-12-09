import { useState, useCallback } from 'react';

const EMPTY = {
  eventName: '',
  organizer: '',
  date: '',
  location: '',
  city: '',
  attendees: '',
  promoCodesRequested: '',
  promoType: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  description: '',
};

const SAMPLE = {
  eventName: 'University Tech Festival',
  organizer: 'ABC University',
  date: '2026-12-16',
  location: 'University Main Hall',
  city: 'Phnom Penh',
  attendees: '200',
  promoCodesRequested: '500',
  promoType: 'Ride promotion',
  contactName: 'Sari Vong',
  contactPhone: '+855 12 345 678',
  contactEmail: 'sari.vong@abcuni.edu.kh',
  description: 'University event requesting 500 promotional codes with a $2 discount per ride for attendees.',
};

export default function SmallEventForm({ onBack, onSubmitted }) {
  const [form, setForm] = useState(EMPTY);

  const isFilled = form.eventName !== '';

  const update = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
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
          <h1 className="text-lg font-bold text-gray-900">Small Event Request</h1>
          <p className="text-sm text-gray-500 mt-0.5">Request Grab promotional codes for your event.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isFilled && (
            <button type="button" onClick={() => setForm(EMPTY)} className="text-xs font-medium text-red-500 hover:text-red-600 bg-transparent border-none cursor-pointer">
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setForm(SAMPLE)}
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 text-gray-500 hover:border-[#00B14F] hover:text-[#00B14F] transition-colors cursor-pointer bg-white"
          >
            Fill sample
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="Event Information" number={1} defaultOpen>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Field id="eventName" label="Event Name" placeholder="e.g. University Tech Festival" value={form.eventName} onChange={v => update('eventName', v)} />
            </div>
            <Field id="organizer" label="Organizer" placeholder="e.g. ABC University" value={form.organizer} onChange={v => update('organizer', v)} />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field id="date" label="Event Date" type="date" value={form.date} onChange={v => update('date', v)} />
            <Field id="location" label="Venue" placeholder="e.g. Main Hall" value={form.location} onChange={v => update('location', v)} />
            <Field id="city" label="City" placeholder="e.g. Phnom Penh" value={form.city} onChange={v => update('city', v)} />
          </div>
        </Section>

        <Section title="Promo Details" number={2} defaultOpen>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field id="attendees" label="Expected Attendees" type="number" placeholder="e.g. 200" value={form.attendees} onChange={v => update('attendees', v)} />
            <Field id="promoCodesRequested" label="Promo Codes Requested" type="number" placeholder="e.g. 500" value={form.promoCodesRequested} onChange={v => update('promoCodesRequested', v)} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="promoType" className="text-xs font-medium text-gray-600">Promotional Type</label>
              <select id="promoType" value={form.promoType} required className={inputClass} onChange={e => update('promoType', e.target.value)}>
                <option value="">Select type</option>
                <option>Ride promotion</option>
                <option>Food discount</option>
                <option>GrabPay cashback</option>
                <option>Free delivery</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="desc" className="text-xs font-medium text-gray-600">Notes (optional)</label>
            <textarea id="desc" value={form.description} placeholder="Anything else we should know about your event..." rows={4} className={inputClass + ' min-h-[96px] leading-relaxed resize-y'} onChange={e => update('description', e.target.value)} />
          </div>
        </Section>

        <Section title="Contact Information" number={3}>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field id="contactName" label="Full Name" placeholder="Your full name" value={form.contactName} onChange={v => update('contactName', v)} />
            <Field id="contactPhone" label="Phone" type="tel" placeholder="+855 12 345 678" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
            <Field id="contactEmail" label="Email" type="email" placeholder="you@example.com" value={form.contactEmail} onChange={v => update('contactEmail', v)} />
          </div>
        </Section>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer bg-white">
            Cancel
          </button>
          <button type="submit" className="bg-[#00B14F] text-white px-6 py-2.5 rounded-grab-md text-sm font-semibold hover:bg-[#009E47] transition-colors cursor-pointer border-none">
            Submit Request
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, number, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-200 rounded-grab-md overflow-hidden">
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

const inputClass = 'w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/10 transition';

function Field({ id, label, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-600">{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} required className={inputClass} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
