import { SCORING_CRITERIA, SCORING_NOTE } from '../data/scoring';
import { useState, useMemo } from 'react';

const LIFECYCLE_STEPS = [
  { key: 'review', label: 'To Review', desc: 'New applications' },
  { key: 'waiting', label: 'In Discussion', desc: 'More info needed' },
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

export default function Dashboard({ submissions, onNavigate, isAdmin, onSelectEvent, demoMode }) {
  const [activeStep, setActiveStep] = useState('review');
  const [search, setSearch] = useState('');
  const [previewId, setPreviewId] = useState(null);
  const [adminNav, setAdminNav] = useState('dashboard');
  const [adminPage, setAdminPage] = useState(1);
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
    return [...list].sort((a, b) => b.aiScore - a.aiScore);
  }, [submissions, activeStep, search]);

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
      <div className="mb-6">
        <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Partnerships</p>
        <h1 className="text-2xl font-extrabold text-gray-900">Review Queue</h1>
      </div>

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
        <span className="hidden sm:inline text-xs text-gray-400 ml-auto">
          Sorted by AI score (highest first)
        </span>
      </div>

      {/* Main area */}
      <div className="flex gap-5 items-start">
        {/* Applications table */}
        <div className={`${previewEvent ? 'flex-1 min-w-0' : 'w-full'} transition-all bg-white border border-gray-200 rounded-grab-lg overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60 text-xs">
                  <th className="text-left font-semibold text-gray-500 px-4 sm:px-5 py-3 w-[72px]">Score</th>
                  <th className="text-left font-semibold text-gray-500 px-4 py-3">Event</th>
                  <th className="text-left font-semibold text-gray-500 px-4 py-3">Status</th>
                  {!adminCompact && <th className="hidden md:table-cell text-left font-semibold text-gray-500 px-4 py-3">Type</th>}
                  {!adminCompact && <th className="hidden lg:table-cell text-left font-semibold text-gray-500 px-4 py-3">Budget</th>}
                  <th className="hidden sm:table-cell text-left font-semibold text-gray-500 px-4 py-3">Event date</th>
                  {!adminCompact && <th className="hidden xl:table-cell text-left font-semibold text-gray-500 px-4 py-3">Submitted</th>}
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
                      <td className="px-4 sm:px-5 py-3">
                        <div className="w-12 h-12 rounded-grab-md flex flex-col items-center justify-center border" style={{ borderColor: grade.color + '30', backgroundColor: grade.color + '08' }}>
                          <span className="text-base font-extrabold leading-none" style={{ color: grade.color }}>{s.aiScore}</span>
                          <span className="text-[8px] font-semibold uppercase tracking-wide mt-0.5" style={{ color: grade.color }}>{grade.label}</span>
                        </div>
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

function DetailPanel({ event, onOpen }) {
  const criteria = event.criteria || {};
  // Colours and icons per criterion; labels and weights come from the shared scoring config.
  const STYLE = {
    audienceFit: { color: '#3B82F6',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg> },
    mobilityDemand: { color: '#00B14F',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 17h14M6 17l1.5-5h9L18 17M8 12l1-3h6l1 3" /><circle cx="8" cy="18" r="1.5" /><circle cx="16" cy="18" r="1.5" /></svg> },
    measurableValue: { color: '#F59E0B',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></svg> },
    brandVisibility: { color: '#8B5CF6',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> },
  };
  const CRITERIA_LIST = SCORING_CRITERIA.map(c => ({ ...c, ...STYLE[c.key] }));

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
        <p className="text-xs font-semibold text-gray-900 uppercase tracking-wide mb-0.5">Score Breakdown</p>
        <p className="text-[10px] text-gray-400 mb-3">{SCORING_NOTE}</p>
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

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-400">{label}</span>
      <span className="text-xs font-semibold text-gray-700">{value}</span>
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

const ORG_STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'review', label: 'Under review' },
  { key: 'waiting', label: 'In discussion' },
  { key: 'decision', label: 'Offer received' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'declined', label: 'Declined' },
];

function orgStatusKey(s) {
  if (s.lifecycle === 'closed') return s.closedAs === 'success' ? 'accepted' : 'declined';
  return s.lifecycle;
}

function OrganizerDashboard({ submissions, onNavigate, onSelectEvent, demoMode }) {
  const [selectedId, setSelectedId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [orgNav, setOrgNav] = useState('applications');
  const [orgSearch, setOrgSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const pageSize = 5;

  const orgFiltered = useMemo(() => {
    let list = statusFilter === 'all' ? submissions : submissions.filter(s => orgStatusKey(s) === statusFilter);
    if (orgSearch) {
      const q = orgSearch.toLowerCase();
      list = list.filter(s =>
        s.title?.toLowerCase().includes(q) ||
        s.refId?.toLowerCase().includes(q) ||
        s.location?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [submissions, statusFilter, orgSearch]);

  const statusCounts = useMemo(() => {
    const c = { all: submissions.length };
    submissions.forEach(s => { const k = orgStatusKey(s); c[k] = (c[k] || 0) + 1; });
    return c;
  }, [submissions]);

  const totalPages = Math.max(1, Math.ceil(orgFiltered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paged = orgFiltered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const underReview = submissions.filter(s => s.lifecycle === 'review').length;
  const actionNeeded = submissions.filter(s => s.lifecycle === 'waiting').length;
  const offerReceived = submissions.filter(s => s.lifecycle === 'decision').length;
  const accepted = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs === 'success').length;
  const declined = submissions.filter(s => s.lifecycle === 'closed' && s.closedAs === 'declined').length;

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
          <p className="text-xs font-semibold text-[#00B14F] uppercase tracking-widest mb-1">Grab Partnership</p>
          <h1 className="text-2xl font-extrabold text-gray-900">My Applications</h1>
        </div>
        <button
          onClick={() => onNavigate('new-event')}
          className="bg-[#00B14F] text-white px-4 py-2.5 rounded-grab-md text-sm font-semibold hover:bg-[#009E47] transition-colors cursor-pointer border-none flex items-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
          New Proposal
        </button>
      </div>

      {/* Quick stat boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <StatBox
          label="Active"
          value={underReview}
          sub={`${submissions.length} total applications`}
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

      {/* Toolbar: search + status filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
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
        <div className="flex flex-wrap gap-1.5">
          {ORG_STATUS_FILTERS.map(f => {
            const active = statusFilter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => { setStatusFilter(f.key); setCurrentPage(1); setSelectedId(null); }}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors border ${
                  active
                    ? 'bg-[#00B14F] border-[#00B14F] text-white'
                    : 'bg-white border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {f.label}
                <span className={`text-[10px] font-bold ${active ? 'text-white/80' : 'text-gray-400'}`}>{statusCounts[f.key] || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main: event list + sidebar */}
      <div className="flex gap-5 items-start">
        {/* Table */}
        <div className={`${selectedEvent ? 'flex-1 min-w-0' : 'w-full'}`} style={{ transition: 'flex 400ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
          <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/60">
                  <th className="text-left font-semibold text-gray-500 px-4 sm:px-5 py-3">Event</th>
                  <th className="text-left font-semibold text-gray-500 px-4 py-3">Status</th>
                  <th className="text-left font-semibold text-gray-500 px-4 py-3">Type</th>
                  {!orgCompact && <th className="hidden sm:table-cell text-left font-semibold text-gray-500 px-4 py-3">AI Score</th>}
                  {!orgCompact && <th className="hidden md:table-cell text-left font-semibold text-gray-500 px-4 py-3">Submitted At</th>}
                  <th className="px-2 sm:px-4 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-gray-400">
                      {submissions.length === 0 ? 'No applications yet' : 'No applications match your search or filter'}
                    </td>
                  </tr>
                )}
                {paged.map((s, i) => {
                  const isSelected = selectedId === s.id;
                  return (
                    <tr key={s.id} onClick={() => setSelectedId(isSelected ? null : s.id)} className={`cursor-pointer transition-colors ${isSelected ? 'bg-[#00B14F]/5' : 'hover:bg-gray-50/50'} ${i < paged.length - 1 ? 'border-b border-gray-100' : ''}`}>
                      <td className="px-4 sm:px-5 py-3 min-w-[200px]">
                        <p className="font-semibold text-gray-900 leading-tight">{s.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{s.organizer}{s.refId && <> · <span className="font-mono">{s.refId}</span></>}</p>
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
                      <td className="px-4 py-3">
                        <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-1 rounded-lg ${statusStyle(s)}`}>
                          {statusLabel(s)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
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
                      {!orgCompact && (
                        <td className="hidden sm:table-cell px-4 py-3">
                          {s.lifecycle !== 'review' && s.aiScore != null ? (
                            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-lg ${
                              s.aiScore >= 85 ? 'bg-emerald-50 text-emerald-700' :
                              s.aiScore >= 70 ? 'bg-blue-50 text-blue-700' :
                              s.aiScore >= 50 ? 'bg-amber-50 text-amber-700' :
                              'bg-red-50 text-red-600'
                            }`}>
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
                              {s.aiScore}
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-300 italic">Pending</span>
                          )}
                        </td>
                      )}
                      {!orgCompact && <td className="hidden md:table-cell px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatSubmittedAt(s.submittedDate)}</td>}
                      <td className="px-2 sm:px-4 py-3">
                        <button
                          onClick={e => { e.stopPropagation(); setSelectedId(isSelected ? null : s.id); }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-[#00B14F] hover:bg-green-50 transition-colors bg-transparent border-none cursor-pointer"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M6 4l4 4-4 4" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
            <OrganizerDetailPanel event={selectedEvent} statusLabel={statusLabel} statusStyle={statusStyle} onOpen={onSelectEvent} />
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
            <OrganizerDetailPanel event={selectedEvent} statusLabel={statusLabel} statusStyle={statusStyle} onOpen={onSelectEvent} />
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

// Summary of one application in the organizer's side panel (and the mobile bottom sheet).
function OrganizerDetailPanel({ event, statusLabel, statusStyle, onOpen }) {
  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#00875A] to-[#00A86B] px-5 pt-5 pb-4 text-white">
        <div className="pr-10 lg:pr-0">
          <h3 className="font-bold text-lg leading-tight break-words">{event.title}</h3>
          <p className="text-green-100/90 text-xs mt-1">{event.organizer} · <span className="font-mono">{event.refId}</span></p>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg ${statusStyle(event)}`}>{statusLabel(event)}</span>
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

      {/* What you offered / what you expect (full text on the status page) */}
      {(event.whatYouOffer || event.whatGrabGets) && (
        <div className="px-5 py-4 space-y-3 border-b border-gray-100">
          {event.whatYouOffer && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">What you offer</p>
              <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{event.whatYouOffer}</p>
            </div>
          )}
          {event.whatGrabGets && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">What you expect</p>
              <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{event.whatGrabGets}</p>
            </div>
          )}
        </div>
      )}

      {/* CTA */}
      <div className="p-5">
        <button
          onClick={() => onOpen(event)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-grab-md text-sm font-bold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none"
        >
          View full status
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
