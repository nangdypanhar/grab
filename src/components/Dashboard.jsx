import { useState, useMemo, useRef, useEffect } from 'react';

const LIFECYCLE_STEPS = [
  { key: 'review', label: 'To Review', desc: 'New applications' },
  { key: 'waiting', label: 'Waiting on Reply', desc: 'Sent back to organizer' },
  { key: 'decision', label: 'Offer Sent', desc: 'Pending organizer response' },
  { key: 'closed', label: 'Completed', desc: 'Accepted or declined' },
];

const POTENTIAL_COLOR = { High: '#10b981', Medium: '#f59e0b', Low: '#ef4444' };

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function getScoreGrade(score) {
  if (score >= 80) return { label: 'Excellent', color: '#10b981', bg: 'bg-emerald-50 border-emerald-200' };
  if (score >= 60) return { label: 'Good', color: '#f59e0b', bg: 'bg-amber-50 border-amber-200' };
  if (score >= 40) return { label: 'Fair', color: '#f97316', bg: 'bg-orange-50 border-orange-200' };
  return { label: 'Low', color: '#ef4444', bg: 'bg-red-50 border-red-200' };
}

export default function Dashboard({ submissions, onNavigate, isAdmin, onSelectEvent }) {
  const [activeStep, setActiveStep] = useState('review');
  const [search, setSearch] = useState('');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [previewId, setPreviewId] = useState(null);

  const counts = useMemo(() => {
    const c = { review: 0, waiting: 0, decision: 0, closed: 0 };
    submissions.forEach(s => { if (c[s.lifecycle] !== undefined) c[s.lifecycle]++; });
    return c;
  }, [submissions]);

  const filtered = useMemo(() => {
    let list = submissions.filter(s => s.lifecycle === activeStep);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s => s.title.toLowerCase().includes(q) || s.organizer.toLowerCase().includes(q));
    }
    if (sizeFilter !== 'all') list = list.filter(s => s.type.toLowerCase() === sizeFilter);
    return [...list].sort((a, b) => b.aiScore - a.aiScore);
  }, [submissions, activeStep, search, sizeFilter]);

  const previewEvent = filtered.find(s => s.id === previewId) || null;

  if (!isAdmin) {
    return <OrganizerDashboard submissions={submissions} onNavigate={onNavigate} onSelectEvent={onSelectEvent} />;
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6">
      {/* Header row */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Partnerships</p>
        <h1 className="text-2xl font-extrabold text-gray-900">Review Queue</h1>
      </div>

      {/* Pipeline stepper — horizontal connected steps */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-1 mb-6 grid grid-cols-2 gap-1 md:flex md:gap-0">
        {LIFECYCLE_STEPS.map((step, i) => {
          const active = activeStep === step.key;
          const count = counts[step.key];
          return (
            <button
              key={step.key}
              onClick={() => { setActiveStep(step.key); setPreviewId(null); }}
              className={`flex-1 relative flex flex-col items-center py-3 px-2 rounded-grab-md transition-all cursor-pointer border-none ${
                active
                  ? 'bg-[#00875A] text-white shadow-sm'
                  : 'bg-transparent text-gray-500 hover:text-[#00875A] hover:bg-green-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-[13px] sm:text-sm font-bold text-center ${active ? 'text-white' : 'text-gray-700'}`}>{step.label}</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400'
                }`}>{count}</span>
              </div>
              <span className={`text-xs md:text-[10px] mt-0.5 text-center leading-snug ${active ? 'text-green-200' : 'text-gray-400'}`}>{step.desc}</span>
              {i < LIFECYCLE_STEPS.length - 1 && (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke={active ? 'rgba(255,255,255,0.3)' : '#d1d5db'} strokeWidth="2" strokeLinecap="round" className="hidden md:block absolute -right-1.5 top-1/2 -translate-y-1/2 z-10">
                  <path d="M6 4l4 4-4 4" />
                </svg>
              )}
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-0 sm:max-w-sm">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className="absolute left-3 top-1/2 -translate-y-1/2">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search by name or organizer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-grab-md text-sm focus:outline-none focus:ring-2 focus:ring-[#00B14F]/20 focus:border-[#00B14F]"
          />
        </div>
        <FilterDropdown
          value={sizeFilter}
          onChange={setSizeFilter}
          options={[
            { value: 'all', label: 'All sizes' },
            { value: 'small', label: 'Small events' },
            { value: 'big', label: 'Big events' },
          ]}
        />
        <span className="hidden sm:inline text-xs text-gray-400 ml-auto">
          Sorted by AI score (highest first)
        </span>
      </div>

      {/* Main area */}
      <div className="flex gap-5 items-start">
        {/* Card list */}
        <div className={`${previewEvent ? 'flex-1 min-w-0' : 'w-full'} transition-all space-y-3`}>
          {filtered.length === 0 && (
            <div className="bg-white border border-gray-200 rounded-grab-lg p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 9h6M9 13h4" /></svg>
              </div>
              <p className="text-sm text-gray-400">No applications in this stage</p>
            </div>
          )}
          {filtered.map(s => {
            const grade = getScoreGrade(s.aiScore);
            const isSelected = previewId === s.id;
            return (
              <div
                key={s.id}
                onClick={() => setPreviewId(isSelected ? null : s.id)}
                className={`bg-white border rounded-grab-lg p-4 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[#00B14F] shadow-md ring-2 ring-[#00B14F]/15 bg-[#00B14F]/[0.02]'
                    : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                } ${s.receivedAgo === 'Just now' ? 'highlight-new' : ''}`}
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  {/* AI score badge — left */}
                  <div className="shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-grab-md flex flex-col items-center justify-center border" style={{ borderColor: grade.color + '30', backgroundColor: grade.color + '08' }}>
                    <span className="text-xl font-extrabold leading-none" style={{ color: grade.color }}>{s.aiScore}</span>
                    <span className="text-[9px] font-semibold uppercase tracking-wide mt-0.5" style={{ color: grade.color }}>{grade.label}</span>
                  </div>

                  {/* Info — middle */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="text-sm font-bold text-gray-900 line-clamp-2 sm:truncate">{s.title}</h3>
                      <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                        s.type === 'Big' ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-500'
                      }`}>{s.type === 'Big' ? 'Large' : 'Small'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                      <p className="text-xs text-gray-400 truncate max-w-full">{s.organizer} · {s.refId}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00875A] bg-[#00875A]/8 px-1.5 py-0.5 rounded-md shrink-0">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>
                        {s.attendees?.toLocaleString()} attendees
                      </span>
                    </div>
                    {/* Score mini-bar */}
                    <div className="mt-2 h-1.5 rounded-full overflow-hidden bg-gray-100 max-w-[160px]">
                      <div className="h-full rounded-full transition-all duration-500" style={{
                        width: `${s.aiScore}%`,
                        backgroundColor: grade.color,
                      }} />
                    </div>
                  </div>

                  {/* Meta — right */}
                  <div className="shrink-0 flex items-center gap-2 sm:gap-5 text-xs text-gray-400">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wide text-gray-400 mb-0.5">Event</p>
                      <p className="text-sm font-semibold text-gray-700">{formatDate(s.date)}</p>
                    </div>
                    {s.reviewer && (
                      <div className="hidden sm:flex w-7 h-7 rounded-full bg-[#00875A] text-white items-center justify-center text-[10px] font-bold" title={s.reviewer}>
                        {s.reviewer.split(' ').map(w => w[0]).join('')}
                      </div>
                    )}
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#d1d5db" strokeWidth="1.5" strokeLinecap="round" className="shrink-0">
                      <path d="M6 4l4 4-4 4" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length > 0 && (
            <p className="text-xs text-gray-400 text-center pt-1">
              {filtered.length} application{filtered.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {/* Detail side panel */}
        {previewEvent && (
          <div className="hidden lg:block w-[340px] shrink-0 sticky top-20">
            <DetailPanel event={previewEvent} onOpen={onSelectEvent} />
          </div>
        )}
      </div>

      {/* Detail bottom sheet on smaller screens */}
      {previewEvent && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setPreviewId(null)}
        >
          <div
            className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-grab-lg fade-slide-up"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewId(null)}
              aria-label="Close"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center border-none cursor-pointer hover:bg-white/30"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
            <DetailPanel event={previewEvent} onOpen={onSelectEvent} />
          </div>
        </div>
      )}
    </div>
  );
}

function DetailPanel({ event, onOpen }) {
  const criteria = event.criteria || {};
  const CRITERIA_LIST = [
    { key: 'audienceReach', label: 'Audience reach', max: 30, color: '#00B14F',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg> },
    { key: 'audienceFit', label: 'Audience fit', max: 25, color: '#3B82F6',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg> },
    { key: 'brandVisibility', label: 'Brand visibility', max: 25, color: '#8B5CF6',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> },
    { key: 'partnershipPotential', label: 'Partnership potential', max: 20, color: '#F59E0B',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg> },
  ];

  const grade = getScoreGrade(event.aiScore);

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
      {/* Score hero */}
      <div className="relative p-6 pb-5 bg-gradient-to-br from-[#00875A] to-[#00A86B] text-white">
        <div className="flex items-start justify-between gap-3 mb-4 pr-8 lg:pr-0">
          <div>
            <h3 className="font-bold text-lg leading-tight">{event.title}</h3>
            <p className="text-green-200 text-xs mt-1">{event.organizer}</p>
          </div>
          <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
            event.type === 'Big' ? 'bg-white/20 text-green-100' : 'bg-white/10 text-green-200'
          }`}>{event.type === 'Big' ? 'Large' : 'Small'}</span>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-green-200 mb-1">AI Score</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold leading-none">{event.aiScore}</span>
              <span className="text-lg text-green-300 font-medium">/100</span>
            </div>
          </div>
          <span className="text-xs font-semibold px-2 py-1 rounded-lg mb-1" style={{
            backgroundColor: grade.color + '25',
            color: grade.color,
          }}>
            {event.potential} potential
          </span>
        </div>
        <div className="mt-4 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${event.aiScore}%`, backgroundColor: grade.color }} />
        </div>
      </div>

      {/* Criteria breakdown — each bar has its own color */}
      <div className="p-5 border-b border-gray-100">
        <p className="text-xs font-semibold text-gray-900 uppercase tracking-wide mb-3">Score Breakdown</p>
        <div className="space-y-3">
          {CRITERIA_LIST.map(c => {
            const val = criteria[c.key] || 0;
            const pct = Math.round((val / c.max) * 100);
            return (
              <div key={c.key} className="flex items-center gap-3">
                <span className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center" style={{ backgroundColor: c.color + '15', color: c.color }}>{c.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-600">{c.label}</span>
                    <span className="text-xs font-bold" style={{ color: c.color }}>{val}<span className="text-gray-400 font-normal">/{c.max}</span></span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{
                      width: `${pct}%`,
                      backgroundColor: c.color,
                    }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick info */}
      <div className="p-5 space-y-2.5 border-b border-gray-100">
        <InfoRow label="Event date" value={formatDateLong(event.date)} />
        <InfoRow label="Attendees" value={event.attendees?.toLocaleString()} />
        {event.reviewer && <InfoRow label="Reviewer" value={event.reviewer} />}
        <InfoRow label="Received" value={event.receivedAgo} />
      </div>

      {/* CTA */}
      <div className="p-5">
        <button
          onClick={() => onOpen(event)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-grab-md text-sm font-bold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none"
        >
          Open full review
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-400">{label}</span>
      <span className="text-xs font-semibold text-gray-700">{value}</span>
    </div>
  );
}

function formatDateLong(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatSubmittedAt(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date)) return d;
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  let h = date.getHours();
  const min = String(date.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${dd}/${mm}/${yyyy} at ${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

function OrganizerDashboard({ submissions, onNavigate, onSelectEvent }) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(submissions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = submissions.slice((safePage - 1) * pageSize, safePage * pageSize);

  const underReview = submissions.filter(s => s.lifecycle === 'review').length;
  const actionNeeded = submissions.filter(s => s.lifecycle === 'waiting').length;
  const offerReceived = submissions.filter(s => s.lifecycle === 'decision').length;
  const accepted = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs === 'success').length;
  const declined = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs === 'declined').length;

  const nearest = [...submissions]
    .filter(s => s.date && new Date(s.date + 'T00:00:00') >= new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

  function statusLabel(s) {
    if (s.lifecycle === 'review') return 'Under review';
    if (s.lifecycle === 'waiting') return 'Action required';
    if (s.lifecycle === 'decision') return 'Offer received';
    if (s.closedAs === 'success') return 'Accepted';
    return 'Declined';
  }

  function statusStyle(s) {
    if (s.lifecycle === 'review') return 'bg-blue-50 text-blue-700';
    if (s.lifecycle === 'waiting') return 'bg-amber-50 text-amber-700';
    if (s.lifecycle === 'decision') return 'bg-purple-50 text-purple-700';
    if (s.closedAs === 'success') return 'bg-emerald-50 text-emerald-700';
    if (s.closedAs === 'declined') return 'bg-red-50 text-red-600';
    return 'bg-gray-100 text-gray-600';
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Grab Event</p>
          <h1 className="text-2xl font-extrabold text-gray-900">My Events</h1>
        </div>
        <button
          onClick={() => onNavigate('big-form')}
          className="bg-[#00B14F] text-white px-4 py-2.5 rounded-grab-md text-sm font-semibold hover:bg-[#009E47] transition-colors cursor-pointer border-none flex items-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
          New Event Proposal
        </button>
      </div>

      {/* Quick stat boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <StatBox
          label="Active"
          value={underReview}
          sub={`${submissions.length} total events`}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
          color="border-blue-200 bg-blue-50/40"
        />
        <StatBox
          label="Needs Attention"
          value={actionNeeded + offerReceived}
          sub="Requires your response"
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>}
          color="border-amber-200 bg-amber-50/40"
          highlight={(actionNeeded + offerReceived) > 0}
        />
        <StatBox
          label="Completed"
          value={accepted + declined}
          sub={accepted > 0 ? `${accepted} accepted · ${declined} declined` : `${declined} declined`}
          icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>}
          color="border-emerald-200 bg-emerald-50/40"
        />
      </div>

      {/* Upcoming event highlight */}
      {nearest && (
        <button
          type="button"
          onClick={() => onSelectEvent(nearest)}
          className="group w-full text-left bg-white border border-gray-200 rounded-grab-lg p-4 mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 cursor-pointer transition-all hover:border-[#00B14F]/50 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00B14F]/30"
        >
          <div className="w-12 h-12 rounded-grab-md bg-[#00B14F]/10 flex items-center justify-center shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="1.5" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <div className="flex-1 min-w-[160px]">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide">Next upcoming event</p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">{nearest.title}</p>
          </div>
          <div className="sm:text-right shrink-0 ml-16 sm:ml-0">
            <p className="text-lg font-extrabold text-gray-900">{formatDateLong(nearest.date)}</p>
            <p className="text-xs text-gray-400">{nearest.attendees?.toLocaleString()} attendees</p>
          </div>
          <span className={`shrink-0 text-[11px] font-semibold px-2 py-1 rounded-lg ${statusStyle(nearest)}`}>
            {statusLabel(nearest)}
          </span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="shrink-0 text-gray-300 group-hover:text-[#00B14F] transition-colors">
            <path d="M6 4l4 4-4 4" />
          </svg>
        </button>
      )}

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/60">
              <th className="text-left font-semibold text-gray-500 px-4 sm:px-5 py-3">Event</th>
              <th className="hidden sm:table-cell text-left font-semibold text-gray-500 px-4 py-3">Type</th>
              <th className="text-left font-semibold text-gray-500 px-4 py-3">Status</th>
              <th className="hidden md:table-cell text-left font-semibold text-gray-500 px-4 py-3">Submitted At</th>
              <th className="px-2 sm:px-4 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {paged.map((s, i) => (
              <tr key={s.id} onClick={() => onSelectEvent(s)} className={`cursor-pointer hover:bg-gray-50/50 transition-colors ${i < paged.length - 1 ? 'border-b border-gray-100' : ''}`}>
                {/* Event name + organizer */}
                <td className="px-4 sm:px-5 py-3">
                  <p className="font-semibold text-gray-900 leading-tight">{s.title}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                    <span className="text-xs text-gray-400">{s.organizer}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00875A] bg-[#00875A]/8 px-1.5 py-0.5 rounded-md">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>
                      {s.attendees?.toLocaleString()} attendees
                    </span>
                  </div>
                </td>
                {/* Type */}
                <td className="hidden sm:table-cell px-4 py-3">
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                    s.type === 'Big' ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-500'
                  }`}>{s.type === 'Big' ? 'Large' : 'Small'}</span>
                </td>
                {/* Status */}
                <td className="px-4 py-3">
                  <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${statusStyle(s)}`}>
                    {statusLabel(s)}
                  </span>
                </td>
                {/* Submitted */}
                <td className="hidden md:table-cell px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatSubmittedAt(s.submittedDate)}</td>
                {/* View arrow */}
                <td className="px-2 sm:px-4 py-3">
                  <button
                    onClick={e => { e.stopPropagation(); onSelectEvent(s); }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-[#00B14F] hover:bg-green-50 transition-colors bg-transparent border-none cursor-pointer"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M6 4l4 4-4 4" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <div className="px-4 sm:px-5 py-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-gray-400">
            {submissions.length > pageSize
              ? `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, submissions.length)} of ${submissions.length} events`
              : `${submissions.length} event${submissions.length !== 1 ? 's' : ''}`}
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-default bg-transparent border-none cursor-pointer transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold border-none cursor-pointer transition-colors ${
                    p === safePage
                      ? 'bg-[#00B14F] text-white'
                      : 'bg-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-default bg-transparent border-none cursor-pointer transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, sub, icon, color, highlight }) {
  return (
    <div className={`rounded-grab-lg border p-4 ${color} transition-all ${highlight ? 'ring-2 ring-amber-300/50' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-gray-500">{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-extrabold text-gray-900">{value}</p>
      <p className="text-xs sm:text-[11px] text-gray-400 mt-0.5">{sub}</p>
    </div>
  );
}

function FilterDropdown({ value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-2 px-3 py-2 rounded-grab-md border bg-white text-sm font-medium transition-colors cursor-pointer ${
          open ? 'border-[#00B14F] ring-2 ring-[#00B14F]/15' : 'border-gray-200 hover:bg-gray-50'
        } text-gray-700`}
      >
        {selected?.label || value}
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`shrink-0 transition-transform text-gray-400 ${open ? 'rotate-180' : ''}`}>
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 min-w-[160px] bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-30">
          {options.map((opt, i) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer border-none ${
                  active ? 'bg-green-50 text-[#00B14F] font-semibold' : 'text-gray-700 hover:bg-gray-50'
                }`}
                style={i < options.length - 1 ? { borderBottom: '1px solid #f3f4f6' } : {}}
              >
                <span className="flex-1">{opt.label}</span>
                {active && (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
                    <path d="M3.5 8.5l3 3 6-6" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
