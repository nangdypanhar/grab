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
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-6 bg-transparent border-none cursor-pointer">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Small Event Request</h1>
          <p className="text-sm text-gray-500 mt-0.5">Request Grab promotional codes for your event</p>
        </div>
        <div className="flex items-center gap-2">
          {isFilled && (
            <button
              type="button"
              onClick={() => setForm(EMPTY)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-500 hover:bg-red-50 transition-colors cursor-pointer bg-white"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
              Clear form
            </button>
          )}
          <button
            type="button"
            onClick={() => setForm(SAMPLE)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-dashed border-gray-300 text-gray-500 hover:border-[#00B14F] hover:text-[#00B14F] hover:bg-green-50 transition-colors cursor-pointer bg-white"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
            Fill sample data
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Event Information</p>
        <Field id="eventName" label="Event Name" placeholder="e.g. University Tech Festival" value={form.eventName} onChange={v => update('eventName', v)} />

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="organizer" label="Organizer" placeholder="e.g. ABC University" value={form.organizer} onChange={v => update('organizer', v)} />
          <Field id="date" label="Event Date" type="date" value={form.date} onChange={v => update('date', v)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="location" label="Venue" placeholder="e.g. Main Hall" value={form.location} onChange={v => update('location', v)} />
          <Field id="city" label="City" placeholder="e.g. Phnom Penh" value={form.city} onChange={v => update('city', v)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="attendees" label="Attendees" type="number" placeholder="e.g. 200" value={form.attendees} onChange={v => update('attendees', v)} />
          <Field id="promoCodesRequested" label="Promo Codes Requested" type="number" placeholder="e.g. 500" value={form.promoCodesRequested} onChange={v => update('promoCodesRequested', v)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="promoType" className="text-xs font-semibold text-gray-500">Promotional Type</label>
          <select id="promoType" value={form.promoType} required className={inputClass} onChange={e => update('promoType', e.target.value)}>
            <option value="">Select type</option>
            <option>Ride promotion</option>
            <option>Food discount</option>
            <option>GrabPay cashback</option>
            <option>Free delivery</option>
            <option>Other</option>
          </select>
        </div>

        <hr className="border-gray-100" />
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Contact Information</p>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="contactName" label="Name" placeholder="Your full name" value={form.contactName} onChange={v => update('contactName', v)} />
          <Field id="contactPhone" label="Phone" type="tel" placeholder="+855 12 345 678" value={form.contactPhone} onChange={v => update('contactPhone', v)} />
        </div>

        <Field id="contactEmail" label="Email" type="email" placeholder="you@example.com" value={form.contactEmail} onChange={v => update('contactEmail', v)} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="desc" className="text-xs font-semibold text-gray-500">Notes</label>
          <textarea id="desc" value={form.description} placeholder="Describe your event and what you need from Grab..." rows={3} className={inputClass + ' resize-y'} onChange={e => update('description', e.target.value)} />
        </div>

        <div className="flex justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
          <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit" className="bg-grab-green text-white px-6 py-2.5 rounded-md text-sm font-semibold hover:bg-grab-green-dark transition-colors">
            Submit Request
          </button>
        </div>
      </form>
    </div>
  );
}

const inputClass = 'w-full px-3 py-2.5 rounded-md border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-grab-green focus:ring-1 focus:ring-grab-green/20 transition';

function Field({ id, label, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-gray-500">{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} required className={inputClass} onChange={e => onChange(e.target.value)} />
    </div>
  );
}
