import { useState, useMemo } from 'react';
import CollapsibleText from './CollapsibleText';
import AdminOverview from './AdminOverview';
import StatTile from './StatTile';

const LIFECYCLE_STEPS = [
  { key: 'review', label: 'To Review', desc: 'New applications' },
  { key: 'waiting', label: 'In Discussion', desc: 'More info needed' },
  { key: 'decision', label: 'Offer Sent', desc: 'Pending organizer response' },
  { key: 'closed', label: 'Completed', desc: 'Accepted or declined' },
];

// Remember Overview vs list across visits (e.g. coming back from a full review / status page).
let lastAdminView = 'overview';
let lastOrgView = 'overview';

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

// ---- Admin queue sorting ----

// Lower bound of a budget range: "$5,000 - $15,000" → 5000, "Under $1,000" → 0, "Over $50,000" → 50000.
function budgetValue(b) {
  if (!b) return null;
  if (/^under/i.test(b)) return 0;
  const n = b.replace(/,/g, '').match(/\d+(\.\d+)?/);
  return n ? Number(n[0]) : null;
}

const SORT_OPTIONS = [
  { key: 'aiScore', label: 'AI score', value: s => s.aiScore ?? null, defaultDir: 'desc', asc: 'Lowest first', desc: 'Highest first' },
  { key: 'attendees', label: 'Attendees', value: s => s.attendees ?? null, defaultDir: 'desc', asc: 'Fewest first', desc: 'Most first' },
  { key: 'date', label: 'Event date', value: s => (s.date ? new Date(s.date).getTime() : null), defaultDir: 'asc', asc: 'Soonest first', desc: 'Latest first' },
  { key: 'submitted', label: 'Submitted', value: s => (s.submittedDate ? new Date(s.submittedDate).getTime() : null), defaultDir: 'desc', asc: 'Oldest first', desc: 'Newest first' },
  { key: 'budget', label: 'Budget', value: s => budgetValue(s.eventBudget), defaultDir: 'desc', asc: 'Smallest first', desc: 'Largest first' },
  { key: 'title', label: 'Event name', value: s => s.title?.toLowerCase() ?? null, defaultDir: 'asc', asc: 'A to Z', desc: 'Z to A' },
];

// Sort a list by { key, dir }. Missing values always sink to the bottom, whatever the direction.
function sortBy(list, sort, options = SORT_OPTIONS) {
  const value = options.find(o => o.key === sort.key).value;
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    const va = value(a), vb = value(b);
    if (va == null || vb == null) return va == null ? (vb == null ? 0 : 1) : -1;
    const cmp = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
    return cmp * sign || ((b.aiScore ?? 0) - (a.aiScore ?? 0));
  });
}

// Organizers don't see a score until review is done, so unscored ones sort as "missing".
const ORG_SORT_OPTIONS = SORT_OPTIONS.map(o =>
  o.key === 'aiScore' ? { ...o, value: s => (s.lifecycle === 'review' ? null : s.aiScore ?? null) } : o,
);

function SortArrow({ dir, active }) {
  return (
    <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={`shrink-0 transition-transform ${active ? '' : 'opacity-0 group-hover:opacity-40'} ${dir === 'asc' ? 'rotate-180' : ''}`}>
      <path d="M8 3v10M4 9l4 4 4-4" />
    </svg>
  );
}

// Clickable column header: first click sorts in the column's natural direction, the next flips it.
function SortHeader({ sortKey, sort, onChange, className = '', center, options = SORT_OPTIONS, children }) {
  const opt = options.find(o => o.key === sortKey);
  const active = sort.key === sortKey;
  const next = active ? { key: sortKey, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key: sortKey, dir: opt.defaultDir };
  return (
    <th className={`${className} py-3 font-semibold ${center ? 'text-center' : 'text-left'}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onChange(next)}
        title={`Sort by ${opt.label.toLowerCase()}`}
        className={`group inline-flex items-center gap-1 whitespace-nowrap bg-transparent border-none p-0 cursor-pointer text-xs font-semibold ${active ? 'text-[#00875A]' : 'text-gray-500 hover:text-gray-800'}`}
      >
        {children}
        <SortArrow dir={active ? sort.dir : opt.defaultDir} active={active} />
      </button>
    </th>
  );
}

// "Sort by" menu in the toolbar; covers columns that are hidden on small screens (and attendees).
function SortMenu({ sort, onChange, options = SORT_OPTIONS }) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.key === sort.key);
  return (
    <div className="relative ml-auto flex items-center gap-1.5">
      <span className="hidden sm:inline text-xs text-gray-400">Sort by</span>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="h-9 inline-flex items-center gap-2 pl-3 pr-2.5 bg-white border border-gray-200 rounded-grab-md text-sm font-semibold text-gray-800 hover:border-gray-300 cursor-pointer"
      >
        {current.label}
        <span className="text-xs font-normal text-gray-400">· {current[sort.dir]}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      <button
        type="button"
        onClick={() => onChange({ key: sort.key, dir: sort.dir === 'asc' ? 'desc' : 'asc' })}
        title={`Switch to ${current[sort.dir === 'asc' ? 'desc' : 'asc'].toLowerCase()}`}
        aria-label="Reverse sort order"
        className="h-9 w-9 inline-flex items-center justify-center bg-white border border-gray-200 rounded-grab-md text-gray-500 hover:text-[#00875A] hover:border-gray-300 cursor-pointer"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2v12M2 11l3 3 3-3M11 14V2M8 5l3-3 3 3" /></svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <ul role="listbox" className="absolute right-0 top-full mt-1.5 z-30 w-56 bg-white border border-gray-200 rounded-grab-md shadow-lg py-1 list-none m-0 p-1">
            {options.map(o => {
              const active = o.key === sort.key;
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => { onChange({ key: o.key, dir: active ? sort.dir : o.defaultDir }); setOpen(false); }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm border-none cursor-pointer ${active ? 'bg-[#00B14F]/[0.08] text-[#00875A] font-semibold' : 'bg-transparent text-gray-700 hover:bg-gray-50'}`}
                  >
                    {o.label}
                    <span className="text-[11px] font-normal text-gray-400">{o[active ? sort.dir : o.defaultDir]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

// AI score as a ring that fills to score/100 in the grade colour, with the grade on a solid pill.
function ScoreRing({ score, grade, pending }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  // Not scored yet: same ring, all grey, with a dash.
  if (pending) {
    return (
      <div className="flex flex-col items-center gap-1" title="AI score pending: the application is still under review">
        <div className="relative w-12 h-12">
          <svg width="48" height="48" viewBox="0 0 48 48">
            <circle cx="24" cy="24" r={r} fill="#f9fafb" stroke="#e5e7eb" strokeWidth="4" strokeDasharray="3 4" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[17px] font-extrabold text-gray-300">–</span>
        </div>
        <span className="text-[9px] font-bold uppercase tracking-wide text-gray-500 bg-gray-100 px-1.5 py-[1px] rounded-full leading-[14px]">Pending</span>
      </div>
    );
  }
  const pct = Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className="flex flex-col items-center gap-1" title={`AI score ${score}/100 · ${grade.label}`}>
      <div className="relative w-12 h-12">
        <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90">
          <circle cx="24" cy="24" r={r} fill={grade.color + '14'} stroke={grade.color + '26'} strokeWidth="4" />
          <circle cx="24" cy="24" r={r} fill="none" stroke={grade.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[17px] font-extrabold tracking-tight" style={{ color: grade.color }}>{score}</span>
      </div>
      <span className="text-[9px] font-bold uppercase tracking-wide text-white px-1.5 py-[1px] rounded-full leading-[14px]" style={{ backgroundColor: grade.color }}>{grade.label}</span>
    </div>
  );
}

export default function Dashboard({ submissions, onNavigate, isAdmin, onSelectEvent, demoMode }) {
  const [activeStep, setActiveStep] = useState('review');
  const [search, setSearch] = useState('');
  const [previewId, setPreviewId] = useState(null);
  const [view, setViewState] = useState(lastAdminView);
  const setView = v => { lastAdminView = v; setViewState(v); };
  const [adminPage, setAdminPage] = useState(1);
  const [sort, setSort] = useState({ key: 'aiScore', dir: 'desc' });
  const changeSort = next => { setSort(next); setAdminPage(1); setPreviewId(null); };
  const adminPageSize = 5;

  const counts = useMemo(() => {
    const c = { review: 0, waiting: 0, decision: 0, closed: 0 };
    submissions.forEach(s => { if (c[s.lifecycle] !== undefined) c[s.lifecycle]++; });
    return c;
  }, [submissions]);

  const filtered = useMemo(() => {
    let list = submissions.filter(s => s.lifecycle === activeStep);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s => [s.title, s.organizer, s.refId, s.location].some(v => v?.toLowerCase().includes(q)));
    }
    return sortBy(list, sort);
  }, [submissions, activeStep, search, sort]);

  const adminTotalPages = Math.max(1, Math.ceil(filtered.length / adminPageSize));
  const adminSafePage = Math.min(adminPage, adminTotalPages);
  const adminPaged = filtered.slice((adminSafePage - 1) * adminPageSize, adminSafePage * adminPageSize);

  const previewEvent = filtered.find(s => s.id === previewId) || null;
  // Split screen (demoMode) halves the width, so drop secondary columns there too.
  const adminCompact = !!previewEvent || demoMode;

  if (!isAdmin) {
    return <OrganizerDashboard submissions={submissions} onNavigate={onNavigate} onSelectEvent={onSelectEvent} demoMode={demoMode} />;
  }

  const totalApps = submissions.length;
  const pendingReview = counts.review;
  const inDiscussion = counts.waiting;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header row */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Partnerships</p>
          <h1 className="text-2xl font-extrabold text-gray-900">{view === 'overview' ? 'Overview' : 'Review Queue'}</h1>
        </div>
        <div className="inline-flex p-1 bg-gray-100 rounded-grab-md" role="tablist">
          {[{ key: 'overview', label: 'Overview' }, { key: 'queue', label: 'Review queue' }].map(t => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={view === t.key}
              onClick={() => setView(t.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold border-none cursor-pointer transition-colors ${
                view === t.key ? 'bg-white text-gray-900 shadow-sm' : 'bg-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {t.label}
              {t.key === 'queue' && counts.review > 0 && (
                <span className="ml-1.5 text-[10px] font-bold text-white bg-[#00B14F] px-1.5 py-0.5 rounded-full">{counts.review}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {view === 'overview' && (
        <AdminOverview
          submissions={submissions}
          onOpenStage={key => { setActiveStep(key); setPreviewId(null); setAdminPage(1); setSearch(''); setView('queue'); }}
          onOpenEvent={e => onSelectEvent(e)}
        />
      )}

      {view === 'queue' && (<>

      {/* Pipeline stepper — arrow-shaped steps (plain boxes in a 2×2 grid on small screens) */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-1 mb-6 grid grid-cols-2 gap-1 md:flex md:gap-0">
        {LIFECYCLE_STEPS.map((step, i) => {
          const active = activeStep === step.key;
          const count = counts[step.key];
          const shape = i === 0 ? 'pipe-first' : i === LIFECYCLE_STEPS.length - 1 ? 'pipe-last' : 'pipe-mid';
          return (
            <button
              key={step.key}
              onClick={() => { setActiveStep(step.key); setPreviewId(null); setAdminPage(1); }}
              className={`pipe-step ${shape} flex-1 relative flex flex-col items-center py-3 px-2 md:px-6 rounded-grab-md transition-colors cursor-pointer border-none ${
                active
                  ? 'bg-[#00875A] text-white'
                  : 'bg-gray-100 text-gray-500 hover:text-[#00875A] hover:bg-green-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-[13px] sm:text-sm font-bold text-center ${active ? 'text-white' : 'text-gray-700'}`}>{step.label}</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-white/20 text-white' : 'bg-white text-gray-400'
                }`}>{count}</span>
              </div>
              <span className={`text-xs md:text-[10px] mt-0.5 text-center leading-snug ${active ? 'text-green-200' : 'text-gray-400'}`}>{step.desc}</span>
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
            placeholder="Search by event, organizer, reference or location..."
            value={search}
            onChange={e => { setSearch(e.target.value); setAdminPage(1); }}
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-grab-md text-sm focus:outline-none focus:ring-2 focus:ring-[#00B14F]/20 focus:border-[#00B14F]"
          />
        </div>
        <SortMenu sort={sort} onChange={changeSort} />
      </div>

      {/* Main area */}
      <div className="flex gap-5 items-start">
        {/* Applications table */}
        <div className={`${previewEvent ? 'flex-1 min-w-0' : 'w-full'} transition-all bg-white border border-gray-200 rounded-grab-lg overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs">
                  <SortHeader sortKey="aiScore" sort={sort} onChange={changeSort} className="text-center px-3 sm:px-4 w-[84px]" center>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="#00B14F"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" /></svg>
                    AI score
                  </SortHeader>
                  <SortHeader sortKey="title" sort={sort} onChange={changeSort} className="px-4">Event</SortHeader>
                  <th className="text-left font-semibold text-gray-500 px-4 py-3">Status</th>
                  {!adminCompact && <th className="hidden md:table-cell text-left font-semibold text-gray-500 px-4 py-3">Type</th>}
                  {!adminCompact && <SortHeader sortKey="budget" sort={sort} onChange={changeSort} className="hidden lg:table-cell px-4">Budget</SortHeader>}
                  <SortHeader sortKey="date" sort={sort} onChange={changeSort} className="hidden sm:table-cell px-4">Event date</SortHeader>
                  {!adminCompact && <SortHeader sortKey="submitted" sort={sort} onChange={changeSort} className="hidden xl:table-cell px-4">Submitted</SortHeader>}
                  <th className="px-2 sm:px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {adminPaged.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center">
                      <p className="text-sm text-gray-400">{search ? 'No applications match your search' : 'No applications in this stage'}</p>
                    </td>
                  </tr>
                )}
                {adminPaged.map((s, i) => {
                  const grade = getScoreGrade(s.aiScore);
                  const isSelected = previewId === s.id;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setPreviewId(isSelected ? null : s.id)}
                      className={`cursor-pointer transition-colors align-middle ${
                        isSelected ? 'bg-[#00B14F]/5' : 'hover:bg-gray-50/50'
                      } ${i < adminPaged.length - 1 ? 'border-b border-gray-100' : ''} ${s.receivedAgo === 'Just now' ? 'highlight-new' : ''}`}
                    >
                      {/* Score */}
                      <td className="px-3 sm:px-4 py-3">
                        <ScoreRing score={s.aiScore} grade={grade} />
                      </td>

                      {/* Event */}
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-semibold text-gray-900 leading-tight">{s.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{s.organizer} · <span className="font-mono">{s.refId}</span></p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-gray-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#00875A] bg-[#00B14F]/10 px-1.5 py-0.5 rounded-md">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                            {s.attendees?.toLocaleString()}
                          </span>
                          {s.location && (
                            <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
                              <span className="truncate">{s.location}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        {(() => {
                          const st = adminStatus(s);
                          return (
                            <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${st.cls}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                          );
                        })()}
                      </td>

                      {/* Type */}
                      {!adminCompact && (
                        <td className="hidden md:table-cell px-4 py-3">
                          {s.sponsorshipType ? (
                            <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${
                              s.sponsorshipType.includes('Cash') ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                            }`}>{s.sponsorshipType}</span>
                          ) : <span className="text-xs text-gray-300">—</span>}
                        </td>
                      )}

                      {/* Budget */}
                      {!adminCompact && (
                        <td className="hidden lg:table-cell px-4 py-3 text-xs font-medium text-gray-700 whitespace-nowrap">{s.eventBudget || '—'}</td>
                      )}

                      {/* Event date */}
                      <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap">
                        <p className="text-xs font-semibold text-gray-700">{formatDateLong(s.date)}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{daysUntil(s.date)}</p>
                      </td>

                      {/* Submitted */}
                      {!adminCompact && (
                        <td className="hidden xl:table-cell px-4 py-3 whitespace-nowrap">
                          <p className="text-xs text-gray-600">{formatDateLong(s.submittedDate?.slice(0, 10))}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{s.receivedAgo}</p>
                        </td>
                      )}

                      <td className="px-2 sm:px-4 py-3">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#d1d5db" strokeWidth="1.5" strokeLinecap="round">
                          <path d="M6 4l4 4-4 4" />
                        </svg>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length > 0 && (
            <div className="border-t border-gray-100">
              <Pagination
                page={adminSafePage}
                totalPages={adminTotalPages}
                total={filtered.length}
                pageSize={adminPageSize}
                onChange={p => { setAdminPage(p); setPreviewId(null); }}
              />
            </div>
          )}
        </div>

        {/* Detail side panel */}
        {previewEvent && (
          <div className="hidden lg:block w-[340px] shrink-0 sticky top-20">
            <EventSummaryPanel event={previewEvent} status={adminStatus(previewEvent)} ctaLabel="Open full review" viewer="admin" onOpen={onSelectEvent} />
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
            <EventSummaryPanel event={previewEvent} status={adminStatus(previewEvent)} ctaLabel="Open full review" viewer="admin" onOpen={onSelectEvent} />
          </div>
        </div>
      )}
      </>)}
    </div>
  );
}

function SidebarNav({ brandLabel, brandSub, sections, activeNav, onNav, user, compact: forceCompact }) {
  const [collapsed, setCollapsed] = useState(false);
  const isCompact = forceCompact || collapsed;

  return (
    <aside
      className={`bg-white border-r border-gray-200 shrink-0 flex flex-col min-h-screen ${isCompact ? 'w-[60px]' : 'w-[240px]'}`}
      style={{ transition: 'width 300ms cubic-bezier(.4,0,.2,1)' }}
    >
      {/* Brand header */}
      <div className={`flex items-center shrink-0 border-b border-gray-100 ${isCompact ? 'justify-center px-2 h-16' : 'gap-3 px-6 h-16'}`}>
        <div className="w-9 h-9 rounded-xl bg-[#00B14F] flex items-center justify-center shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="white" fillOpacity=".9"/><path d="M8 12l3 3 5-6" stroke="#00B14F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        {!isCompact && (
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-bold text-gray-900 leading-tight truncate">{brandLabel}</p>
            <p className="text-xs text-gray-400 leading-tight">{brandSub}</p>
          </div>
        )}
      </div>

      {/* Nav sections */}
      <nav className="flex-1 overflow-y-auto pt-6 pb-3">
        {sections.map((section, si) => (
          <div key={si} className={si > 0 ? 'mt-6' : ''}>
            {!isCompact && section.label && (
              <p className="px-6 mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-gray-400/80">{section.label}</p>
            )}
            {isCompact && si > 0 && <div className="mx-3 my-3 border-t border-gray-100" />}
            <div className={isCompact ? 'space-y-1.5 flex flex-col items-center' : 'space-y-1'}>
              {section.items.map(item => {
                const active = activeNav === item.key;
                return isCompact ? (
                  <button
                    key={item.key}
                    onClick={() => onNav(item.key, item.action)}
                    title={item.label}
                    className={`relative w-10 h-10 flex items-center justify-center rounded-lg border-none cursor-pointer transition-all duration-150 ${
                      active
                        ? 'bg-[#00B14F]/12 text-[#00B14F]'
                        : 'bg-transparent text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                    }`}
                  >
                    {item.icon}
                    {item.badge > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] rounded-full bg-[#00B14F] text-white text-[9px] font-bold flex items-center justify-center px-1">{item.badge}</span>
                    )}
                  </button>
                ) : (
                  <button
                    key={item.key}
                    onClick={() => onNav(item.key, item.action)}
                    className="group w-full flex items-center border-none cursor-pointer transition-all duration-150 relative"
                  >
                    {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-[#00B14F]" />}
                    <div className={`flex items-center gap-3 w-full mx-3 px-4 h-[42px] rounded-lg transition-colors duration-150 ${
                      active
                        ? 'bg-[#00B14F]/8 text-[#00875A]'
                        : 'bg-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                    }`}>
                      <span className={`shrink-0 ${active ? 'text-[#00B14F]' : 'text-gray-400 group-hover:text-gray-500'}`}>{item.icon}</span>
                      <span className={`text-[14px] flex-1 text-left truncate ${active ? 'font-semibold text-[#00875A]' : 'font-medium'}`}>{item.label}</span>
                      {item.badge > 0 && (
                        <span className={`text-[11px] font-bold min-w-[22px] h-[22px] flex items-center justify-center rounded-md px-1 ${
                          active ? 'bg-[#00B14F]/15 text-[#00875A]' : 'bg-gray-100 text-gray-500'
                        }`}>{item.badge}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Collapse toggle */}
      {!forceCompact && (
        <div className={`px-3 py-2 ${isCompact ? 'flex justify-center' : ''}`}>
          <button
            onClick={() => setCollapsed(c => !c)}
            className={`flex items-center justify-center border-none cursor-pointer transition-colors duration-150 rounded-lg bg-transparent text-gray-400 hover:bg-gray-100 hover:text-gray-600 ${
              isCompact ? 'w-10 h-10' : 'w-full h-9 gap-2'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: isCompact ? 'rotate(180deg)' : 'none', transition: 'transform 300ms ease' }}
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 3v18" />
              <path d="M14 9l-3 3 3 3" />
            </svg>
            {!isCompact && <span className="text-[12px] font-medium">Collapse</span>}
          </button>
        </div>
      )}

      {/* User footer */}
      {!isCompact && user && (
        <div className="border-t border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold text-white" style={{ background: user.color || '#6b7280' }}>{user.initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-gray-800 truncate">{user.name}</p>
              <p className="text-[11px] text-gray-400 leading-tight">{user.sub}</p>
            </div>
          </div>
        </div>
      )}
      {isCompact && user && (
        <div className="border-t border-gray-100 py-4 flex justify-center">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold text-white" style={{ background: user.color || '#6b7280' }}>{user.initials}</div>
        </div>
      )}
    </aside>
  );
}

function AdminSidebar({ activeNav, setActiveNav, counts, compact }) {
  const sections = [
    {
      label: 'Overview',
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg> },
      ],
    },
    {
      label: 'Management',
      items: [
        { key: 'applications', label: 'Applications', badge: counts.totalApps, icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
        { key: 'review', label: 'Review Queue', badge: counts.pendingReview, icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { key: 'messages', label: 'Messages', badge: counts.inDiscussion, icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
      ],
    },
    {
      label: '',
      items: [
        { key: 'settings', label: 'Settings', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"/><circle cx="12" cy="12" r="3"/></svg> },
      ],
    },
  ];

  return (
    <SidebarNav
      brandLabel="Grab Partnership"
      brandSub="Admin Portal"
      sections={sections}
      activeNav={activeNav}
      onNav={(key) => setActiveNav(key)}
      user={{ initials: 'GA', name: 'Grab Admin', sub: 'admin@grab.com', color: '#00875A' }}
      compact={compact}
    />
  );
}

function Pagination({ page, totalPages, total, pageSize, onChange }) {
  const navBtn = 'w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-default bg-transparent border-none cursor-pointer transition-colors';
  return (
    <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-gray-400">
        {total > pageSize
          ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total} applications`
          : `${total} application${total !== 1 ? 's' : ''}`}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page" className={navBtn}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M10 4l-4 4 4 4" /></svg>
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => onChange(p)}
              className={`w-7 h-7 rounded-lg text-xs font-semibold border-none cursor-pointer transition-colors ${
                p === page
                  ? 'bg-[#00B14F] text-white'
                  : 'bg-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-100'
              }`}
            >
              {p}
            </button>
          ))}
          <button onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages} aria-label="Next page" className={navBtn}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}

// Admin-facing status: what (if anything) the Grab team needs to do next.
function adminStatus(s) {
  if (s.lifecycle === 'review') {
    return s.organizerResponse
      ? { label: 'Action required', cls: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500' }
      : { label: 'Under review', cls: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' };
  }
  if (s.lifecycle === 'waiting') return { label: 'Awaiting organizer', cls: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' };
  if (s.lifecycle === 'decision') return { label: 'Offer sent', cls: 'bg-purple-50 text-purple-700', dot: 'bg-purple-500' };
  if (s.closedAs === 'success') return { label: 'Accepted', cls: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' };
  return { label: 'Declined', cls: 'bg-red-50 text-red-600', dot: 'bg-red-500' };
}

function daysUntil(d) {
  if (!d) return '';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return '';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((date - today) / 86400000);
  if (days === 0) return 'Today';
  if (days > 0) return `in ${days} day${days !== 1 ? 's' : ''}`;
  return `${-days} day${days !== -1 ? 's' : ''} ago`;
}

function formatDateLong(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Organizer's view of the same four stages as the admin queue. `action`: waiting on the organizer.
const ORG_STAGES = [
  { key: 'review', label: 'Under Review', desc: 'Grab is reviewing' },
  { key: 'waiting', label: 'In Discussion', desc: 'Grab needs more info', action: true },
  { key: 'decision', label: 'Offer Received', desc: 'Respond to Grab\'s offer', action: true },
  { key: 'closed', label: 'Completed', desc: 'Accepted or declined' },
];

function OrganizerDashboard({ submissions, onNavigate, onSelectEvent, demoMode }) {
  const [selectedId, setSelectedId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [orgNav, setOrgNav] = useState('applications');
  const [orgSearch, setOrgSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('review');
  const [view, setViewState] = useState(lastOrgView);
  const setView = v => { lastOrgView = v; setViewState(v); setCurrentPage(1); setSelectedId(null); };
  const openStage = key => { setStatusFilter(key); setCurrentPage(1); setSelectedId(null); setView('list'); };
  const [orgSort, setOrgSort] = useState({ key: 'submitted', dir: 'desc' });
  const changeOrgSort = next => { setOrgSort(next); setCurrentPage(1); setSelectedId(null); };
  const pageSize = 5;

  const orgFiltered = useMemo(() => {
    let list = view === 'overview' ? submissions : submissions.filter(s => s.lifecycle === statusFilter);
    if (orgSearch) {
      const q = orgSearch.toLowerCase();
      list = list.filter(s =>
        s.title?.toLowerCase().includes(q) ||
        s.refId?.toLowerCase().includes(q) ||
        s.location?.toLowerCase().includes(q)
      );
    }
    return sortBy(list, orgSort, ORG_SORT_OPTIONS);
  }, [submissions, statusFilter, orgSearch, orgSort, view]);

  const statusCounts = useMemo(() => {
    const c = { all: submissions.length };
    submissions.forEach(s => { c[s.lifecycle] = (c[s.lifecycle] || 0) + 1; });
    return c;
  }, [submissions]);

  const totalPages = Math.max(1, Math.ceil(orgFiltered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = orgFiltered.slice((safePage - 1) * pageSize, safePage * pageSize);


  const actionNeeded = submissions.filter(s => s.lifecycle === 'waiting').length;
  const offerReceived = submissions.filter(s => s.lifecycle === 'decision').length;
  const accepted = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs === 'success').length;
  const declined = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs !== 'success').length;

  const selectedEvent = submissions.find(s => s.id === selectedId) || null;
  const orgCompact = !!selectedEvent || demoMode;

  function statusLabel(s) {
    if (s.lifecycle === 'review') return 'Under review';
    if (s.lifecycle === 'waiting') return 'In discussion';
    if (s.lifecycle === 'decision') return 'Offer received';
    if (s.closedAs === 'success') return 'Accepted';
    return 'Declined';
  }

  function statusStyle(s) {
    if (s.lifecycle === 'review') return 'bg-blue-50 text-blue-700';
    if (s.lifecycle === 'waiting') return 'bg-amber-50 text-amber-600';
    if (s.lifecycle === 'decision') return 'bg-purple-50 text-purple-700';
    if (s.closedAs === 'success') return 'bg-emerald-50 text-emerald-700';
    if (s.closedAs === 'declined') return 'bg-red-50 text-red-600';
    return 'bg-gray-100 text-gray-600';
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Partnerships</p>
          <h1 className="text-2xl font-extrabold text-gray-900">{view === 'overview' ? 'My Applications' : 'Review Queue'}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex p-1 bg-gray-100 rounded-grab-md" role="tablist">
          {[{ key: 'overview', label: 'Overview' }, { key: 'list', label: 'Review queue' }].map(t => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={view === t.key}
              onClick={() => setView(t.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold border-none cursor-pointer transition-colors ${
                view === t.key ? 'bg-white text-gray-900 shadow-sm' : 'bg-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {t.label}
              {t.key === 'list' && actionNeeded + offerReceived > 0 && (
                <span className="ml-1.5 text-[10px] font-bold text-white bg-amber-500 px-1.5 py-0.5 rounded-full" title="Waiting for your response">{actionNeeded + offerReceived}</span>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={() => onNavigate('new-event')}
          className="bg-[#00B14F] text-white px-4 py-2.5 rounded-grab-md text-sm font-semibold hover:bg-[#009E47] transition-colors cursor-pointer border-none flex items-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
          New Proposal
        </button>
        </div>
      </div>

      {view === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <StatTile
            label="Active"
            value={statusCounts.review || 0}
            foot={<><b className="text-gray-700 font-semibold">{submissions.length}</b> total applications</>}
            icon={<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>}
            onClick={() => openStage('review')}
          />
          <StatTile
            label="Needs attention"
            value={actionNeeded + offerReceived}
            badge={actionNeeded + offerReceived > 0 ? { text: 'Action needed', cls: 'bg-amber-50 text-amber-700' } : null}
            foot="Requires your response"
            icon={<><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></>}
            onClick={() => openStage(offerReceived > 0 && actionNeeded === 0 ? 'decision' : 'waiting')}
          />
          <StatTile
            label="Completed"
            value={accepted + declined}
            foot={<><b className="text-gray-700 font-semibold">{accepted}</b> accepted · <b className="text-gray-700 font-semibold">{declined}</b> declined</>}
            icon={<><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></>}
            onClick={() => openStage('closed')}
          />
        </div>
      )}

      {view === 'list' && (
      /* Pipeline — same arrow steps as the admin queue, worded for the organizer.
          Click a step to filter the table. */
      <div className="bg-white border border-gray-200 rounded-grab-lg p-1 mb-6 grid grid-cols-2 gap-1 md:flex md:gap-0">
        {ORG_STAGES.map((step, i) => {
          const active = statusFilter === step.key;
          const count = statusCounts[step.key] || 0;
          const needsAction = step.action && count > 0;
          const shape = i === 0 ? 'pipe-first' : i === ORG_STAGES.length - 1 ? 'pipe-last' : 'pipe-mid';
          return (
            <button
              key={step.key}
              type="button"
              aria-pressed={active}
              onClick={() => { setStatusFilter(step.key); setCurrentPage(1); setSelectedId(null); }}
              title={needsAction ? `${count} waiting for your response` : undefined}
              className={`pipe-step ${shape} flex-1 relative flex flex-col items-center py-3 px-2 md:px-6 rounded-grab-md transition-colors cursor-pointer border-none ${
                active ? 'bg-[#00875A] text-white' : 'bg-gray-100 text-gray-500 hover:text-[#00875A] hover:bg-green-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-[13px] sm:text-sm font-bold text-center ${active ? 'text-white' : 'text-gray-700'}`}>{step.label}</span>
                <span className={`relative text-xs font-bold px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-white/20 text-white' : needsAction ? 'bg-amber-100 text-amber-700' : 'bg-white text-gray-400'
                }`}>
                  {count}
                  {needsAction && !active && (
                    <span className="absolute -top-1 -right-1 flex w-2 h-2">
                      <span className="absolute inset-0 rounded-full bg-amber-500 opacity-60 animate-ping" />
                      <span className="relative w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white" />
                    </span>
                  )}
                </span>
              </div>
              <span className={`text-xs md:text-[10px] mt-0.5 text-center leading-snug ${active ? 'text-green-200' : 'text-gray-400'}`}>{step.desc}</span>
            </button>
          );
        })}
      </div>

      )}

      {/* Toolbar: search + status filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-0 sm:max-w-sm">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className="absolute left-3 top-1/2 -translate-y-1/2">
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search by event, reference or location..."
            value={orgSearch}
            onChange={e => { setOrgSearch(e.target.value); setCurrentPage(1); setSelectedId(null); }}
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-grab-md text-sm focus:outline-none focus:ring-2 focus:ring-[#00B14F]/20 focus:border-[#00B14F]"
          />
        </div>
        <SortMenu sort={orgSort} onChange={changeOrgSort} options={ORG_SORT_OPTIONS} />
      </div>

      {/* Main: event list + sidebar */}
      <div className="flex gap-5 items-start">
        {/* Table */}
        <div className={`${selectedEvent ? 'flex-1 min-w-0' : 'w-full'}`} style={{ transition: 'flex 400ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
          <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs">
                  <SortHeader sortKey="aiScore" sort={orgSort} onChange={changeOrgSort} options={ORG_SORT_OPTIONS} className="text-center px-3 sm:px-4 w-[84px]" center>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="#00B14F"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" /></svg>
                    AI score
                  </SortHeader>
                  <SortHeader sortKey="title" sort={orgSort} onChange={changeOrgSort} options={ORG_SORT_OPTIONS} className="px-4">Event</SortHeader>
                  <th className="hidden sm:table-cell text-left font-semibold text-gray-500 px-4 py-3">Status</th>
                  {!orgCompact && <th className="hidden md:table-cell text-left font-semibold text-gray-500 px-4 py-3">Type</th>}
                  {!orgCompact && <SortHeader sortKey="submitted" sort={orgSort} onChange={changeOrgSort} options={ORG_SORT_OPTIONS} className="hidden md:table-cell px-4">Submitted</SortHeader>}
                  <th className="px-2 sm:px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-sm text-gray-400">{submissions.length === 0 ? 'No applications yet' : 'No applications match your search or filter'}</p>
                    </td>
                  </tr>
                )}
                {paged.map((s, i) => {
                  const isSelected = selectedId === s.id;
                  return (
                    <tr key={s.id} onClick={() => setSelectedId(isSelected ? null : s.id)} className={`cursor-pointer transition-colors align-middle ${isSelected ? 'bg-[#00B14F]/5' : 'hover:bg-gray-50/50'} ${i < paged.length - 1 ? 'border-b border-gray-100' : ''} ${s.receivedAgo === 'Just now' ? 'highlight-new' : ''}`}>
                      {/* AI score (first column, as in the admin queue) */}
                      <td className="pl-3 pr-1 sm:px-4 py-3">
                        {s.lifecycle !== 'review' && s.aiScore != null ? (
                          <ScoreRing score={s.aiScore} grade={getScoreGrade(s.aiScore)} />
                        ) : (
                          <ScoreRing pending />
                        )}
                      </td>
                      <td className="px-3 sm:px-4 py-3 min-w-[150px] sm:min-w-[200px]">
                        <p className="font-semibold text-gray-900 leading-tight">{s.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{s.organizer}{s.refId && <> · <span className="font-mono">{s.refId}</span></>}</p>
                        <span className={`sm:hidden mt-1.5 inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-lg ${statusStyle(s)}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {statusLabel(s)}
                        </span>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-gray-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#00875A] bg-[#00B14F]/10 px-1.5 py-0.5 rounded-md">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
                            {s.attendees?.toLocaleString()}
                          </span>
                          {s.location && (
                            <span className="inline-flex items-center gap-1 min-w-0 max-w-[180px]">
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
                              <span className="truncate">{s.location}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${statusStyle(s)}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {statusLabel(s)}
                        </span>
                      </td>
                      {!orgCompact && (
                      <td className="hidden md:table-cell px-4 py-3">
                          {s.sponsorshipType ? (
                            <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${
                              s.sponsorshipType.includes('Cash') ? 'bg-purple-50 text-purple-700' :
                              s.sponsorshipType === 'Title Sponsorship' ? 'bg-indigo-50 text-indigo-700' :
                              s.sponsorshipType === 'Strategic Partnership' ? 'bg-teal-50 text-teal-700' :
                              'bg-blue-50 text-blue-700'
                            }`}>{s.sponsorshipType}</span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                      )}
                      {!orgCompact && (
                        <td className="hidden md:table-cell px-4 py-3 whitespace-nowrap">
                          <p className="text-xs text-gray-600">{formatDateLong(s.submittedDate?.slice(0, 10))}</p>
                          {s.receivedAgo && <p className="text-[10px] text-gray-400 mt-0.5">{s.receivedAgo}</p>}
                        </td>
                      )}
                      <td className="px-2 sm:px-4 py-3">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#d1d5db" strokeWidth="1.5" strokeLinecap="round">
                          <path d="M6 4l4 4-4 4" />
                        </svg>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            {/* Pagination */}
            <div className="border-t border-gray-100">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                total={orgFiltered.length}
                pageSize={pageSize}
                onChange={p => { setCurrentPage(p); setSelectedId(null); }}
              />
            </div>
          </div>
        </div>

        {/* Detail sidebar */}
        {selectedEvent && (
          <div key={selectedEvent.id} className="hidden lg:block w-[360px] shrink-0 sticky top-20 animate-slide-in-right">
            <EventSummaryPanel event={selectedEvent} status={{ label: statusLabel(selectedEvent), cls: statusStyle(selectedEvent) }} ctaLabel="View full status" onOpen={onSelectEvent} />
          </div>
        )}
      </div>

      {/* Mobile bottom sheet for detail */}
      {selectedEvent && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center sm:p-4 animate-overlay"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-grab-lg animate-sheet-up"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedId(null)}
              aria-label="Close"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center border-none cursor-pointer hover:bg-white/30"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
            <EventSummaryPanel event={selectedEvent} status={{ label: statusLabel(selectedEvent), cls: statusStyle(selectedEvent) }} ctaLabel="View full status" onOpen={onSelectEvent} />
          </div>
        </div>
      )}
    </div>
  );
}

function OrganizerSidebar({ activeNav, setActiveNav, counts, compact, onNavigate }) {
  const sections = [
    {
      label: 'Overview',
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg> },
      ],
    },
    {
      label: 'Applications',
      items: [
        { key: 'applications', label: 'My Applications', badge: counts.total, icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
        { key: 'new', label: 'New Application', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>, action: () => onNavigate('new-event') },
      ],
    },
    {
      label: '',
      items: [
        { key: 'messages', label: 'Messages', badge: counts.actionNeeded, icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
        { key: 'agreements', label: 'Agreements', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> },
      ],
    },
  ];

  return (
    <SidebarNav
      brandLabel="Grab Partnership"
      brandSub="Event Organizer Portal"
      sections={sections}
      activeNav={activeNav}
      onNav={(key, action) => { setActiveNav(key); if (action) action(); }}
      user={{ initials: 'FY', name: 'FutureYouth Network', sub: 'Organizer', color: '#3b82f6' }}
      compact={compact}
    />
  );
}

// Summary of one application, shared by the organizer and admin side panels (and mobile bottom sheets).
// `status` is { label, cls }; the AI score lives in the table and the full review, not here.
function EventSummaryPanel({ event, status, ctaLabel, onOpen, viewer = 'organizer' }) {
  const who = viewer === 'admin' ? 'they' : 'you';
  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#00875A] to-[#00A86B] px-5 pt-5 pb-4 text-white">
        <div className="pr-10 lg:pr-0">
          <h3 className="font-bold text-lg leading-tight break-words">{event.title}</h3>
          <p className="text-green-100/90 text-xs mt-1">{event.organizer} · <span className="font-mono">{event.refId}</span></p>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg ${status.cls}`}>{status.label}</span>
          <span className="text-[11px] text-green-100/80">Received {event.receivedAgo}</span>
        </div>
      </div>

      {/* Key facts */}
      <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100">
        <KeyFact label="Date" value={formatDateLong(event.date)} />
        <KeyFact label="Attendees" value={event.attendees?.toLocaleString()} />
        <KeyFact label="Budget" value={compactBudget(event.eventBudget)} title={event.eventBudget} />
      </div>

      {/* Details */}
      <div className="px-5 py-4 space-y-3 border-b border-gray-100">
        <PanelRow icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>} label="Location" value={event.location} />
        <PanelRow icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>} label="Audience" value={event.targetAudience} />
        <PanelRow icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><circle cx="7" cy="7" r="1.5" /></svg>} label="Sponsorship" value={event.sponsorshipType} />
      </div>

      {/* Event description, what the organizer offers and expects — each collapses to 3 lines */}
      {(event.description || event.whatYouOffer || event.whatGrabGets) && (
        <div className="px-5 py-1 border-b border-gray-100 divide-y divide-dashed divide-gray-200 [&>*]:py-3">
          {event.description && <CollapsibleText key={`d-${event.id}`} label="Event description" text={event.description} />}
          {event.whatYouOffer && <CollapsibleText key={`o-${event.id}`} label={`What ${who} offer`} text={event.whatYouOffer} />}
          {event.whatGrabGets && <CollapsibleText key={`e-${event.id}`} label={`What ${who} expect`} text={event.whatGrabGets} />}
        </div>
      )}

      {/* CTA */}
      <div className="p-5">
        <button
          onClick={() => onOpen(event)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-grab-md text-sm font-bold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none"
        >
          {ctaLabel}
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// One-line fact; values never wrap (long ones are cut with "…" and shown in full on hover).
function KeyFact({ label, value, title }) {
  return (
    <div className="px-2 py-3 text-center min-w-0" title={title || value}>
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-[13px] font-bold text-gray-900 mt-0.5 leading-tight whitespace-nowrap truncate">{value || '—'}</p>
    </div>
  );
}

// "$5,000 - $15,000" → "$5K–$15K", "Under $1,000" → "Under $1K".
function compactBudget(budget) {
  if (!budget) return '';
  return budget
    .replace(/\$([\d,]+)/g, (_, n) => {
      const v = Number(n.replace(/,/g, ''));
      return v >= 1000 ? `$${+(v / 1000).toFixed(1)}K` : `$${v}`;
    })
    .replace(/\s*-\s*/, '–');
}

function PanelRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-7 h-7 rounded-lg bg-gray-50 text-gray-400 flex items-center justify-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
        <p className={`text-sm font-medium break-words ${value ? 'text-gray-800' : 'text-gray-300'}`}>{value || '—'}</p>
      </div>
    </div>
  );
}
