import { useState } from 'react';
import CollapsibleText from './CollapsibleText';
import DocumentList from './DocumentList';
import { DiscussionThread, DiscussionNote } from './DiscussionThread';
import { getThread } from '../data/discussion';
import { detectSpecialCases, levelForScore, requestedCash } from '../data/partnershipSchemes';
import { SCORING_CRITERIA, SCORING_NOTE } from '../data/scoring';

const POTENTIAL_COLOR = { High: '#10b981', Medium: '#f59e0b', Low: '#ef4444' };

const CRITERIA = SCORING_CRITERIA;

function getScoreGrade(score) {
  if (score >= 80) return { label: 'Excellent', color: '#10b981' };
  if (score >= 60) return { label: 'Good', color: '#f59e0b' };
  if (score >= 40) return { label: 'Fair', color: '#f97316' };
  return { label: 'Low', color: '#ef4444' };
}

function stripMd(text) {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1');
}

function exportProposalReport(event, criteria) {
  const grade = getScoreGrade(event.aiScore);
  const brief = generateBrief(event, criteria);
  const promos = generatePromoSchemes(event).filter(s => s.enabled);
  const totalValue = promos.reduce((sum, s) => sum + (parseInt(s.estimatedValue.replace(/[$,]/g, '')) || 0), 0);
  const eventDate = event.date ? new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '—';
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const stageLabel = event.lifecycle === 'review' ? 'Under Review' : event.lifecycle === 'waiting' ? 'In Discussion' : event.lifecycle === 'decision' ? 'Offer Sent' : 'Completed';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${event.refId} — ${event.title} | Partnership Report</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, sans-serif; color: #1f2937; line-height: 1.6; padding: 40px; max-width: 800px; margin: 0 auto; }
  @media print { body { padding: 20px; } .no-print { display: none !important; } }

  .header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 3px solid #00875A; }
  .header-left h1 { font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #00875A; margin-bottom: 4px; }
  .header-left h2 { font-size: 22px; font-weight: 800; color: #111827; margin-bottom: 2px; }
  .header-left p { font-size: 12px; color: #6b7280; }
  .header-right { text-align: right; }
  .header-right .score { font-size: 36px; font-weight: 800; color: #111827; }
  .header-right .score span { font-size: 14px; color: #9ca3af; }
  .header-right .grade { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 6px; margin-top: 4px; }
  .meta { font-size: 10px; color: #9ca3af; margin-top: 2px; }

  .section { margin-bottom: 24px; }
  .section-title { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #00875A; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #e5e7eb; }

  .detail-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1px; background: #e5e7eb; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin-bottom: 16px; }
  .detail-cell { background: #fff; padding: 10px 14px; }
  .detail-cell .label { font-size: 10px; font-weight: 600; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
  .detail-cell .value { font-size: 13px; font-weight: 600; color: #111827; }

  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
  .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; }
  .card-title { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
  .card p { font-size: 13px; color: #374151; }

  .score-grid { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; margin-bottom: 16px; }
  .score-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; text-align: center; }
  .score-card .sc-label { font-size: 10px; font-weight: 600; color: #6b7280; margin-bottom: 4px; }
  .score-card .sc-value { font-size: 20px; font-weight: 800; color: #111827; }
  .score-card .sc-max { font-size: 11px; color: #9ca3af; }
  .score-card .sc-bar { height: 4px; background: #f3f4f6; border-radius: 4px; margin-top: 6px; overflow: hidden; }
  .score-card .sc-fill { height: 100%; border-radius: 4px; }

  .list-item { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 6px; font-size: 13px; }
  .list-item .dot { width: 6px; height: 6px; border-radius: 50%; margin-top: 7px; flex-shrink: 0; }
  .list-item.green .dot { background: #10b981; }
  .list-item.amber .dot { background: #f59e0b; }

  .recommendation { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; margin-bottom: 16px; }
  .recommendation .rec-title { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #00875A; margin-bottom: 6px; }
  .recommendation p { font-size: 13px; color: #15803d; }

  .promo-table { width: 100%; border-collapse: collapse; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
  .promo-table th { background: #f9fafb; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #6b7280; padding: 8px 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
  .promo-table td { font-size: 12px; color: #374151; padding: 10px 12px; border-bottom: 1px solid #f3f4f6; }
  .promo-table tr:last-child td { border-bottom: none; }
  .promo-table .total td { font-weight: 700; border-top: 2px solid #e5e7eb; background: #f9fafb; }

  .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 10px; color: #9ca3af; display: flex; justify-content: space-between; }

  .btn-row { display: flex; gap: 10px; justify-content: flex-end; margin-bottom: 24px; }
  .btn { padding: 8px 20px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; }
  .btn-print { background: #00875A; color: #fff; }
  .btn-close { background: #f3f4f6; color: #374151; }
</style>
</head>
<body>
<div class="btn-row no-print">
  <button class="btn btn-close" onclick="window.close()">Close</button>
  <button class="btn btn-print" onclick="window.print()">Print / Save PDF</button>
</div>

<div class="header">
  <div class="header-left">
    <h1>Grab Partnership Portal</h1>
    <h2>${event.title}</h2>
    <p>${event.organizer} · ${event.refId}</p>
    <p class="meta">Report generated: ${today}</p>
  </div>
  <div class="header-right">
    <div class="score">${event.aiScore}<span>/100</span></div>
    <div class="grade" style="background:${grade.color}20;color:${grade.color}">${event.potential} Potential</div>
    <p class="meta">${stageLabel}</p>
  </div>
</div>

<div class="section">
  <div class="section-title">Event Details</div>
  <div class="detail-grid">
    <div class="detail-cell"><div class="label">Organization</div><div class="value">${event.organizer}</div></div>
    <div class="detail-cell"><div class="label">Event Date</div><div class="value">${eventDate}</div></div>
    <div class="detail-cell"><div class="label">Location</div><div class="value">${event.location || '—'}</div></div>
    <div class="detail-cell"><div class="label">Expected Attendees</div><div class="value">${event.attendees?.toLocaleString() || '—'}</div></div>
    <div class="detail-cell"><div class="label">Target Audience</div><div class="value">${event.targetAudience || '—'}</div></div>
    <div class="detail-cell"><div class="label">Sponsorship Type</div><div class="value">${event.sponsorshipType || '—'}</div></div>
    <div class="detail-cell"><div class="label">Requested Budget</div><div class="value">${event.eventBudget || '—'}</div></div>
    <div class="detail-cell"><div class="label">Reviewer</div><div class="value">${event.reviewer || 'Unassigned'}</div></div>
    <div class="detail-cell"><div class="label">Received</div><div class="value">${event.receivedAgo || '—'}</div></div>
  </div>
</div>

${event.description ? `
<div class="section">
  <div class="section-title">Event Description</div>
  <p style="font-size:13px;color:#374151">${event.description}</p>
</div>` : ''}

<div class="section">
  <div class="section-title">Partnership Proposal</div>
  <div class="two-col">
    <div class="card">
      <div class="card-title" style="color:#059669">What They Offer Us</div>
      <p>${event.whatYouOffer || 'Not specified'}</p>
    </div>
    <div class="card">
      <div class="card-title" style="color:#7c3aed">What They Want From Us</div>
      <p>${event.whatGrabGets || 'Not specified'}</p>
    </div>
  </div>
</div>

<div class="section">
  <div class="section-title">AI Scoring Breakdown</div>
  <div class="score-grid">
    ${CRITERIA.map(c => {
      const val = criteria[c.key] || 0;
      const pct = Math.round((val / c.max) * 100);
      const color = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
      return `<div class="score-card">
        <div class="sc-label">${c.label}</div>
        <div class="sc-value">${val}<span class="sc-max">/${c.max}</span></div>
        <div class="sc-bar"><div class="sc-fill" style="width:${pct}%;background:${color}"></div></div>
      </div>`;
    }).join('')}
  </div>
</div>

<div class="section">
  <div class="section-title">AI Analysis</div>
  <p style="font-size:13px;color:#374151;margin-bottom:12px">${stripMd(brief.companyBrief)}</p>
  <p style="font-size:13px;color:#374151;margin-bottom:16px">${stripMd(brief.offerBrief)}</p>

  ${brief.strengths.length > 0 ? `
  <div style="margin-bottom:12px">
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#059669;margin-bottom:6px">Strengths</div>
    ${brief.strengths.map(s => `<div class="list-item green"><div class="dot"></div><span>${stripMd(s)}</span></div>`).join('')}
  </div>` : ''}

  ${brief.concerns.length > 0 ? `
  <div style="margin-bottom:12px">
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#d97706;margin-bottom:6px">Concerns</div>
    ${brief.concerns.map(c => `<div class="list-item amber"><div class="dot"></div><span>${stripMd(c)}</span></div>`).join('')}
  </div>` : ''}

  <div class="recommendation">
    <div class="rec-title">AI Recommendation</div>
    <p>${stripMd(brief.recommendation)}</p>
  </div>
</div>

${promos.length > 0 ? `
<div class="section">
  <div class="section-title">Recommended Promo Schemes</div>
  <table class="promo-table">
    <thead><tr><th>Service</th><th>Description</th><th>Details</th><th style="text-align:right">Est. Value</th></tr></thead>
    <tbody>
      ${promos.map(s => `<tr>
        <td style="font-weight:600">${s.service}</td>
        <td>${s.description}</td>
        <td style="font-size:11px;color:#6b7280">${s.details}</td>
        <td style="text-align:right;font-weight:600">${s.estimatedValue}</td>
      </tr>`).join('')}
      <tr class="total">
        <td colspan="3">Estimated Total Value</td>
        <td style="text-align:right;color:#00875A">$${totalValue.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>
</div>
` : ''}

<div class="footer">
  <span>Grab Partnership Portal · ${event.refId}</span>
  <span>Confidential · Generated ${today}</span>
</div>

</body></html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export default function AdminReview({ event, onBack, onUpdateLifecycle }) {
  const [action, setAction] = useState(null);
  const [expandedCriterion, setExpandedCriterion] = useState(null);
  const [openSections, setOpenSections] = useState({ scores: true, summary: true, brief: false, details: false });
  const [activeTab, setActiveTab] = useState('overview');
  const [draftProposal, setDraftProposal] = useState(null);

  if (!event) return null;

  const criteria = event.criteria || {};
  const grade = getScoreGrade(event.aiScore);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-[#00875A] mb-5 bg-transparent border-none cursor-pointer transition-colors">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13l-5-5 5-5" /></svg>
        Review queue
      </button>

      {/* Hero header */}
      <div className="bg-gradient-to-r from-[#00875A] via-[#007A36] to-[#00873D] rounded-grab-lg p-5 sm:p-6 mb-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <p className="text-[10px] text-green-200 mb-2">{event.refId}</p>
            <h1 className="text-xl sm:text-2xl font-extrabold mb-1">{event.title}</h1>
            <p className="text-green-200 text-sm">{event.organizer} · Received {event.receivedAgo}</p>
          </div>

          {/* Score + Export */}
          <div className="sm:text-right shrink-0 sm:ml-6">
            <p className="text-[10px] uppercase tracking-widest text-green-200 mb-1">AI Score</p>
            <div className="flex items-baseline gap-1 sm:justify-end">
              <span className="text-4xl font-extrabold">{event.aiScore}</span>
              <span className="text-green-300 text-sm">/100</span>
            </div>
            <span className="inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white shadow-sm" style={{ color: grade.color }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: grade.color }} />
              {event.potential} potential
            </span>
            <button
              onClick={() => exportProposalReport(event, criteria)}
              className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/20 cursor-pointer transition-colors sm:ml-auto"
              title="Export report as PDF"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export Report
            </button>
          </div>
        </div>
      </div>

      {action === 'reject-form' && (
        <div className="fade-slide-up">
          <RejectForm
            event={event}
            onCancel={() => setAction(null)}
            onConfirm={rejection => { setAction('rejected'); onUpdateLifecycle?.(event.id, 'closed', 'declined', { rejection }); }}
          />
        </div>
      )}
      {action === 'rejected' && <div className="fade-slide-up"><RejectedScreen rejection={event.rejection} onBack={onBack} /></div>}
      {action === 'ask-form' && (
        <div className="fade-slide-up">
          <AskMoreForm
            event={event}
            onCancel={() => setAction(null)}
            onSend={msg => { setAction('clarification'); onUpdateLifecycle?.(event.id, 'waiting', undefined, { message: msg }); }}
          />
        </div>
      )}
      {action === 'clarification' && <div className="fade-slide-up"><ClarificationScreen onBack={onBack} /></div>}
      {action === 'draft-proposal' && (
        <div className="fade-slide-up">
          <AiDraftProposal
            event={event}
            onCancel={() => setAction(null)}
            onSend={offer => { setAction('accepted'); onUpdateLifecycle?.(event.id, 'decision', undefined, { offer }); }}
          />
        </div>
      )}
      {action === 'write-proposal' && (
        <div className="fade-slide-up">
          <ManualProposal
            event={event}
            onCancel={() => setAction(null)}
            onSend={offer => { setAction('accepted'); onUpdateLifecycle?.(event.id, 'decision', undefined, { offer }); }}
          />
        </div>
      )}
      {action === 'accepted' && <div className="fade-slide-up"><AcceptedScreen event={event} onBack={onBack} /></div>}

      {!action && (
        <>
          {/* New organizer reply notice */}
          {event.organizerResponse && event.lifecycle === 'review' && activeTab !== 'discussion' && (
            <button
              onClick={() => setActiveTab('discussion')}
              className="w-full bg-white border border-[#00B14F]/30 rounded-grab-lg mb-5 px-4 sm:px-5 py-3.5 flex items-center gap-3 cursor-pointer text-left hover:bg-[#00B14F]/[0.03] transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-[#00B14F]/10 flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900">{event.organizer} {event.organizerResponse.kind === 'negotiation' ? 'requested changes to your offer' : 'replied to your questions'}</p>
                <p className="text-xs text-gray-400 truncate">{event.organizerResponse.text || event.organizerResponse.fileName}</p>
              </div>
              <span className="text-xs font-semibold text-[#00875A] shrink-0">View discussion →</span>
            </button>
          )}

          {/* Tabs */}
          <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
            <div className="flex border-b border-gray-200">
              {[
                { key: 'overview', label: 'Overview', icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
                { key: 'ai', label: 'AI Analysis', icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg> },
                { key: 'discussion', label: 'Discussion', badge: event.organizerResponse && event.lifecycle === 'review' ? 1 : 0, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-none cursor-pointer transition-colors relative ${
                    activeTab === tab.key
                      ? 'text-[#00875A] bg-white'
                      : 'text-gray-500 bg-transparent hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className={activeTab === tab.key ? 'text-[#00B14F]' : 'text-gray-400'}>{tab.icon}</span>
                  {tab.label}
                  {tab.badge > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#00B14F] text-white text-[10px] font-bold flex items-center justify-center">{tab.badge}</span>
                  )}
                  {activeTab === tab.key && (
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#00B14F]" />
                  )}
                </button>
              ))}
            </div>

            {/* Tab: Overview — Proposal details */}
            {activeTab === 'overview' && (
              <div className="animate-fade-in p-5 space-y-4">
                {/* Application metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3.5">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Reference</span>
                    <p className="text-sm font-bold text-gray-900">{event.refId}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3.5">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Stage</span>
                    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-lg ${
                      event.lifecycle === 'review' ? 'bg-gray-200 text-gray-600' :
                      event.lifecycle === 'waiting' ? 'bg-blue-50 text-blue-600' :
                      event.lifecycle === 'decision' ? 'bg-amber-50 text-amber-700' :
                      'bg-emerald-50 text-emerald-700'
                    }`}>{
                      event.lifecycle === 'review' ? 'To Review' :
                      event.lifecycle === 'waiting' ? 'In Discussion' :
                      event.lifecycle === 'decision' ? 'Offer Sent' : 'Completed'
                    }</span>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3.5">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Impact</span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold" style={{ color: POTENTIAL_COLOR[event.potential] }}>
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: POTENTIAL_COLOR[event.potential] }} />
                      {event.potential}
                    </span>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3.5">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Reviewer</span>
                    <p className="text-sm font-bold text-gray-900">{event.reviewer || 'Unassigned'}</p>
                  </div>
                </div>

                {/* Full proposal table */}
                <div className="border border-gray-200 rounded-grab-md overflow-hidden bg-white">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-gray-100">
                    <DetailRow label="Organization" value={event.organizer} className="col-span-2 sm:col-span-1" />
                    <DetailRow label="Event name" value={event.title} />
                    <DetailRow label="Event date" value={formatDate(event.date)} />
                    <DetailRow label="Location" value={event.location || '—'} />
                    <DetailRow label="Expected attendees" value={event.attendees?.toLocaleString()} />
                    <DetailRow label="Target audience" value={event.targetAudience || '—'} />
                    <DetailRow label="Sponsorship type" value={event.sponsorshipType || '—'} />
                    <DetailRow label="Requested budget" value={event.eventBudget || '—'} />
                    <DetailRow label="Received" value={event.receivedAgo || '—'} />
                  </div>
                </div>

                {/* Event description */}
                {event.description && (
                  <div className="border border-gray-200 rounded-grab-md p-4">
                    <CollapsibleText
                      key={event.id}
                      label="Event description"
                      text={event.description}
                      labelClass="text-xs font-bold text-gray-900 uppercase tracking-wide"
                      textClass="text-sm text-gray-700 leading-relaxed"
                    />
                  </div>
                )}

                {/* Supporting documents */}
                <div className="border border-gray-200 rounded-grab-md p-4">
                  <p className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-2">Supporting documents</p>
                  <DocumentList documents={event.documents} source={event} />
                </div>

                {/* What they offer us / What they want from us */}
                <div className="grid sm:grid-cols-2 gap-3 items-start">
                  <div className="border border-gray-200 rounded-grab-md p-4">
                    <CollapsibleText
                      key={event.id}
                      label="What they offer us"
                      text={event.whatYouOffer || 'Not specified'}
                      labelClass="text-xs font-bold text-gray-900 uppercase tracking-wide"
                      textClass="text-sm text-gray-700 leading-relaxed"
                    />
                  </div>
                  <div className="border border-gray-200 rounded-grab-md p-4">
                    <CollapsibleText
                      key={event.id}
                      label="What they want from us"
                      text={event.whatGrabGets || 'Not specified'}
                      labelClass="text-xs font-bold text-gray-900 uppercase tracking-wide"
                      textClass="text-sm text-gray-700 leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Discussion — thread with the organizer */}
            {activeTab === 'discussion' && (
              <div className="animate-fade-in p-5">
                <AdminDiscussion
                  event={event}
                  onAsk={event.lifecycle === 'review' ? () => setAction('ask-form') : null}
                />
              </div>
            )}

            {/* Tab: AI Analysis — Scores + Brief combined */}
            {activeTab === 'ai' && (
              <div className="animate-fade-in">
                <p className="px-4 sm:px-5 py-2.5 text-[11px] text-gray-400 border-b border-gray-100 bg-gray-50/60">
                  Weights: {CRITERIA.map(c => `${c.label} ${c.max}%`).join(' · ')}. {SCORING_NOTE}
                </p>
                {/* Score breakdown */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-gray-100">
                  {CRITERIA.map(c => {
                    const val = criteria[c.key] || 0;
                    const pct = Math.round((val / c.max) * 100);
                    const isExpanded = expandedCriterion === c.key;
                    const barColor = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
                    return (
                      <button
                        key={c.key}
                        onClick={() => setExpandedCriterion(isExpanded ? null : c.key)}
                        className={`text-left p-4 sm:p-5 transition-colors cursor-pointer border-none ${
                          isExpanded ? 'bg-gray-50' : 'bg-white hover:bg-gray-50/50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-gray-500 mb-3">{c.label}</p>
                        <div className="flex items-baseline gap-1 mb-2">
                          <span className="text-2xl font-extrabold text-gray-900">{val}</span>
                          <span className="text-xs text-gray-400">/ {c.max}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                        </div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: barColor }}>
                          {pct}%
                        </p>
                        {isExpanded && (
                          <p className="text-xs text-gray-500 mt-3 leading-relaxed border-t border-gray-200 pt-3">
                            {c.desc}
                            <br />
                            <span className="font-medium mt-1 inline-block" style={{ color: barColor }}>
                              {pct >= 75 ? 'Strong contributor to the overall score.' : pct >= 50 ? 'Moderate, room for improvement.' : 'Weak area pulling the score down.'}
                            </span>
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
                {/* AI Brief */}
                <div className="border-t border-gray-100">
                  <AiBriefInline event={event} criteria={criteria} grade={grade} />
                </div>
              </div>
            )}
          </div>

          {/* Action bar — changes based on lifecycle */}
          {event.lifecycle === 'decision' && (
            <div className="bg-white border border-green-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-grab-md bg-green-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Offer Sent</p>
                  <p className="text-xs text-gray-400 mt-0.5">Sent to {event.organizer}</p>
                </div>
              </div>
              <div className="bg-green-50 border border-green-100 rounded-grab-md px-4 py-3 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
                <p className="text-sm text-green-800">
                  <span className="font-semibold">Waiting for organizer response.</span> They'll review and accept or decline the offer.
                </p>
              </div>
            </div>
          )}
          {event.lifecycle === 'closed' && event.closedAs === 'success' && (
            <div className="bg-white border border-emerald-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-grab-md bg-emerald-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Partnership Confirmed</p>
                  <p className="text-xs text-gray-400 mt-0.5">{event.organizer} accepted the partnership offer for "{event.title}"</p>
                </div>
              </div>
            </div>
          )}
          {event.lifecycle === 'closed' && event.closedAs === 'declined' && (
            <div className="bg-white border border-red-200 rounded-grab-lg p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-grab-md bg-red-50 flex items-center justify-center shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Application Declined</p>
                  <p className="text-xs text-gray-400 mt-0.5">This application has been declined</p>
                </div>
              </div>
            </div>
          )}
          {event.lifecycle !== 'decision' && event.lifecycle !== 'closed' && (
            <div className="bg-white border border-gray-200 rounded-grab-lg p-4 sm:p-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-gray-900">Team Decision</p>
                  <p className="text-xs text-gray-400 mt-0.5">Choose how to proceed with this application</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAction('reject-form')}
                    className="px-3 sm:px-5 py-2.5 rounded-grab-md text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer bg-white"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => setAction('ask-form')}
                    className="px-3 sm:px-5 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer bg-white"
                  >
                    Discussion
                  </button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Provide Offer</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => setAction('draft-proposal')}
                    className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-[#00B14F]/50 hover:bg-[#00B14F]/[0.03] transition-all cursor-pointer bg-white text-left group"
                  >
                    <div className="w-10 h-10 rounded-grab-md bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 group-hover:text-[#00875A] transition-colors">AI Draft Proposal</p>
                      <p className="text-xs text-gray-400">Auto-generate with promo schemes & recommendations</p>
                    </div>
                  </button>
                  <button
                    onClick={() => setAction('write-proposal')}
                    className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all cursor-pointer bg-white text-left group"
                  >
                    <div className="w-10 h-10 rounded-grab-md bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">Write Own Proposal</p>
                      <p className="text-xs text-gray-400">Draft your own offer terms manually</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AdminDiscussion({ event, onAsk }) {
  const thread = getThread(event);
  const last = thread[thread.length - 1];
  const askBtn = label => (
    <button onClick={onAsk} className="px-4 py-2 rounded-grab-md text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 bg-white cursor-pointer transition-colors">
      {label}
    </button>
  );
  return (
    <div className="space-y-5">
      <DiscussionThread
        event={event}
        viewer="admin"
        emptyText={`Questions you send to ${event.organizer} and their replies will appear here.`}
        emptyAction={onAsk && askBtn('Ask the organizer')}
      />
      {event.lifecycle === 'waiting' && last?.from === 'grab' && (
        <DiscussionNote tone="amber">Waiting for {event.organizer} to reply</DiscussionNote>
      )}
      {event.lifecycle === 'review' && last?.from === 'organizer' && (
        <DiscussionNote tone="green">
          {last.kind === 'negotiation'
            ? `${event.organizer} asked for changes to the offer. Send a revised offer or ask a follow-up below.`
            : `${event.organizer} replied. Review their answers, then decide below.`}
        </DiscussionNote>
      )}
      {onAsk && thread.length > 0 && <div className="flex justify-center">{askBtn('Ask a follow-up question')}</div>}
    </div>
  );
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function DetailRow({ label, value, className = '' }) {
  return (
    <div className={`bg-white px-4 py-3 min-w-0 ${className}`}>
      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">{label}</span>
      <span className="text-sm font-semibold text-gray-900 block break-words">{value}</span>
    </div>
  );
}

function MiniRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-400">{label}</span>
      {typeof value === 'string' ? (
        <span className="text-xs font-semibold text-gray-700">{value}</span>
      ) : value}
    </div>
  );
}

function AiNote({ positive, text }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg p-2.5 ${positive ? 'bg-emerald-50' : 'bg-amber-50'}`}>
      <span className={`text-xs mt-px shrink-0 ${positive ? 'text-emerald-500' : 'text-amber-500'}`}>
        {positive ? '●' : '○'}
      </span>
      <span className={`text-xs ${positive ? 'text-emerald-700' : 'text-amber-700'}`}>{text}</span>
    </div>
  );
}

function RejectedScreen({ rejection, onBack }) {
  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-red-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Proposal Declined</h2>
        <p className="text-sm text-gray-400 mt-1">The organizer has been notified and can see the reasons below</p>
      </div>
      {rejection && (
        <div className="bg-red-50 rounded-grab-md p-4 mb-5 border border-red-100 space-y-3">
          {rejection.reasons?.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-red-800 mb-2">Reasons sent to organizer</p>
              <ul className="text-sm text-red-700 list-disc pl-5 space-y-1">
                {rejection.reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
          {rejection.message && <p className="text-sm text-red-800 whitespace-pre-wrap">{rejection.message}</p>}
        </div>
      )}
      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Queue
        </button>
      </div>
    </div>
  );
}

const DECLINE_REASONS = [
  { key: 'fit', text: "The event audience doesn't closely match Grab's target users" },
  { key: 'demand', text: 'The event is unlikely to drive enough rides or deliveries for the support requested' },
  { key: 'measurable', text: "We wouldn't be able to measure results clearly (e.g. promo redemptions or sign-ups)" },
  { key: 'budget', text: 'The requested budget or cash is beyond what we can offer for this event' },
  { key: 'timing', text: "The event timing doesn't fit our current campaign calendar" },
  { key: 'priorities', text: "The partnership objectives don't align with our current priorities" },
];

// Pre-select reasons from the AI scores so the admin starts from a sensible draft.
function suggestedDeclineReasons(event) {
  const c = event.criteria || {};
  const keys = [];
  const pct = key => (c[key] || 0) / SCORING_CRITERIA.find(x => x.key === key).max;
  if (pct('audienceFit') < 0.6) keys.push('fit');
  if (pct('mobilityDemand') < 0.6) keys.push('demand');
  if (pct('measurableValue') < 0.5) keys.push('measurable');
  if (detectSpecialCases(event).some(sc => /cash|budget/i.test(sc.title))) keys.push('budget');
  if (!keys.length) keys.push('priorities');
  return keys;
}

function RejectForm({ event, onCancel, onConfirm }) {
  const [selected, setSelected] = useState(() => suggestedDeclineReasons(event));
  const [message, setMessage] = useState(
    `Thank you for submitting "${event.title}" to Grab. After careful review, we're unable to move forward with this partnership at this time. We appreciate your interest and encourage you to apply again for future events.`
  );
  const toggle = key => setSelected(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  const canSend = selected.length > 0 || message.trim();

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-grab-md bg-red-50 flex items-center justify-center shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></svg>
        </div>
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Decline Application</h2>
          <p className="text-xs text-gray-400">Choose the reasons and message <span className="font-semibold text-gray-600">{event.organizer}</span> will see</p>
        </div>
      </div>

      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2.5">Reasons <span className="normal-case font-normal">(AI pre-selected from the scores)</span></p>
      <div className="space-y-2 mb-5">
        {DECLINE_REASONS.map(r => {
          const on = selected.includes(r.key);
          return (
            <label key={r.key} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${on ? 'border-red-200 bg-red-50/50' : 'border-gray-200 hover:bg-gray-50'}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(r.key)} className="mt-0.5 w-4 h-4 accent-red-500 cursor-pointer" />
              <span className="text-sm text-gray-700">{r.text}</span>
            </label>
          );
        })}
      </div>

      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Message to organizer</p>
      <textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        rows={4}
        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 leading-relaxed bg-white focus:outline-none focus:border-red-300 focus:ring-1 focus:ring-red-100 resize-y mb-5"
      />

      <div className="flex items-center gap-3 justify-end">
        <button onClick={onCancel} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none">
          Cancel
        </button>
        <button
          onClick={() => onConfirm({
            reasons: DECLINE_REASONS.filter(r => selected.includes(r.key)).map(r => r.text),
            message: message.trim(),
          })}
          disabled={!canSend}
          className={`px-5 py-2.5 rounded-grab-md text-sm font-semibold transition-colors border-none ${canSend ? 'bg-red-600 text-white hover:bg-red-700 cursor-pointer' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
        >
          Decline &amp; Notify Organizer
        </button>
      </div>
    </div>
  );
}

function AskMoreForm({ event, onCancel, onSend }) {
  const [questions, setQuestions] = useState([
    'What specific benefits will Grab receive from this partnership?',
    'What promotional opportunities can your event provide?',
    'Can you provide more details about the expected audience reach?',
  ]);
  const [requestDocs, setRequestDocs] = useState(true);

  const updateQ = (i, val) => setQuestions(prev => prev.map((q, j) => j === i ? val : q));
  const removeQ = (i) => setQuestions(prev => prev.filter((_, j) => j !== i));
  const addQ = () => setQuestions(prev => [...prev, '']);

  const canSend = questions.some(q => q.trim() !== '');

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-grab-md bg-blue-50 flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
        </div>
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Request More Information</h2>
          <p className="text-xs text-gray-400">Customize the questions to send to <span className="font-semibold text-gray-600">{event.organizer}</span></p>
        </div>
      </div>

      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Questions for the organizer</p>
        <div className="space-y-2.5">
          {questions.map((q, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-xs font-bold text-gray-300 mt-2.5 w-5 shrink-0 text-right">{i + 1}.</span>
              <input
                type="text"
                value={q}
                onChange={e => updateQ(i, e.target.value)}
                placeholder="Type your question..."
                className="flex-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition"
              />
              {questions.length > 1 && (
                <button
                  onClick={() => removeQ(i)}
                  className="mt-1.5 text-gray-300 hover:text-red-400 bg-transparent border-none cursor-pointer p-1 transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              )}
            </div>
          ))}
        </div>
        {questions.length < 6 && (
          <button
            onClick={addQ}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-blue-500 hover:text-blue-700 bg-transparent border-none cursor-pointer transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            Add question
          </button>
        )}
      </div>

      <div className="mb-5">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={requestDocs}
            onChange={e => setRequestDocs(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-sm text-gray-700">Request updated proposal document</span>
        </label>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-grab-md p-4 mb-5">
        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1.5">Preview</p>
        <p className="text-xs text-blue-800 leading-relaxed">
          The organizer will receive a notification with {questions.filter(q => q.trim()).length} question{questions.filter(q => q.trim()).length !== 1 ? 's' : ''}
          {requestDocs ? ' and a request to upload a revised proposal.' : '.'}
        </p>
      </div>

      <div className="flex items-center gap-3 justify-end">
        <button
          onClick={onCancel}
          className="px-5 py-2.5 rounded-grab-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none"
        >
          Cancel
        </button>
        <button
          onClick={() => onSend({ questions: questions.map(q => q.trim()).filter(Boolean), requestDocs })}
          disabled={!canSend}
          className={`px-5 py-2.5 rounded-grab-md text-sm font-semibold transition-colors cursor-pointer border-none ${
            canSend ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Send to Organizer
        </button>
      </div>
    </div>
  );
}

function ClarificationScreen({ onBack }) {
  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-blue-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Questions Sent</h2>
        <p className="text-sm text-gray-400 mt-1">The organizer has been notified</p>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-grab-md px-4 py-3 mb-5 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shrink-0" />
        <p className="text-sm text-blue-800">
          <span className="font-semibold">Waiting for organizer response.</span> They'll see your questions and reply with more details.
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Queue
        </button>
      </div>
    </div>
  );
}

function generateBrief(event, criteria) {
  const score = event.aiScore;
  const potential = event.potential;

  const companyBrief = `**${event.organizer}** is submitting a partnership proposal for their upcoming event "${event.title}", expecting around **${event.attendees?.toLocaleString()} attendees**${event.date ? ` on **${new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}**` : ''}.`;

  const offerBrief = `The organizer is proposing a partnership with on-site Grab branding, transportation discounts for attendees, and social media promotion.`;

  const strengths = [];
  const concerns = [];

  const pct = key => (criteria[key] || 0) / CRITERIA.find(x => x.key === key).max;

  if (pct('audienceFit') >= 0.67) strengths.push('Good audience fit. The attendees closely match Grab\'s target users.');
  else concerns.push('Weak audience fit. The attendee profile doesn\'t closely match Grab\'s core user base.');

  if (pct('mobilityDemand') >= 0.67) strengths.push('Strong mobility demand. Attendees are likely to book rides and order food around the event.');
  else concerns.push('Limited mobility demand. The event may not generate many rides or deliveries.');

  if (pct('measurableValue') >= 0.67) strengths.push('Measurable results. Promo redemptions, sign-ups or attendance can be tracked.');
  else concerns.push('Hard to measure. There is no clear way to track what Grab gets back from this partnership.');

  if (pct('brandVisibility') >= 0.67) strengths.push('High brand visibility with multiple opportunities for logo placement and digital mentions.');
  else concerns.push('Limited brand visibility. There may not be enough exposure opportunities for Grab\'s brand.');

  let recommendation;
  if (score >= 75) recommendation = `With a score of **${score}/100**, this is a **strong candidate**. I recommend moving forward with an offer. The benefits outweigh the risks and this aligns well with Grab\'s partnership goals.`;
  else if (score >= 55) recommendation = `Scoring **${score}/100**, this is a **moderate candidate**. It has some promising aspects but also areas of concern. Consider requesting more details before making a final decision.`;
  else recommendation = `At **${score}/100**, this is a **weak candidate**. The proposal doesn\'t strongly align with Grab\'s current partnership criteria. I\'d suggest declining unless the organizer can address the key concerns.`;

  return { companyBrief, offerBrief, strengths, concerns, recommendation };
}

function MdText({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**')
      ? <strong key={i} className="font-semibold text-gray-900">{p.slice(2, -2)}</strong>
      : <span key={i}>{p}</span>
  );
}

function AiBrief({ event, criteria, grade, open, onToggle }) {
  const brief = generateBrief(event, criteria);

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer bg-white border-none hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
          </div>
          <div className="text-left">
            <h2 className="text-sm font-bold text-gray-900">AI Partnership Brief</h2>
            <p className="text-xs text-gray-400">Automated analysis of this application</p>
          </div>
        </div>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
      </button>

      <div className={`collapsible ${open ? 'open' : ''}`}>
        <div className="collapsible-inner">
          <div className="p-4 sm:p-6 space-y-4 border-t border-gray-100">
        {/* Company overview */}
        <ChatBubble label="Company & Event">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.companyBrief} /></p>
        </ChatBubble>

        {/* What they offer */}
        <ChatBubble label="What They're Proposing">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.offerBrief} /></p>
        </ChatBubble>

        {/* Strengths */}
        {brief.strengths.length > 0 && (
          <ChatBubble label="Strengths" accent="green">
            <ul className="space-y-1.5">
              {brief.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-emerald-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
                  <span><MdText text={s} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}

        {/* Concerns */}
        {brief.concerns.length > 0 && (
          <ChatBubble label="Concerns" accent="amber">
            <ul className="space-y-1.5">
              {brief.concerns.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-amber-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                  <span><MdText text={c} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}

        {/* Recommendation */}
        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0 mt-0.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-1">AI Recommendation</p>
              <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.recommendation} /></p>
            </div>
          </div>
        </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ label, accent, children }) {
  const bg = accent === 'green' ? 'bg-emerald-50 border-emerald-100' : accent === 'amber' ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100';
  return (
    <div className={`rounded-grab-md border p-4 ${bg}`}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">{label}</p>
      {children}
    </div>
  );
}

function AiSummary({ event, open, onToggle }) {
  const hasCash = event.sponsorshipType?.includes('Cash') || event.sponsorshipType === 'Title Sponsorship';
  const sponsorCategory = hasCash ? 'In-kind + Cash' : 'In-kind Only';

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg mb-5 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 cursor-pointer bg-white border-none hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
          </div>
          <div className="text-left">
            <h2 className="text-sm font-bold text-gray-900">AI Summary</h2>
            <p className="text-xs text-gray-400">3 key sections auto-extracted from proposal</p>
          </div>
        </div>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
      </button>

      <div className={`collapsible ${open ? 'open' : ''}`}>
        <div className="collapsible-inner">
          <div className="border-t border-gray-100 grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
            {/* Section 1: Event Info */}
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                </div>
                <p className="text-xs font-bold text-gray-900 uppercase tracking-wide">Event Info</p>
              </div>
              <div className="space-y-2">
                <SummaryTag label="Date" value={event.date ? new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'} />
                <SummaryTag label="Location" value={event.location || '—'} />
                <SummaryTag label="Audience" value={event.targetAudience || '—'} />
                <SummaryTag label="Size" value={event.attendees ? `${event.attendees.toLocaleString()} attendees` : '—'} />
              </div>
            </div>

            {/* Section 2: What They Want from Grab */}
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md bg-purple-50 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
                </div>
                <p className="text-xs font-bold text-gray-900 uppercase tracking-wide">Want from Grab</p>
              </div>
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-block text-xs font-bold px-2 py-1 rounded-md ${hasCash ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>
                    {event.sponsorshipType || sponsorCategory}
                  </span>
                  {event.eventBudget && (
                    <span className="inline-block text-xs font-bold px-2 py-1 rounded-md bg-gray-100 text-gray-700">
                      {event.eventBudget}
                    </span>
                  )}
                </div>
                {event.whatGrabGets && (
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Requesting</p>
                    <p className="text-xs text-gray-600 leading-relaxed">{event.whatGrabGets}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Section 3: What Grab Gains */}
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md bg-emerald-50 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </div>
                <p className="text-xs font-bold text-gray-900 uppercase tracking-wide">What Grab Gains</p>
              </div>
              {event.whatYouOffer ? (
                <p className="text-xs text-gray-600 leading-relaxed">{event.whatYouOffer}</p>
              ) : (
                <p className="text-xs text-gray-400 italic">Not specified</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryTag({ label, value }) {
  return (
    <div className="flex items-start gap-1.5">
      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide shrink-0 mt-px">{label}</span>
      <span className="text-xs font-medium text-gray-800">{value}</span>
    </div>
  );
}

function AiSummaryInline({ event }) {
  const hasCash = event.sponsorshipType?.includes('Cash') || event.sponsorshipType === 'Title Sponsorship';
  const sponsorCategory = hasCash ? 'In-kind + Cash' : 'In-kind Only';
  const eventDate = event.date ? new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div className="space-y-4">
      {/* Key event facts — big, scannable */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Date</span>
          </div>
          <p className="text-sm font-bold text-gray-900">{eventDate}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Location</span>
          </div>
          <p className="text-sm font-bold text-gray-900">{event.location || '—'}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Attendees</span>
          </div>
          <p className="text-sm font-bold text-gray-900">{event.attendees ? event.attendees.toLocaleString() : '—'}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Audience</span>
          </div>
          <p className="text-sm font-bold text-gray-900">{event.targetAudience || '—'}</p>
        </div>
      </div>

      {/* Sponsorship Type + Budget */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Sponsorship Type</span>
          </div>
          <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-md ${hasCash ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>
            {event.sponsorshipType || sponsorCategory}
          </span>
        </div>
        <div className="bg-gray-50 rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Budget</span>
          </div>
          <p className="text-sm font-bold text-gray-900">{event.eventBudget || '—'}</p>
        </div>
      </div>

      {/* What they want from us + What we gain */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-6 h-6 rounded-md bg-purple-100 flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
            </div>
            <p className="text-xs font-bold text-purple-900 uppercase tracking-wide">What they want from us</p>
          </div>
          {event.whatGrabGets ? (
            <p className="text-sm text-purple-800 leading-relaxed">{event.whatGrabGets}</p>
          ) : (
            <p className="text-xs text-gray-400 italic">Not specified</p>
          )}
        </div>
        <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
            </div>
            <p className="text-xs font-bold text-emerald-900 uppercase tracking-wide">What we gain from them</p>
          </div>
          {event.whatYouOffer ? (
            <p className="text-sm text-emerald-800 leading-relaxed">{event.whatYouOffer}</p>
          ) : (
            <p className="text-xs text-gray-400 italic">Not specified</p>
          )}
        </div>
      </div>
    </div>
  );
}

function AiBriefInline({ event, criteria, grade }) {
  const brief = generateBrief(event, criteria);
  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Top row: Company & Event + What They're Proposing */}
      <div className="grid sm:grid-cols-2 gap-4">
        <ChatBubble label="Company & Event">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.companyBrief} /></p>
        </ChatBubble>
        <ChatBubble label="What They're Proposing">
          <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.offerBrief} /></p>
        </ChatBubble>
      </div>

      {/* Middle row: Strengths + Concerns — flexible columns */}
      {(brief.strengths.length > 0 || brief.concerns.length > 0) && (
      <div className={`grid gap-4 ${brief.strengths.length > 0 && brief.concerns.length > 0 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
        {brief.strengths.length > 0 && (
          <ChatBubble label="Strengths" accent="green">
            <ul className="space-y-1.5">
              {brief.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-emerald-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
                  <span><MdText text={s} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}
        {brief.concerns.length > 0 && (
          <ChatBubble label="Concerns" accent="amber">
            <ul className="space-y-1.5">
              {brief.concerns.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-amber-800">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
                  <span><MdText text={c} /></span>
                </li>
              ))}
            </ul>
          </ChatBubble>
        )}
      </div>
      )}

      {/* AI Recommendation */}
      <div className="bg-gradient-to-r from-[#00B14F]/5 to-transparent border border-[#00B14F]/15 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0 mt-0.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-1">AI Recommendation</p>
            <p className="text-sm text-gray-700 leading-relaxed"><MdText text={brief.recommendation} /></p>
          </div>
        </div>
      </div>
    </div>
  );
}

function generatePromoSchemes(event) {
  const attendees = event.attendees || 500;
  const isLargeEvent = attendees >= 1000;
  const isMediumEvent = attendees >= 300;
  const hasCash = event.sponsorshipType?.includes('Cash') || event.sponsorshipType === 'Title Sponsorship';
  const score = event.aiScore || 50;

  const schemes = [];

  // GrabRide promo — almost always recommended
  const rideDiscount = score >= 70 ? 50 : score >= 50 ? 30 : 20;
  const rideCap = isLargeEvent ? 'KHR 8,000' : 'KHR 5,000';
  const ridePerUser = isLargeEvent ? 4 : 2;
  const rideRedemptions = Math.min(Math.round(attendees * 0.6), isLargeEvent ? 3000 : 1000);
  schemes.push({
    id: 'grabride',
    service: 'GrabRide',
    icon: 'ride',
    enabled: true,
    description: `${rideDiscount}% OFF, capped at ${rideCap} per ride`,
    details: `Up to ${ridePerUser} rides/user · ${rideRedemptions.toLocaleString()} total redemptions`,
    estimatedValue: `$${(rideRedemptions * (hasCash ? 2.5 : 1.8)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
    color: '#00B14F',
    reason: `Every attendee has to travel to ${event.location || 'the venue'}, so ride codes are the most direct way to convert ${attendees.toLocaleString()} attendees into Grab riders. Redemptions are capped at ~60% of attendance to match typical uptake${score >= 70 ? '; the high AI score justifies the deeper 50% discount' : ''}.`,
  });

  // GrabFood promo
  if (isMediumEvent || score >= 60) {
    const foodDiscount = score >= 70 ? 30 : 20;
    const foodCap = isLargeEvent ? 'KHR 10,000' : 'KHR 6,000';
    const foodRedemptions = Math.min(Math.round(attendees * 0.4), isLargeEvent ? 2000 : 800);
    schemes.push({
      id: 'grabfood',
      service: 'GrabFood',
      icon: 'food',
      enabled: score >= 60,
      description: `${foodDiscount}% OFF food orders, capped at ${foodCap}`,
      details: `${foodRedemptions.toLocaleString()} redemptions · Valid 7 days around event`,
      estimatedValue: `$${(foodRedemptions * 1.5).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`,
      color: '#FF6B00',
      reason: `${isMediumEvent ? `With ${attendees.toLocaleString()} attendees, food demand during and around the event is high` : 'The strong AI score suggests a receptive audience'}${event.targetAudience ? ` and ${event.targetAudience.toLowerCase()} are frequent GrabFood users` : ''}. A 7-day window around the event drives repeat orders, not just one-off use.${score < 60 ? ' Left off by default because the score is below 60.' : ''}`,
    });
  }

  // GrabExpress — for large events
  if (isLargeEvent) {
    schemes.push({
      id: 'grabexpress',
      service: 'GrabExpress',
      icon: 'express',
      enabled: false,
      description: 'Free delivery for first order',
      details: `${Math.round(attendees * 0.2).toLocaleString()} redemptions · Capped at KHR 12,000`,
      estimatedValue: `$${Math.round(attendees * 0.2 * 2)}`,
      color: '#3B82F6',
      reason: `Only suggested for events over 1,000 attendees, where vendors and exhibitors need same-day deliveries. Off by default: optional upsell if the organizer confirms on-site logistics needs.`,
    });
  }

  // Cash contribution — within the standard scheme up to the level's cap (see partnershipSchemes.js)
  const cash = requestedCash(event);
  const { level, cashCap } = levelForScore(score);
  if (cash > 0 && cash <= cashCap) {
    schemes.push({
      id: 'cash',
      service: 'Cash Sponsorship',
      icon: 'cash',
      enabled: true,
      description: `$${cash.toLocaleString()} cash contribution`,
      details: 'Paid after the event against agreed deliverables (logo placement, social posts)',
      estimatedValue: `$${cash.toLocaleString()}`,
      color: '#0EA5E9',
      reason: `The organizer asked for $${cash.toLocaleString()}, which is within the $${cashCap.toLocaleString()} cash cap for ${level} partnerships, so it can be offered as part of the standard package without extra approval.`,
    });
  }

  // In-app visibility
  schemes.push({
    id: 'grabads',
    service: 'In-App Visibility',
    icon: 'ads',
    enabled: score >= 65,
    description: 'Home feed banner + Push notification',
    details: `Geo-targeted to event location · ${isLargeEvent ? '3-day' : '1-day'} campaign`,
    estimatedValue: isLargeEvent ? '$2,500' : '$800',
    color: '#8B5CF6',
    reason: `Geo-targeted banners and push reach Grab users near the venue who aren't attending yet, extending visibility beyond the ${attendees.toLocaleString()} registered attendees. ${score >= 65 ? 'Included because the AI score (≥65) indicates good brand-visibility value.' : 'Off by default because the AI score is below 65; brand visibility value is limited.'}`,
  });

  return schemes;
}

function generatePartnershipSummary(event) {
  const score = event.aiScore || 50;
  const attendees = event.attendees || 0;

  const partnershipLevel = levelForScore(score).level;

  const grabProvides = [];
  const organizerProvides = [];

  if (score >= 70) {
    grabProvides.push('GrabRide promotional codes for attendees');
    grabProvides.push('GrabFood vouchers during event period');
    grabProvides.push('In-app banner placement (geo-targeted)');
    grabProvides.push('Social media co-promotion on Grab channels');
  } else if (score >= 50) {
    grabProvides.push('GrabRide discount codes for attendees');
    grabProvides.push('Push notification to users near event');
    grabProvides.push('Grab branding materials for event');
  } else {
    grabProvides.push('Limited GrabRide discount codes');
    grabProvides.push('Grab branded materials');
  }

  organizerProvides.push('Grab logo on all event materials and backdrops');
  organizerProvides.push('Social media posts mentioning Grab (pre, during, post event)');
  organizerProvides.push('Booth or promotional area for Grab at venue');
  if (attendees >= 500) organizerProvides.push('MC mention and acknowledgment during event');
  if (attendees >= 1000) organizerProvides.push('Exclusive transportation partner designation');

  const duration = partnershipLevel === 'Premium'
    ? 'Campaign runs from 2 weeks before to 2 weeks after the event'
    : 'Campaign runs from 1 week before to 1 week after the event';
  const nextSteps = [
    'Accept the offer in the portal (or request changes in the Discussion tab)',
    'Grab sends the partnership agreement within 3 working days',
    'Share final event materials for logo and branding approval',
    'Receive promo codes and in-app assets 7 days before the event',
  ];

  return { partnershipLevel, grabProvides, organizerProvides, duration, nextSteps, specialCases: detectSpecialCases(event) };
}

function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function lowerFirst(str) {
  return str ? str.charAt(0).toLowerCase() + str.slice(1) : '';
}

function formatLongDate(d) {
  if (!d) return '';
  const date = new Date(d + 'T00:00:00');
  return isNaN(date) ? d : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

// One sentence per strong factor; `also` lets the second sentence read naturally after the first.
const STRENGTH_SENTENCE = {
  audienceFit: (v, m, ctx, also) =>
    `The audience is ${also ? 'also ' : ''}an excellent fit for Grab (${v}/${m})${ctx.aud ? `: ${lowerFirst(ctx.aud)} are among our most active ride and food users` : ', closely matching our core user base'}.`,
  mobilityDemand: (v, m, ctx, also) =>
    `The event is ${also ? 'also ' : ''}likely to drive strong ride and delivery demand (${v}/${m}), with ${ctx.n.toLocaleString()} attendees travelling to and from the venue.`,
  measurableValue: (v, m, ctx, also) =>
    `Results are ${also ? 'also ' : ''}easy to measure (${v}/${m}) through promo-code redemptions and sign-ups.`,
  brandVisibility: (v, m, ctx, also) =>
    `The organizer ${also ? 'also ' : ''}offers solid brand visibility (${v}/${m})${ctx.offer ? `, including ${lowerFirst(ctx.offer)}` : ''}.`,
};

const WEAKNESS_PHRASE = {
  audienceFit: (v, m, ctx) => `audience fit (${v}/${m}), as ${ctx.aud ? lowerFirst(ctx.aud) : 'this audience'} are not a core Grab segment`,
  mobilityDemand: (v, m, ctx) => `mobility demand (${v}/${m}), as ${ctx.n.toLocaleString()} attendees are unlikely to generate many rides or deliveries`,
  measurableValue: (v, m) => `measurable value (${v}/${m}), as results would be hard to track`,
  brandVisibility: (v, m) => `brand visibility (${v}/${m}), as the placement on offer is limited`,
};

// Professional, editable rationale in three parts: overview, why this level, what Grab gains.
function buildNarrative(event, level, schemes = [], specialCases = []) {
  const n = event.attendees || 0;
  const c = event.criteria || {};
  const ctx = { n, aud: event.targetAudience, offer: event.whatYouOffer };

  // Overview
  const support = /cash/i.test(event.sponsorshipType || '')
    ? 'in-kind and cash sponsorship'
    : event.sponsorshipType ? `${lowerFirst(event.sponsorshipType.replace(/\s*only$/i, ''))} sponsorship` : 'sponsorship';
  let overview = `${event.organizer} has requested ${support} for ${event.title}`;
  if (event.date) overview += `, taking place on ${formatLongDate(event.date)}`;
  if (event.location) overview += ` at ${event.location}`;
  overview += `. The event expects around ${n.toLocaleString()} attendees`;
  if (event.targetAudience) overview += `, primarily ${lowerFirst(event.targetAudience)}`;
  if (event.eventBudget) overview += `, with a stated budget of ${event.eventBudget.replace(/\s*-\s*/, '–')}`;
  overview += '.';

  // Rationale
  const scored = CRITERIA
    .map(k => ({ key: k.key, max: k.max, val: c[k.key] || 0, pct: (c[k.key] || 0) / k.max }))
    .sort((a, b) => b.pct - a.pct);
  const strengths = scored.filter(x => x.pct >= 0.75).slice(0, 2);
  const top = strengths.length ? strengths : scored.slice(0, 1);
  const weaknesses = scored.filter(x => x.pct < 0.6);

  let rationale = `With an AI score of ${event.aiScore}/100, we recommend a ${level} partnership. `;
  rationale += top.map((x, i) => STRENGTH_SENTENCE[x.key](x.val, x.max, ctx, i > 0)).join(' ');
  if (weaknesses.length) {
    rationale += ` The main limitation${weaknesses.length > 1 ? 's are' : ' is'} ${joinList(weaknesses.map(x => WEAKNESS_PHRASE[x.key](x.val, x.max, ctx)))}.`;
    rationale += level === 'Premium'
      ? ' To manage this, spend is tied to redeemable promotions rather than flat fees.'
      : ' To manage this, the package is kept lean to control cost.';
  }

  // Outcome
  const enabled = schemes.filter(sc => sc.enabled);
  const value = enabled.reduce((sum, sc) => sum + (parseInt(sc.estimatedValue.replace(/[$,]/g, '')) || 0), 0);
  let outcome = '';
  if (enabled.length) {
    outcome = `The proposed package combines ${joinList(enabled.map(sc => sc.service))} promotions, with an estimated value of $${value.toLocaleString()}. ` +
      'It is designed to convert attendees into active Grab users' +
      (enabled.some(sc => sc.id === 'grabads') ? ' and to extend our reach to users near the venue through geo-targeted in-app placements.' : '.');
  }
  if (specialCases.length) {
    const asks = specialCases.slice(0, 2).map(sc => lowerFirst(sc.title.replace(/ requested$/i, '')));
    outcome += `${outcome ? ' ' : ''}Requests that fall outside our standard schemes, such as ${joinList(asks)}, are flagged below for separate review.`;
  }

  return { overview, rationale, outcome };
}

function AiReason({ label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2.5">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00875A] hover:text-[#00472F] bg-transparent border-none p-0 cursor-pointer"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
        {label}
        <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
      </button>
      {open && (
        <p className="mt-1.5 text-xs text-gray-600 leading-relaxed bg-[#00B14F]/5 border border-[#00B14F]/10 rounded-lg px-3 py-2">{children}</p>
      )}
    </div>
  );
}

function EditableList({ items, onChange, placeholder }) {
  const update = (i, v) => onChange(items.map((x, j) => (j === i ? v : x)));
  const remove = i => onChange(items.filter((_, j) => j !== i));
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <input
            type="text"
            value={item}
            onChange={e => update(i, e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F]"
          />
          <button
            onClick={() => remove(i)}
            aria-label="Remove item"
            className="p-1 text-gray-300 hover:text-red-400 bg-transparent border-none cursor-pointer transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
      ))}
      <button
        onClick={() => onChange([...items, ''])}
        className="flex items-center gap-1 text-xs font-semibold text-[#00875A] hover:text-[#00472F] bg-transparent border-none cursor-pointer pt-1"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        Add item
      </button>
    </div>
  );
}

function AiDraftProposal({ event, onCancel, onSend }) {
  const [phase, setPhase] = useState('generating'); // generating → review → sending
  const [aiDraft] = useState(() => {
    const generated = generatePartnershipSummary(event);
    const schemes = generatePromoSchemes(event);
    return {
      summary: { ...generated, narrative: buildNarrative(event, generated.partnershipLevel, schemes, generated.specialCases) },
      schemes,
    };
  });
  const [summary, setSummary] = useState(aiDraft.summary);
  const [promoSchemes, setPromoSchemes] = useState(aiDraft.schemes);
  const [notes, setNotes] = useState('');
  const [promoOpen, setPromoOpen] = useState(true);
  const [specialOpen, setSpecialOpen] = useState(true);
  const [editing, setEditing] = useState(false);

  const isEdited =
    JSON.stringify(summary) !== JSON.stringify(aiDraft.summary) ||
    JSON.stringify(promoSchemes.map(({ enabled, ...rest }) => rest)) !== JSON.stringify(aiDraft.schemes.map(({ enabled, ...rest }) => rest));

  const updateSummary = (field, value) => setSummary(prev => ({ ...prev, [field]: value }));
  const updateScheme = (id, field, value) =>
    setPromoSchemes(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  const resetToAi = () => {
    setSummary(aiDraft.summary);
    setPromoSchemes(prev => aiDraft.schemes.map(s => ({ ...s, enabled: prev.find(p => p.id === s.id)?.enabled ?? s.enabled })));
  };

  // Simulate AI generation
  useState(() => {
    const timer = setTimeout(() => setPhase('review'), 1800);
    return () => clearTimeout(timer);
  });

  // Fallback if useState trick doesn't fire
  if (phase === 'generating') {
    setTimeout(() => setPhase('review'), 1800);
  }

  const toggleScheme = (id) => {
    setPromoSchemes(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const enabledSchemes = promoSchemes.filter(s => s.enabled);
  const totalValue = enabledSchemes.reduce((sum, s) => {
    const val = parseInt(s.estimatedValue.replace(/[$,]/g, '')) || 0;
    return sum + val;
  }, 0);

  const serviceIcon = (icon) => {
    switch (icon) {
      case 'ride': return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H3v-6l2-5h9l4 5h3v6h-2"/><path d="M10 17h4"/></svg>;
      case 'food': return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3"/></svg>;
      case 'express': return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-3"/><circle cx="18" cy="19" r="2"/><circle cx="7" cy="19" r="2"/></svg>;
      case 'cash': return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>;
      case 'ads': return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>;
      default: return null;
    }
  };

  if (phase === 'generating') {
    return (
      <div className="bg-white border border-gray-200 rounded-grab-lg p-8 sm:p-12">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center mx-auto mb-5 animate-pulse">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">AI is drafting your proposal...</h2>
          <p className="text-sm text-gray-400">Analyzing event data, audience fit, and generating promo scheme recommendations</p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-grab-md bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-gray-900">AI Draft Proposal</h2>
                {isEdited && <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">Edited</span>}
              </div>
              <p className="text-xs text-gray-400">Review and customize before sending to <span className="font-semibold text-gray-600">{event.organizer}</span></p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {editing ? (
              <select
                value={summary.partnershipLevel}
                onChange={e => updateSummary('partnershipLevel', e.target.value)}
                className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 focus:outline-none focus:border-[#00B14F] cursor-pointer"
              >
                {['Premium', 'Standard', 'Basic'].map(l => <option key={l} value={l}>{l} Partnership</option>)}
              </select>
            ) : (
              <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg ${
                summary.partnershipLevel === 'Premium' ? 'bg-emerald-50 text-emerald-700' :
                summary.partnershipLevel === 'Standard' ? 'bg-blue-50 text-blue-700' :
                'bg-gray-100 text-gray-600'
              }`}>
                {summary.partnershipLevel} Partnership
              </span>
            )}
            {editing && isEdited && (
              <button
                onClick={resetToAi}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg text-gray-500 hover:text-gray-800 bg-transparent border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                Reset to AI draft
              </button>
            )}
            <button
              onClick={() => {
                if (editing) {
                  setSummary(prev => ({
                    ...prev,
                    grabProvides: prev.grabProvides.filter(x => x.trim()),
                    organizerProvides: prev.organizerProvides.filter(x => x.trim()),
                    nextSteps: prev.nextSteps.filter(x => x.trim()),
                  }));
                }
                setEditing(v => !v);
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors border ${
                editing
                  ? 'bg-[#00B14F] border-[#00B14F] text-white hover:bg-[#009E47]'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {editing ? (
                <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M20 6L9 17l-5-5"/></svg>Done</>
              ) : (
                <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</>
              )}
            </button>
          </div>
        </div>

        {/* Partnership summary — AI rationale in three sections */}
        <div className="rounded-xl border border-gray-100 bg-gray-50/60 divide-y divide-gray-100 mb-4">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'rationale', label: `Why we recommend ${summary.partnershipLevel}` },
            { key: 'outcome', label: 'What Grab gains' },
          ].filter(sec => editing || summary.narrative[sec.key]).map(sec => (
            <div key={sec.key} className="px-4 sm:px-5 py-4">
              <p className="text-[10px] font-bold text-[#00875A] uppercase tracking-widest mb-1.5">{sec.label}</p>
              {editing ? (
                <textarea
                  value={summary.narrative[sec.key]}
                  onChange={e => updateSummary('narrative', { ...summary.narrative, [sec.key]: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 leading-relaxed bg-white focus:outline-none focus:border-[#00B14F] focus:ring-1 focus:ring-[#00B14F]/20 resize-y"
                />
              ) : (
                <p className="text-sm text-gray-700 leading-relaxed">{summary.narrative[sec.key]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Two-column: What Grab provides / What organizer provides */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="border border-emerald-200 bg-emerald-50/30 rounded-grab-md p-4">
            <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mb-2.5">What Grab provides</p>
            {editing ? (
              <EditableList items={summary.grabProvides} onChange={v => updateSummary('grabProvides', v)} placeholder="What will Grab provide?" />
            ) : (
              <ul className="space-y-1.5">
                {summary.grabProvides.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-0.5"><path d="M20 6L9 17l-5-5"/></svg>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border border-gray-200 rounded-grab-md p-4">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2.5">Expected from organizer</p>
            {editing ? (
              <EditableList items={summary.organizerProvides} onChange={v => updateSummary('organizerProvides', v)} placeholder="What should the organizer provide?" />
            ) : (
              <ul className="space-y-1.5">
                {summary.organizerProvides.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-gray-400 text-xs mt-0.5 shrink-0">&#x2022;</span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Partnership terms: duration + next steps */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Partnership Terms</h3>
            <p className="text-xs text-gray-400">Duration and what happens after the organizer accepts</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="border border-gray-200 rounded-grab-md p-4">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Duration</p>
            {editing ? (
              <input
                type="text"
                value={summary.duration}
                onChange={e => updateSummary('duration', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F]"
              />
            ) : (
              <p className="text-sm text-gray-700">{summary.duration}</p>
            )}
          </div>
          <div className="border border-gray-200 rounded-grab-md p-4">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Next steps</p>
            {editing ? (
              <EditableList items={summary.nextSteps} onChange={v => updateSummary('nextSteps', v)} placeholder="Add a next step" />
            ) : (
              <ol className="text-sm text-gray-700 list-decimal pl-4 space-y-1">
                {summary.nextSteps.map((step, i) => <li key={i}>{step}</li>)}
              </ol>
            )}
          </div>
        </div>
      </div>

      {/* Promo Scheme Recommendations */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setPromoOpen(o => !o)}
          aria-expanded={promoOpen}
          className={`w-full flex items-center justify-between gap-3 bg-transparent border-none p-0 cursor-pointer text-left ${promoOpen ? 'mb-4' : ''}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Promo Scheme Recommendations</h3>
              <p className="text-xs text-gray-400">
                {promoOpen
                  ? 'Toggle schemes on/off to customize the offer'
                  : `${promoSchemes.filter(s => s.enabled).length} of ${promoSchemes.length} schemes selected`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Est. Total Value</p>
              <p className="text-lg font-extrabold text-[#00875A]">${totalValue.toLocaleString()}</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className={`transition-transform ${promoOpen ? 'rotate-180' : ''}`}>
              <path d="M4 6l4 4 4-4" />
            </svg>
          </div>
        </button>

        {promoOpen && (
        <div className="space-y-3">
          {promoSchemes.map(scheme => (
            <div
              key={scheme.id}
              className={`border rounded-xl p-4 transition-all ${
                scheme.enabled
                  ? 'border-gray-200 bg-white'
                  : 'border-gray-100 bg-gray-50 opacity-60'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleScheme(scheme.id)}
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition-colors ${
                    scheme.enabled
                      ? 'border-[#00B14F] bg-[#00B14F]'
                      : 'border-gray-300 bg-white'
                  }`}
                >
                  {scheme.enabled && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"><path d="M20 6L9 17l-5-5"/></svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <div className="flex items-center gap-2">
                      <span style={{ color: scheme.color }}>{serviceIcon(scheme.icon)}</span>
                      <span className="text-sm font-bold text-gray-900">{scheme.service}</span>
                    </div>
                    {editing ? (
                      <div className="flex items-center shrink-0 border border-gray-200 rounded-lg overflow-hidden focus-within:border-[#00B14F]">
                        <span className="pl-2 text-sm text-gray-400">$</span>
                        <input
                          type="number"
                          min="0"
                          value={parseInt(scheme.estimatedValue.replace(/[$,]/g, '')) || 0}
                          onChange={e => updateScheme(scheme.id, 'estimatedValue', `$${Number(e.target.value || 0).toLocaleString()}`)}
                          className="w-20 px-1.5 py-1 text-sm font-bold text-gray-900 text-right border-none outline-none bg-transparent"
                        />
                      </div>
                    ) : (
                      <span className="text-sm font-bold text-gray-900 shrink-0">{scheme.estimatedValue}</span>
                    )}
                  </div>
                  {editing ? (
                    <div className="space-y-1.5 mt-2">
                      <input
                        type="text"
                        value={scheme.description}
                        onChange={e => updateScheme(scheme.id, 'description', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F]"
                      />
                      <input
                        type="text"
                        value={scheme.details}
                        onChange={e => updateScheme(scheme.id, 'details', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-500 bg-white focus:outline-none focus:border-[#00B14F]"
                      />
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-700 mb-0.5">{scheme.description}</p>
                      <p className="text-xs text-gray-400">{scheme.details}</p>
                    </>
                  )}
                  {scheme.reason && <AiReason label="Why this scheme?">{scheme.reason}</AiReason>}
                </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Outside standard schemes — special cases */}
      {summary.specialCases.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-grab-lg p-5 sm:p-6">
          <button
            type="button"
            onClick={() => setSpecialOpen(o => !o)}
            aria-expanded={specialOpen}
            className={`w-full flex items-center justify-between gap-3 bg-transparent border-none p-0 cursor-pointer text-left ${specialOpen ? 'mb-4' : ''}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900">Outside Standard Schemes</h3>
                <p className="text-xs text-gray-400">
                  {specialOpen
                    ? "Special requests from the organizer that promo schemes don't cover. Decide how to handle each one."
                    : summary.specialCases.map(c => c.title).join(' · ')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                {summary.specialCases.length} item{summary.specialCases.length !== 1 ? 's' : ''}
              </span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" className={`transition-transform ${specialOpen ? 'rotate-180' : ''}`}>
                <path d="M4 6l4 4 4-4" />
              </svg>
            </div>
          </button>
          {specialOpen && (
          <div className="space-y-3">
            {summary.specialCases.map((c, i) => (
              <div key={i} className="border border-amber-100 bg-amber-50/40 rounded-xl p-4">
                <p className="text-sm font-bold text-gray-900 mb-1">{c.title}</p>
                <p className="text-xs text-gray-600 leading-relaxed mb-2.5">{c.why}</p>
                <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wide mb-1">AI suggestion</p>
                {editing ? (
                  <textarea
                    value={c.suggestion}
                    onChange={e => updateSummary('specialCases', summary.specialCases.map((x, j) => j === i ? { ...x, suggestion: e.target.value } : x))}
                    rows={2}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F] resize-y"
                  />
                ) : (
                  <p className="text-sm text-gray-700">{c.suggestion}</p>
                )}
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {summary.specialCases.length === 0 && (
        <div className="bg-white border border-[#00B14F]/25 rounded-grab-lg px-5 sm:px-6 py-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#00B14F]/10 flex items-center justify-center shrink-0">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2.5" strokeLinecap="round"><path d="M20 6L9 17l-5-5"/></svg>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">All requests fit within standard schemes</p>
            <p className="text-xs text-gray-400">Nothing the organizer asked for needs special approval.</p>
          </div>
        </div>
      )}

      {/* Additional Notes */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <label className="block text-sm font-bold text-gray-900 mb-2">Additional Notes <span className="text-gray-400 font-normal">(optional)</span></label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add any custom terms, conditions, or notes for the organizer..."
          rows={3}
          className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-[#00B14F] focus:ring-1 focus:ring-[#00B14F]/20 transition resize-none"
        />
      </div>

      {/* Summary + Actions */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="bg-gradient-to-r from-[#00B14F]/5 to-transparent border border-[#00B14F]/15 rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-0.5">Offer Summary</p>
              <p className="text-sm text-gray-600">
                {summary.partnershipLevel} partnership · {enabledSchemes.length} promo scheme{enabledSchemes.length !== 1 ? 's' : ''} · Est. value <strong className="text-[#00875A]">${totalValue.toLocaleString()}</strong>
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {enabledSchemes.map(s => (
                <span
                  key={s.id}
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                  title={s.service}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 rounded-grab-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none"
          >
            Cancel
          </button>
          <button
            onClick={() => onSend({
              level: summary.partnershipLevel,
              intro: [summary.narrative.overview, summary.narrative.rationale, summary.narrative.outcome].filter(Boolean).join('\n\n'),
              grabProvides: summary.grabProvides.filter(x => x.trim()),
              organizerProvides: summary.organizerProvides.filter(x => x.trim()),
              schemes: enabledSchemes.map(({ service, description, details, estimatedValue }) => ({ service, description, details, estimatedValue })),
              totalValue,
              notes: notes.trim(),
              duration: summary.duration,
              nextSteps: summary.nextSteps.filter(x => x.trim()),
            })}
            className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none flex items-center gap-2"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            Send Offer
          </button>
        </div>
      </div>
    </div>
  );
}

// Textarea → list items, dropping bullet characters and blank lines.
function toLines(text) {
  return text.split('\n').map(l => l.replace(/^\s*[•\-*]\s*/, '').trim()).filter(Boolean);
}

function ManualProposal({ event, onCancel, onSend }) {
  const summary = generatePartnershipSummary(event);
  const [partnershipLevel, setPartnershipLevel] = useState(summary.partnershipLevel);
  const [proposalText, setProposalText] = useState(
    `Dear ${event.organizer},\n\nThank you for submitting your partnership proposal for "${event.title}". After careful review, we are pleased to offer a ${summary.partnershipLevel.toLowerCase()} partnership.\n\n`
  );
  const [grabProvides, setGrabProvides] = useState('');
  const [organizerProvides, setOrganizerProvides] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [notes, setNotes] = useState('');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-grab-md bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">Write Your Own Proposal</h2>
              <p className="text-xs text-gray-400">Draft a custom offer for <span className="font-semibold text-gray-600">{event.organizer}</span></p>
            </div>
          </div>
          <button
            onClick={() => onCancel()}
            className="text-gray-300 hover:text-gray-500 bg-transparent border-none cursor-pointer p-1"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        {/* Quick reference strip */}
        <div className="bg-gray-50 rounded-xl p-3.5 mb-5 flex flex-wrap gap-x-6 gap-y-2 text-xs">
          <div><span className="text-gray-400 font-medium">Event:</span> <span className="font-semibold text-gray-700">{event.title}</span></div>
          <div><span className="text-gray-400 font-medium">Attendees:</span> <span className="font-semibold text-gray-700">{event.attendees?.toLocaleString() || '—'}</span></div>
          <div><span className="text-gray-400 font-medium">AI Score:</span> <span className="font-semibold text-gray-700">{event.aiScore}/100</span></div>
          <div><span className="text-gray-400 font-medium">Type:</span> <span className="font-semibold text-gray-700">{event.sponsorshipType || '—'}</span></div>
        </div>

        {/* Partnership level selector */}
        <div className="mb-5">
          <label className="block text-sm font-bold text-gray-900 mb-2">Partnership Level</label>
          <div className="grid grid-cols-3 gap-2">
            {['Premium', 'Standard', 'Basic'].map(level => (
              <button
                key={level}
                onClick={() => setPartnershipLevel(level)}
                className={`py-2.5 rounded-lg text-sm font-semibold border-2 cursor-pointer transition-all ${
                  partnershipLevel === level
                    ? level === 'Premium' ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : level === 'Standard' ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-400 bg-gray-50 text-gray-700'
                    : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Proposal body */}
        <div className="mb-5">
          <label className="block text-sm font-bold text-gray-900 mb-2">Proposal Message</label>
          <textarea
            value={proposalText}
            onChange={e => setProposalText(e.target.value)}
            placeholder="Write your proposal to the organizer..."
            rows={6}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition resize-y leading-relaxed"
          />
        </div>
      </div>

      {/* Deliverables */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <h3 className="text-sm font-bold text-gray-900 mb-4">Partnership Deliverables</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-2">What Grab Will Provide</label>
            <textarea
              value={grabProvides}
              onChange={e => setGrabProvides(e.target.value)}
              placeholder={'e.g.\n• GrabRide discount vouchers (50% off, up to $5)\n• In-app banner during event week\n• Social media co-promotion\n• GrabFood vouchers for VIP attendees'}
              rows={5}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-100 transition resize-y"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Expected from Organizer</label>
            <textarea
              value={organizerProvides}
              onChange={e => setOrganizerProvides(e.target.value)}
              placeholder={'e.g.\n• Grab logo on all event materials\n• Dedicated booth space\n• MC mentions during the event\n• Post-event social media recap'}
              rows={5}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-100 transition resize-y"
            />
          </div>
        </div>
      </div>

      {/* Value + Notes */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">Estimated Value <span className="text-gray-400 font-normal">(optional)</span></label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-semibold">$</span>
              <input
                type="text"
                value={estimatedValue}
                onChange={e => setEstimatedValue(e.target.value)}
                placeholder="0"
                className="w-full pl-7 pr-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">Internal Notes <span className="text-gray-400 font-normal">(not sent)</span></label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Approved by manager on Dec 10"
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition"
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-6">
        <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-3">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            <p className="text-xs text-blue-700">
              This proposal will be sent directly to <strong>{event.organizer}</strong>. Make sure all terms are finalized before sending.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 justify-between">
          <button
            onClick={() => onCancel()}
            className="px-5 py-2.5 rounded-grab-md text-sm font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportProposalReport(event, event.criteria || {})}
              className="px-4 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer bg-white flex items-center gap-1.5"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export
            </button>
            <button
              onClick={() => onSend({
                level: partnershipLevel,
                letter: proposalText.trim(),
                grabProvides: toLines(grabProvides),
                organizerProvides: toLines(organizerProvides),
                schemes: [],
                totalValue: parseInt(String(estimatedValue).replace(/[^\d]/g, ''), 10) || 0,
                notes: notes.trim(),
                duration: summary.duration,
                nextSteps: summary.nextSteps,
              })}
              className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer border-none flex items-center gap-2"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              Send Offer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AcceptedScreen({ event, onBack }) {
  // Prefer the offer that was actually sent (AI draft or manual); fall back to a fresh AI estimate.
  const level = event.offer?.level || generatePartnershipSummary(event).partnershipLevel;
  const schemes = event.offer ? event.offer.schemes : generatePromoSchemes(event).filter(s => s.enabled);
  const grabProvides = event.offer?.grabProvides || [];

  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-grab-lg bg-emerald-50 flex items-center justify-center mx-auto mb-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
        </div>
        <h2 className="text-lg font-extrabold text-gray-900">Offer Sent!</h2>
        <p className="text-sm text-gray-400 mt-1">{level} partnership offer for "{event.title}"</p>
      </div>

      {schemes.length === 0 && grabProvides.length > 0 && (
        <div className="mb-5">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Grab provides</p>
          <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
            {grabProvides.map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </div>
      )}

      {/* Promo schemes included */}
      {schemes.length > 0 && (
        <div className="mb-5">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Promo schemes included</p>
          <div className="space-y-2">
            {schemes.map((s, i) => (
              <div key={s.id || i} className="flex items-center justify-between gap-3 bg-gray-50 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color || '#00B14F' }} />
                  <span className="text-sm font-semibold text-gray-900">{s.service}</span>
                  <span className="text-xs text-gray-500">{s.description}</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{s.estimatedValue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-green-50 border border-green-200 rounded-grab-md px-4 py-3 mb-5 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
        <p className="text-sm text-green-800">
          <span className="font-semibold">Offer sent to organizer.</span> Waiting for them to review and respond.
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={onBack} className="px-5 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00875A] text-white hover:bg-[#00472F] transition-colors cursor-pointer border-none">
          Back to Review Queue
        </button>
      </div>
    </div>
  );
}
