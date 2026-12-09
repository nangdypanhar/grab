import { SAMPLE_BIG_EVENTS } from '../data/constants';

export default function BigEventApplications({ onBack, onSelectEvent }) {
  const high = SAMPLE_BIG_EVENTS.filter(e => e.potential === 'high');
  const medium = SAMPLE_BIG_EVENTS.filter(e => e.potential === 'medium');
  const low = SAMPLE_BIG_EVENTS.filter(e => e.potential === 'low');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-5 py-10">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-grab-gray hover:text-grab-dark mb-6 transition-colors bg-transparent border-none cursor-pointer">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Back
      </button>

      <div className="mb-8">
        <p className="text-xs font-bold text-purple-500 uppercase tracking-[0.12em] mb-2">Briefly list info along the 3 options</p>
        <h1 className="text-2xl font-extrabold text-grab-dark mb-2">Big Event Applications</h1>
      </div>

      <div className="flex flex-col gap-6">
        <PotentialGroup
          label="High Potential"
          desc="Strong partnership opportunities. Review these first."
          color="green"
          count={high.length}
          events={high}
          onSelect={onSelectEvent}
        />
        <PotentialGroup
          label="Medium Potential"
          desc="Potential opportunities requiring further consideration."
          color="amber"
          count={medium.length}
          events={medium}
          onSelect={onSelectEvent}
        />
        <PotentialGroup
          label="Low Potential"
          desc="Lower priority proposals for review."
          color="red"
          count={low.length}
          events={low}
          onSelect={onSelectEvent}
        />
      </div>
    </div>
  );
}

function PotentialGroup({ label, desc, color, count, events, onSelect }) {
  const colors = {
    green: { bg: 'bg-grab-green-light', text: 'text-grab-green-dark', badge: 'bg-grab-green text-white' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-700', badge: 'bg-amber-500 text-white' },
    red: { bg: 'bg-red-50', text: 'text-red-700', badge: 'bg-red-500 text-white' },
  };
  const c = colors[color];

  return (
    <div className="bg-white border border-gray-100 rounded-grab-md overflow-hidden">
      <div className={`${c.bg} px-6 py-4 flex items-center justify-between`}>
        <div>
          <h3 className={`text-sm font-bold ${c.text}`}>{label}</h3>
          <p className="text-xs text-grab-gray mt-0.5">{desc}</p>
        </div>
        <span className={`${c.badge} px-3 py-1 rounded-full text-xs font-bold`}>
          {count} applications
        </span>
      </div>
      {events.map(ev => (
        <button
          key={ev.id}
          className="w-full flex items-center justify-between px-6 py-4 border-t border-gray-50 hover:bg-gray-50 transition-colors text-left cursor-pointer bg-transparent border-x-0 border-b-0"
          onClick={() => onSelect(ev)}
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <span className="text-xs font-bold text-purple-600">{ev.aiScore}</span>
            </div>
            <div>
              <p className="text-sm font-bold text-grab-dark">{ev.title}</p>
              <p className="text-xs text-grab-gray-text">{ev.organizer} · {ev.attendees.toLocaleString()} attendees · {ev.location}</p>
            </div>
          </div>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round"><path d="M6 3l5 5-5 5" /></svg>
        </button>
      ))}
    </div>
  );
}
