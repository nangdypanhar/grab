import { useMemo, useState } from 'react';
import StatTile from '../shared/StatTile';

// Stages progress left to right, so they use one Grab-green ramp, light → dark (validated as an
// ordinal ramp: one hue, monotone lightness, light end ≥ 2:1 on white). Every segment is labelled.
const STAGES = [
  { key: 'review', label: 'To Review', desc: 'New applications', color: '#5cc993' },
  { key: 'waiting', label: 'In Discussion', desc: 'More info needed', color: '#22b56b' },
  { key: 'decision', label: 'Offer Sent', desc: 'Awaiting organizer', color: '#00964a' },
  { key: 'closed', label: 'Completed', desc: 'Decision made', color: '#00663f' },
];

// Same bands as the score rings in the queue. Drawn as separate labelled bars in Grab green.
const GRADES = [
  { label: 'Excellent', range: '80–100', min: 80 },
  { label: 'Good', range: '60–79', min: 60 },
  { label: 'Fair', range: '40–59', min: 40 },
  { label: 'Low', range: '0–39', min: 0 },
];

const DAY = 86400000;
const GRAB_GREEN = '#00B14F';

// Everything the overview shows, computed from the applications in one pass.
function computeStats(submissions) {
  const now = Date.now();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const open = submissions.filter(s => s.lifecycle !== 'closed');
  const toReview = submissions.filter(s => s.lifecycle === 'review');
  const closed = submissions.filter(s => s.lifecycle === 'closed');
  const accepted = closed.filter(s => s.closedAs === 'success').length;
  // Days since received. Use the same "received" label the queue shows ("3d ago", "Just now")
  // so both views agree; fall back to the submitted timestamp.
  const age = s => {
    const m = /^(\d+)\s*d/.exec(s.receivedAgo || '');
    if (m) return Number(m[1]);
    if (/just now|\d+\s*[hm]/i.test(s.receivedAgo || '')) return 0;
    return s.submittedDate ? (now - new Date(s.submittedDate).getTime()) / DAY : 0;
  };
  const scored = open.filter(s => s.aiScore != null);
  const daysToEvent = s => (s.date ? Math.round((new Date(s.date + 'T00:00:00') - today) / DAY) : null);

  return {
    today,
    total: submissions.length,
    newThisWeek: submissions.filter(s => age(s) <= 7).length,
    toReview: toReview.length,
    waitingOver3: toReview.filter(s => age(s) > 3).length,
    replied: toReview.filter(s => s.organizerResponse).length,
    avgScore: scored.length ? Math.round(scored.reduce((t, s) => t + s.aiScore, 0) / scored.length) : null,
    scoredCount: scored.length,
    openCount: open.length,
    closedCount: closed.length,
    accepted,
    declined: closed.length - accepted,
    acceptRate: closed.length ? Math.round((accepted / closed.length) * 100) : null,
    attendees: open.reduce((t, s) => t + (s.attendees || 0), 0),
    stages: STAGES.map(st => ({ ...st, count: submissions.filter(s => s.lifecycle === st.key).length })),
    grades: GRADES.map((g, i) => ({
      ...g,
      count: scored.filter(s => s.aiScore >= g.min && (i === 0 || s.aiScore < GRADES[i - 1].min)).length,
    })),
    // Organizer replies first (they're blocking), then longest-waiting.
    waitingLongest: [...toReview]
      .sort((a, b) => (!!b.organizerResponse - !!a.organizerResponse) || (age(b) - age(a)))
      .slice(0, 5)
      .map(s => ({ ...s, waitedDays: Math.floor(age(s)) })),
    upcoming: open
      .map(s => ({ ...s, inDays: daysToEvent(s) }))
      .filter(s => s.inDays != null && s.inDays >= 0)
      .sort((a, b) => a.inDays - b.inDays)
      .slice(0, 5),
  };
}

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

export default function AdminOverview({ submissions, onOpenStage, onOpenEvent }) {
  const st = useMemo(() => computeStats(submissions), [submissions]);
  const dateLabel = st.today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-500 -mt-3">Snapshot of all partnership applications · {dateLabel}</p>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          icon={ICONS.inbox}
          label="Total applications"
          value={st.total}
          foot={<><b className="text-gray-700 font-semibold">{st.newThisWeek}</b> received in the last 7 days</>}
        />
        <StatTile
          icon={ICONS.clock}
          label="Waiting for review"
          value={st.toReview}
          badge={st.waitingOver3 > 0 ? { text: `${st.waitingOver3} over 3 days`, cls: 'bg-amber-50 text-amber-700' } : null}
          foot={st.replied ? <><b className="text-gray-700 font-semibold">{st.replied}</b> with an organizer reply</> : 'Open the queue to start reviewing'}
          onClick={() => onOpenStage('review')}
        />
        <StatTile
          icon={ICONS.spark}
          label="Average AI score"
          value={st.avgScore ?? '—'}
          suffix={st.avgScore != null ? '/100' : ''}
          foot={<>Across <b className="text-gray-700 font-semibold">{st.scoredCount}</b> open applications</>}
        />
        <StatTile
          icon={ICONS.check}
          label="Acceptance rate"
          value={st.acceptRate != null ? st.acceptRate : '—'}
          suffix={st.acceptRate != null ? '%' : ''}
          foot={st.closedCount ? <><b className="text-gray-700 font-semibold">{st.accepted}</b> accepted · <b className="text-gray-700 font-semibold">{st.declined}</b> declined</> : 'No decisions yet'}
        />
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Pipeline */}
        <Panel
          className="lg:col-span-3"
          title="Application pipeline"
          sub={`${st.total} applications · ${st.attendees.toLocaleString()} expected attendees across open events`}
        >
          <SegmentedBar stages={st.stages} total={st.total} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
            {st.stages.map(s => (
              <button
                key={s.key}
                type="button"
                onClick={() => onOpenStage(s.key)}
                className="group text-left rounded-grab-md border border-gray-200 bg-white px-3 py-3 cursor-pointer hover:border-[#00B14F]/50 hover:bg-[#00B14F]/[0.03] transition-colors"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                  {s.label}
                </span>
                <span className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-gray-900 tabular-nums">{s.count}</span>
                  <span className="text-xs text-gray-400 tabular-nums">{pct(s.count, st.total)}%</span>
                </span>
                <span className="mt-0.5 flex items-center justify-between text-[11px] text-gray-400">
                  {s.desc}
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="opacity-0 group-hover:opacity-100 text-[#00875A] transition-opacity"><path d="M6 4l4 4-4 4" /></svg>
                </span>
              </button>
            ))}
          </div>
        </Panel>

        {/* AI score */}
        <Panel className="lg:col-span-2" title="AI score quality" sub="Open applications by grade">
          <div className="flex items-center gap-5">
            <Gauge value={st.avgScore} color={GRAB_GREEN} />
            <div className="flex-1 min-w-0 space-y-2.5">
              {st.grades.map(g => (
                <div key={g.label} className="group relative" title={`${g.count} of ${st.scoredCount} open applications scored ${g.range}`}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-gray-700">{g.label} <span className="font-normal text-gray-400">{g.range}</span></span>
                    <span className="tabular-nums text-gray-500"><b className="text-gray-900">{g.count}</b> · {pct(g.count, st.scoredCount)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${g.count ? Math.max(pct(g.count, st.scoredCount), 4) : 0}%`, backgroundColor: GRAB_GREEN }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Panel
          title="Waiting longest"
          sub="Applications to review, oldest first"
          action={<LinkButton onClick={() => onOpenStage('review')}>View queue</LinkButton>}
          flush
        >
          <EventTable
            rows={st.waitingLongest}
            empty="Nothing waiting for review"
            onOpen={onOpenEvent}
            lastHeader="Waiting"
            last={s => s.organizerResponse ? (
              <span className="text-xs font-semibold text-[#00875A] whitespace-nowrap">Replied</span>
            ) : (
              <span className={`text-xs tabular-nums whitespace-nowrap ${s.waitedDays > 3 ? 'font-semibold text-amber-600' : 'text-gray-600'}`}>
                {s.waitedDays === 0 ? 'Today' : `${s.waitedDays} day${s.waitedDays !== 1 ? 's' : ''}`}
              </span>
            )}
          />
        </Panel>

        <Panel title="Upcoming events" sub="Open applications, soonest first" flush>
          <EventTable
            rows={st.upcoming}
            empty="No upcoming events"
            onOpen={onOpenEvent}
            lastHeader="Event date"
            last={s => (
              <span className="text-right block">
                <span className="block text-xs font-semibold text-gray-800 whitespace-nowrap">
                  {new Date(s.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                <span className={`inline-block mt-0.5 text-[11px] whitespace-nowrap ${s.inDays <= 14 ? 'text-amber-600 font-semibold' : 'text-gray-400'}`}>
                  {s.inDays === 0 ? 'Today' : `in ${s.inDays} day${s.inDays !== 1 ? 's' : ''}`}
                </span>
              </span>
            )}
          />
        </Panel>
      </div>
    </div>
  );
}

// ---- Pieces ----

function Panel({ title, sub, action, className = '', flush, children }) {
  return (
    <section className={`bg-white border border-gray-200 rounded-grab-lg ${flush ? 'overflow-hidden' : 'p-5'} ${className}`}>
      <div className={`flex items-start justify-between gap-3 ${flush ? 'px-5 pt-5 pb-3' : 'mb-4'}`}>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function LinkButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#00875A] hover:text-[#00472F] bg-transparent border-none cursor-pointer p-0">
      {children}
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 4l4 4-4 4" /></svg>
    </button>
  );
}

// One bar split by stage: 2px surface gap between segments, hover shows the exact share.
function SegmentedBar({ stages, total }) {
  const [hover, setHover] = useState(null);
  const shown = stages.filter(s => s.count > 0);
  return (
    <div className="relative">
      <div className="flex h-3.5 gap-[2px] rounded-full overflow-hidden bg-gray-100">
        {shown.map(s => (
          <div
            key={s.key}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(null)}
            className="h-full transition-opacity cursor-default first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(s.count / total) * 100}%`, backgroundColor: s.color, opacity: hover && hover.key !== s.key ? 0.35 : 1 }}
          />
        ))}
      </div>
      <div className="h-5 mt-1.5 text-[11px] text-gray-500">
        {hover
          ? <span><b className="text-gray-900">{hover.label}</b> · {hover.count} of {total} ({pct(hover.count, total)}%)</span>
          : <span className="text-gray-400">Hover a segment for detail</span>}
      </div>
    </div>
  );
}

// Single-value gauge for the average score (not a part-to-whole chart).
function Gauge({ value, color }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const p = value == null ? 0 : value / 100;
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
        <circle cx="56" cy="56" r={r} fill="none" stroke="#f3f4f6" strokeWidth="10" />
        <circle cx="56" cy="56" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] leading-none font-extrabold text-gray-900 tabular-nums">{value ?? '—'}</span>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mt-1">Average</span>
      </div>
    </div>
  );
}

function EventTable({ rows, empty, onOpen, lastHeader, last }) {
  if (!rows.length) return <p className="text-sm text-gray-400 px-5 pb-8 pt-4 text-center">{empty}</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-y border-gray-100 bg-gray-50/60 text-[11px] text-gray-500">
          <th className="text-left font-semibold px-5 py-2">Event</th>
          <th className="text-center font-semibold px-2 py-2 w-20 whitespace-nowrap">AI score</th>
          <th className="text-right font-semibold px-5 py-2 w-32 whitespace-nowrap">{lastHeader}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s, i) => (
          <tr
            key={s.id}
            onClick={() => onOpen(s)}
            className={`cursor-pointer transition-colors hover:bg-gray-50/70 ${i < rows.length - 1 ? 'border-b border-gray-100' : ''}`}
          >
            <td className="px-5 py-3 max-w-0 w-full">
              <p className="font-semibold text-gray-900 truncate">{s.title}</p>
              <p className="text-[11px] text-gray-400 truncate">{s.organizer} · {s.attendees?.toLocaleString()} attendees</p>
            </td>
            <td className="px-2 py-3 text-center">
              <span className="text-sm font-bold tabular-nums text-gray-900">{s.aiScore}</span>
            </td>
            <td className="px-5 py-3 text-right">{last(s)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}


const ICONS = {
  inbox: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  spark: <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />,
  check: <><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" /></>,
};
