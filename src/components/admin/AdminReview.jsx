import { useState, useEffect, useRef } from 'react';
import DocumentList from '../shared/DocumentList';
import RichTextEditor from '../shared/RichTextEditor';
import { DiscussionThread, DiscussionNote, MessageComposer } from '../shared/DiscussionThread';
import { Ticket, TicketHeader, TicketStatus, TicketSection, TicketField, TicketTear } from '../shared/Ticket';
import { getThread, unreadCount, markSeen } from '../../data/discussion';
import { detectSpecialCases, levelForScore, requestedCash, SPECIAL_CASE_RULES } from '../../data/partnershipSchemes';
import { SCORING_CRITERIA, SCORING_NOTE } from '../../data/scoring';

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

export default function AdminReview({ event, onBack, onUpdateLifecycle, onUpdateEvent, onSendMessage }) {
  const [action, setAction] = useState(null);
  const [expandedCriterion, setExpandedCriterion] = useState(null);
  const [openSections, setOpenSections] = useState({ scores: true, summary: true, brief: false, details: false });
  const [activeTab, setActiveTab] = useState('overview');
  const [discussionMode, setDiscussionMode] = useState('message'); // message | questions
  const unread = event ? unreadCount(event, 'admin') : 0;
  useEffect(() => {
    if (event && activeTab === 'discussion' && unread > 0) onUpdateEvent?.(event.id, markSeen(event, 'admin'));
  }, [activeTab, unread, event, onUpdateEvent]);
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
      {action === 'draft-proposal' && (
        <div className="fade-slide-up">
          <AiDraftProposal
            event={event}
            onCancel={() => setAction(null)}
            onSend={offer => { setAction('accepted'); onUpdateEvent?.(event.id, { sponsorshipType: offer.sponsorshipType }); onUpdateLifecycle?.(event.id, 'decision', undefined, { offer }); }}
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
                { key: 'discussion', label: 'Discussion', badge: unread, icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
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
                <div className="grid grid-cols-3 gap-3">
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

                <ApplicationSummary event={event} />

                <div className="border border-gray-200 rounded-grab-md p-4 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">Proposal documents</p>
                    <span className="text-[11px] text-gray-400">{event.documents?.length || 0} file{event.documents?.length === 1 ? '' : 's'}</span>
                  </div>
                  <DocumentList documents={event.documents} source={event} emptyText="The organizer did not attach a document" stacked />
                </div>
              </div>
            )}

            {/* Tab: Discussion — thread with the organizer */}
            {activeTab === 'discussion' && (
              <div className="animate-fade-in p-5">
                <AdminDiscussion
                  event={event}
                  mode={discussionMode}
                  onModeChange={setDiscussionMode}
                  onSend={msg => onSendMessage?.(event.id, 'grab', msg)}
                  onSendQuestions={event.lifecycle === 'review' ? msg => { setDiscussionMode('message'); onUpdateLifecycle?.(event.id, 'waiting', undefined, { message: msg }); } : null}
                />
              </div>
            )}

            {/* Tab: AI Analysis — score breakdown first, then the recommendation */}
            {activeTab === 'ai' && (
              <div className="animate-fade-in">
                <div className="px-4 sm:px-5 py-2.5 border-b border-gray-100 bg-gray-50/60">
                  <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">Score breakdown · {event.aiScore}/100</p>
                  <p className="text-[11px] text-gray-400 m-0 mt-0.5">Weights: {CRITERIA.map(c => `${c.label} ${c.max}%`).join(' · ')}. {SCORING_NOTE}</p>
                </div>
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
                        className={`flex flex-col justify-start text-left p-4 sm:p-5 transition-colors cursor-pointer border-none ${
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
                <div className="border-t border-gray-100">
                  <OfferAnalysis event={event} key={`analysis-${event.id}`} />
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
            <DecisionBar
              rec={buildRecommendation(event)}
              onDraft={() => setAction('draft-proposal')}
              onWrite={() => setAction('write-proposal')}
              onAsk={() => {
                setActiveTab('discussion');
                setDiscussionMode(event.lifecycle === 'review' ? 'questions' : 'message');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReject={() => setAction('reject-form')}
            />
          )}
        </>
      )}
    </div>
  );
}

// Next-step bar pinned to the bottom of the review. The AI's recommended action is the primary button.
function DecisionBar({ rec, onDraft, onWrite, onAsk, onReject }) {
  const decline = rec.decision === 'pass';
  const hint = decline ? rec.headline : rec.decision === 'go' ? 'Ready to send: the request fits the standard schemes.' : rec.headline;
  const btn = 'px-3.5 py-2.5 rounded-grab-md text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap';
  return (
    <div className="sticky bottom-3 z-20">
      <div className="bg-white/95 backdrop-blur border border-gray-200 rounded-grab-lg shadow-lg shadow-black/5 px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
        <div className="min-w-0 flex-1 flex items-start gap-2">
          <SparkleIcon className="text-violet-500 mt-1 shrink-0" />
          <AiWhy reasons={rec.why.decision} placement="top" className="min-w-0">
            <span className="min-w-0 block">
              <span className="block text-[10px] font-bold text-violet-600 uppercase tracking-wide">AI suggests · tap for why</span>
              <span className="block text-sm font-semibold text-gray-900 truncate" title={hint}>{hint}</span>
            </span>
          </AiWhy>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onReject} className={`${btn} bg-white text-red-600 hover:bg-red-50 border ${decline ? 'border-red-500 ring-2 ring-red-100' : 'border-red-200'}`}>
            {decline ? 'Decline application' : 'Decline'}
          </button>
          <button type="button" onClick={onAsk} className={`${btn} border border-gray-200 text-gray-700 hover:bg-gray-50 bg-white`}>Ask a question</button>
          <button type="button" onClick={onWrite} className={`${btn} border border-gray-200 text-gray-700 hover:bg-gray-50 bg-white`}>Write own offer</button>
          <button type="button" onClick={onDraft} className={`${btn} inline-flex items-center gap-1.5 ${decline ? 'bg-white text-[#00875A] border border-[#00B14F]/40 hover:bg-[#E5F7ED]' : 'bg-[#00B14F] text-white hover:bg-[#009E47] border-none'}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            {rec.decision === 'negotiate' ? 'AI Draft counter-offer' : 'AI Draft offer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminDiscussion({ event, mode, onModeChange, onSend, onSendQuestions }) {
  const thread = getThread(event);
  const last = thread[thread.length - 1];
  const canAskList = !!onSendQuestions;
  const current = canAskList ? mode : 'message';
  const MODES = [
    { key: 'message', label: 'Message', sub: 'Chat freely, no stage change',
      icon: <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /> },
    { key: 'questions', label: 'Question list', sub: canAskList ? 'Formal questions · waits for their reply' : 'Only while the application is under review',
      icon: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></> },
  ];

  return (
    <div className="space-y-5">
      <DiscussionThread
        event={event}
        viewer="admin"
        emptyText={`Messages and questions between you and ${event.organizer} will appear here.`}
      />
      {event.lifecycle === 'waiting' && last?.from === 'grab' && (
        <DiscussionNote tone="amber">Waiting for {event.organizer} to reply</DiscussionNote>
      )}
      {event.lifecycle === 'review' && last?.from === 'organizer' && last.kind !== 'message' && (
        <DiscussionNote tone="green">
          {last.kind === 'negotiation'
            ? `${event.organizer} asked for changes to the offer. Send a revised offer or reply below.`
            : `${event.organizer} replied. Review their answers, then decide below.`}
        </DiscussionNote>
      )}
      {event.lifecycle !== 'closed' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="How to contact the organizer">
            {MODES.map(m => {
              const active = current === m.key;
              const disabled = m.key === 'questions' && !canAskList;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  onClick={() => onModeChange(m.key)}
                  className={`flex items-start gap-2.5 text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                    disabled ? 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                      : active ? 'border-[#00B14F] bg-[#E5F7ED]/60 cursor-pointer' : 'border-gray-200 bg-white hover:bg-gray-50 cursor-pointer'
                  }`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`mt-0.5 shrink-0 ${active ? 'text-[#00873D]' : 'text-gray-400'}`}>{m.icon}</svg>
                  <span className="min-w-0">
                    <span className={`block text-sm font-semibold ${active ? 'text-[#00873D]' : 'text-gray-800'}`}>{m.label}</span>
                    <span className="block text-[11px] text-gray-500">{m.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {current === 'message' ? (
            <MessageComposer onSend={onSend} placeholder={`Message ${event.contactName || event.organizer}…`} />
          ) : (
            <AskMoreForm event={event} embedded onCancel={() => onModeChange('message')} onSend={onSendQuestions} />
          )}
        </div>
      )}
    </div>
  );
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + 'T00:00:00');
  if (isNaN(date)) return d;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const SPONSORSHIP_TYPES = ['In-kind Only', 'In-kind + Cash', 'Cash Only'];

// AI pick for the sponsorship type: driven by the score's cash limit and what the organizer asks for.
function suggestSponsorship(event) {
  const { cashCap } = levelForScore(event.aiScore);
  const cash = requestedCash(event);
  const wantsCash = cash > 0 || /cash/i.test(event.sponsorshipType || '');
  return cashCap && wantsCash ? 'In-kind + Cash' : 'In-kind Only';
}

const CRITERION_PLAIN = {
  audienceFit: { good: 'the audience overlaps strongly with active Grab users', bad: 'the audience is not a core Grab segment' },
  mobilityDemand: { good: 'attendees will generate real ride and delivery demand', bad: 'the event will not create much ride or delivery demand' },
  measurableValue: { good: 'results can be tracked through codes and sign-ups', bad: 'it will be hard to prove what Grab got back' },
  brandVisibility: { good: 'the branding package is strong', bad: 'the brand exposure on offer is thin' },
};

// The whole AI read in one place: should we do it, on what terms, how to negotiate, what to watch out for.
function buildRecommendation(event, override = {}) {
  const score = event.aiScore || 0;
  const { cashCap } = levelForScore(score);
  const aiType = suggestSponsorship(event);
  const type = override.type || aiType;
  const gives = analyzeGives(event);
  const asks = analyzeAsks(event);
  const n = event.attendees || 0;
  const askedCash = asks.cash;
  const cashOffer = type === 'In-kind Only' ? 0 : override.cash != null ? override.cash : askedCash ? Math.min(askedCash, cashCap || askedCash) : cashCap;

  const allSchemes = generatePromoSchemes(event).filter(s => s.id !== 'cash');
  const aiSchemeIds = allSchemes.filter(s => s.enabled).map(s => s.id);
  const selectedIds = override.schemeIds || aiSchemeIds;
  const schemes = allSchemes.filter(s => selectedIds.includes(s.id));
  const inKindCost = schemes.reduce((sum, s) => sum + (parseInt(s.estimatedValue.replace(/[$,]/g, ''), 10) || 0), 0);
  const cost = (type === 'Cash Only' ? 0 : inKindCost) + cashOffer;
  const reach = gives.exposure || n;
  const perPerson = reach ? cost / reach : 0;

  const c = event.criteria || {};
  const ranked = CRITERIA.map(k => ({ key: k.key, pct: (c[k.key] || 0) / k.max })).sort((a, b) => b.pct - a.pct);
  const strengths = ranked.filter(x => x.pct >= 0.7).slice(0, 2);
  const weaknesses = ranked.filter(x => x.pct < 0.6);
  const special = asks.items.filter(i => i.tag === 'Special case');
  const cashOver = askedCash > cashCap;

  const days = event.date ? Math.round((new Date(event.date + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 86400000) : null;
  const pastDate = days != null && days < 0 && (event.lifecycle === 'review' || event.lifecycle === 'waiting');
  const allExcluded = asks.items.length > 0 && special.length === asks.items.length;

  let decision;
  if (score < 40 || pastDate) decision = 'pass';
  else if (score >= 75 && gives.measurable && !cashOver && !special.length) decision = 'go';
  else decision = 'negotiate';

  const fit = score >= 75 ? 'a strong fit' : score >= 55 ? 'a reasonable fit' : score >= 40 ? 'a weak fit' : 'a poor fit';
  let headline = {
    go: 'Partner on the terms they asked for',
    negotiate: cashOver && cashCap ? `Partner, but counter the cash at $${cashCap.toLocaleString()}`
      : askedCash && !cashCap ? 'Partner with in-kind support only, no cash'
      : special.length ? 'Partner, but keep the special requests out of this offer'
      : !gives.measurable ? 'Partner only if they distribute trackable promo codes'
      : 'Partner with a lean package',
    pass: pastDate ? 'Check the date first: this event has already happened' : 'Decline, or offer a small voucher-only package',
  }[decision];
  if (decision === 'negotiate' && allExcluded) headline = 'Redirect: nothing they asked for fits a promo scheme';

  const s = [];
  s.push(`${event.title} is ${fit} for Grab (score ${score}/100)${strengths.length ? `: ${joinList(strengths.map(x => CRITERION_PLAIN[x.key].good))}` : ''}.`);
  if (weaknesses.length) s.push(`The main concern is that ${joinList(weaknesses.slice(0, 2).map(x => CRITERION_PLAIN[x.key].bad))}.`);
  if (gives.items.length || asks.items.length) {
    s.push(`They offer ${gives.items.length} deliverable${gives.items.length === 1 ? '' : 's'}${reach ? ` reaching roughly ${compact(reach)} people` : ''}, and ask for ${askedCash ? `$${askedCash.toLocaleString()} cash` : 'no cash'}${asks.items.length - (askedCash ? 1 : 0) > 0 ? ` plus ${asks.items.length - (askedCash ? 1 : 0)} in-kind item${asks.items.length - (askedCash ? 1 : 0) === 1 ? '' : 's'}` : ''}.`);
  }
  if (cashOver) s.push(cashCap
    ? `That cash ask is ${Math.round(askedCash / cashCap * 10) / 10}× the $${cashCap.toLocaleString()} Grab usually gives an event like this, so accepting it as-is would need budget-owner sign-off and sets an expensive precedent.`
    : 'At this score Grab would not normally give cash, so the cash request cannot be met as asked.');
  if (decision === 'go') s.push('Everything they ask for fits the standard scheme, so the offer can go out as requested.');
  if (decision === 'negotiate' && allExcluded) {
    s.push(`Everything they asked for (${joinList(special.map(i => lowerFirst(i.text)))}) is an operational cost that promo schemes don't cover. Rather than say no, offer promo codes and in-app support as an alternative, and pass the original requests to the team that owns them.`);
  } else if (decision === 'negotiate') {
    const terms = [];
    if (cashOffer && askedCash > cashOffer) terms.push(`counter the cash at $${cashOffer.toLocaleString()}, tied to deliverables`);
    else if (cashOffer) terms.push(`give the $${cashOffer.toLocaleString()} cash against clear deliverables`);
    else if (askedCash) terms.push('replace the cash with vouchers and in-app support');
    else terms.push('give the in-kind support they asked for');
    if (special.length) terms.push(`leave ${joinList(special.map(i => lowerFirst(i.text)))} for a separate conversation`);
    if (!gives.measurable) terms.push('ask them to hand out Grab promo codes so the results show up in our data');
    if (askedCash > cashOffer) terms.push('make up the gap with promo codes that only cost Grab when they are used');
    s.push(`The event is worth supporting, but on Grab's terms: ${joinList(terms)}.`);
  }
  if (decision === 'pass' && pastDate) s.push(`The event date (${formatLongDate(event.date)}) has already passed, so there is nothing to sponsor unless the organizer has moved the date. Ask them to confirm before spending time on an offer.`);
  else if (decision === 'pass') s.push('The return is unlikely to justify the effort. If the relationship matters, a small voucher-only package keeps the door open at low cost.');
  if (cost && reach) s.push(`Our proposed package costs about $${cost.toLocaleString()}, or roughly $${perPerson < 1 ? perPerson.toFixed(2) : perPerson.toFixed(1)} per person reached.`);

  // Counter-offer per ask
  const rides = schemes.find(x => x.id === 'grabride');
  const food = schemes.find(x => x.id === 'grabfood');
  const leftOut = id => !selectedIds.includes(id) && allSchemes.some(x => x.id === id);
  const counters = asks.items.map(it => {
    const isFood = /food/i.test(it.text) && !/vendor|partner/i.test(it.text);
    const isRide = /ride|bike/i.test(it.text) || (/voucher|promo|code/i.test(it.text) && !/food|mart/i.test(it.text));
    if (isFood && leftOut('grabfood')) return { ask: it.text, action: 'Exclude', offer: 'Left out of the selected package', why: 'Turn GrabFood back on in the deal to include it.' };
    if (isRide && leftOut('grabride')) return { ask: it.text, action: 'Exclude', offer: 'Left out of the selected package', why: 'Turn GrabRide back on in the deal to include it.' };
    if (it.tag === 'Cash') {
      if (type === 'In-kind Only' || !cashCap) return { ask: it.text, action: 'Replace', offer: 'Vouchers and in-app visibility instead of cash', why: 'Cash is not justified at this score; promo codes cost Grab only when used.' };
      if (askedCash > cashCap) return { ask: it.text, action: 'Counter', offer: `$${cashCap.toLocaleString()}, paid after the event against agreed deliverables`, why: `Grab's usual cash limit for an event like this. Top up with promo codes instead of more cash.` };
      return { ask: it.text, action: 'Accept', offer: `$${askedCash.toLocaleString()}, paid against deliverables`, why: `Within Grab's usual $${cashCap.toLocaleString()} cash limit for an event like this.` };
    }
    if (it.tag === 'Special case') return { ask: it.text, action: 'Exclude', offer: 'Not part of this offer', why: it.tip || it.note };
    if (/food|mart|credit/i.test(it.text)) {
      if (food && /food/i.test(it.text)) return { ask: it.text, action: 'Accept', offer: `GrabFood ${lowerFirst(food.description)} (${food.details.split(' · ')[0]})`, why: 'Limit to new users or first orders.' };
      return { ask: it.text, action: 'Accept', offer: `A capped batch of ${/mart/i.test(it.text) ? 'GrabMart' : 'GrabFood'} vouchers${n ? ` (about ${Math.max(20, Math.round(n * 0.4)).toLocaleString()} codes)` : ''}`, why: 'Low cost; limit to first orders so it brings in new users.' };
    }
    if (rides && /ride|bike|voucher|promo|code/i.test(it.text)) return { ask: it.text, action: 'Accept', offer: `GrabRide ${lowerFirst(rides.description)} (${rides.details.split(' · ').pop()})`, why: 'Grab only pays when a code is redeemed.' };
    return { ask: it.text, action: 'Accept', offer: 'As requested', why: 'Low cost and within the standard schemes.' };
  });

  // Conditions to secure in return
  const secure = [];
  if (!gives.measurable) secure.push('Promo codes handed to every attendee (without this, we cannot measure the return)');
  gives.items.forEach(g => { if (g.tip) secure.push(g.tip); });
  secure.push('A short post-event report: photos, attendance, social reach and code redemptions');
  if (!gives.items.some(g => g.tag === 'Activation') && n >= 300) secure.push('A booth or sign-up desk so the team can onboard new users on site');

  // Risks to check
  const risks = [];
  if (days != null && days < 0) risks.push('The event date has already passed. Confirm whether the proposal is still relevant.');
  else if (days != null && days < 21) risks.push(`The event is only ${days} days away. Promo codes and in-app assets usually need 7+ days to set up.`);
  if (gives.items.some(g => g.tag === 'Digital')) risks.push('Social reach is self-reported. Ask for recent post insights before counting on it.');
  if (cashOffer && event.eventBudget) {
    const low = parseInt((event.eventBudget.match(/\$([\d,]+)/) || [])[1]?.replace(/,/g, '') || '0', 10);
    if (low && cashOffer / low < 0.5) risks.push(`Their budget is ${event.eventBudget}. Our cash covers only part of it, so ask who else is sponsoring and whether the event still runs without the full amount.`);
  }
  if (special.length) {
    const reasons = [...new Set(special.map(i => i.note))];
    risks.push(`${joinList(special.map(i => i.text))} ${special.length === 1 ? 'needs' : 'need'} approval outside promo schemes. ${reasons.join(' ')}`);
  }
  if (!risks.length) risks.push('No major risks found. Double-check the dates and venue against the proposal document.');

  // Plain reasons behind each AI suggestion, shown when the admin taps on it.
  const money = v => `$${v.toLocaleString()}`;
  const why = { decision: [], type: [], cash: [] };
  why.decision.push(`AI score ${score}/100, which makes it ${fit} for Grab.`);
  if (strengths.length) why.decision.push(`Strong: ${joinList(strengths.map(x => CRITERION_PLAIN[x.key].good))}.`);
  if (weaknesses.length) why.decision.push(`Weak: ${joinList(weaknesses.slice(0, 2).map(x => CRITERION_PLAIN[x.key].bad))}.`);
  if (decision === 'pass') {
    if (pastDate) why.decision.push(`The event date (${formatLongDate(event.date)}) has already passed.`);
    if (score < 40) why.decision.push('Scores under 40 rarely return enough to justify a package.');
  } else if (decision === 'go') {
    why.decision.push('Results can be tracked, the cash ask is within the usual limit and there are no special requests, so the offer can go out as asked.');
  } else {
    if (score < 75) why.decision.push('Below 75, the AI only recommends a full yes when the terms are adjusted.');
    if (cashOver) why.decision.push(cashCap ? `They ask ${money(askedCash)} cash, above the usual ${money(cashCap)} limit at this score.` : `They ask ${money(askedCash)} cash, but Grab doesn't normally give cash at this score.`);
    if (special.length) why.decision.push(`${joinList(special.map(i => i.text))} ${special.length === 1 ? 'is' : 'are'} outside the promo schemes.`);
    if (!gives.measurable) why.decision.push("They don't offer anything trackable (codes or sign-ups), so the return can't be measured.");
  }

  why.type.push(askedCash ? `They ask for ${money(askedCash)} cash.` : /cash/i.test(event.sponsorshipType || '') ? `They selected "${event.sponsorshipType}" on the form.` : "They didn't ask for cash.");
  why.type.push(cashCap ? `At a score of ${score}, Grab usually gives up to ${money(cashCap)} cash.` : `At a score of ${score} (under 55), Grab doesn't normally give cash.`);
  why.type.push(aiType === 'In-kind + Cash'
    ? 'So the AI pairs a capped cash amount with promo codes, which only cost Grab when used.'
    : 'So the AI suggests promo codes and in-app support only. They cost Grab only when used.');

  why.cash.push(askedCash ? `They asked for ${money(askedCash)}.` : 'They did not name an amount, so the AI uses the usual limit.');
  if (cashCap) why.cash.push(`Grab's usual cash limit for a score of ${score} is ${money(cashCap)}.`);
  if (askedCash && cashCap && askedCash > cashCap) why.cash.push(`The AI counters at ${money(cashCap)} and makes up the gap with promo codes.`);
  else if (askedCash && cashCap) why.cash.push('Their ask is within the limit, so the AI accepts it as is.');
  why.cash.push('Paid after the event against agreed deliverables, so Grab only pays for what is delivered.');

  return { allSchemes, aiSchemeIds, selectedIds, decision, headline, summary: s.join(' '), cashCap, type, aiType, cashOffer, askedCash, cost, reach, perPerson, schemes, counters, secure: [...new Set(secure)].slice(0, 6), risks, why };
}

// The deal from AI Analysis as offer line items: cash (if any) plus the selected promo schemes.
function dealPackage(r) {
  const cash = r.type !== 'In-kind Only' && r.cashOffer > 0
    ? [{ id: 'cash', service: 'Cash Sponsorship', description: `$${r.cashOffer.toLocaleString()} cash contribution`, details: 'Paid after the event against agreed deliverables', estimatedValue: `$${r.cashOffer.toLocaleString()}`, color: '#0EA5E9', enabled: true }]
    : [];
  return [...cash, ...(r.type === 'Cash Only' ? [] : r.schemes.map(sc => ({ ...sc, enabled: true })))];
}

const DECISION_STYLE = {
  go: { label: 'Recommend: partner', box: 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-white', pill: 'bg-emerald-600 text-white' },
  negotiate: { label: 'Recommend: negotiate', box: 'border-amber-200 bg-gradient-to-br from-amber-50 to-white', pill: 'bg-amber-500 text-white' },
  pass: { label: 'Recommend: decline', box: 'border-rose-200 bg-gradient-to-br from-rose-50 to-white', pill: 'bg-rose-600 text-white' },
};

const ACTION_STYLE = {
  Accept: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Counter: 'bg-amber-50 text-amber-800 border-amber-200',
  Replace: 'bg-sky-50 text-sky-700 border-sky-200',
  Exclude: 'bg-rose-50 text-rose-700 border-rose-200',
};

// AI Analysis tab: the decision first, then the deal, the negotiation and the risks.
function OfferAnalysis({ event }) {
  const r = buildRecommendation(event);
  const d = DECISION_STYLE[r.decision];
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 800);
    return () => clearTimeout(t);
  }, []);

  if (!ready) {
    return (
      <div className="p-4 sm:p-5 space-y-3" aria-busy="true">
        <p className="flex items-center gap-1.5 text-xs text-violet-600 m-0"><SparkleIcon className="animate-pulse" /> Reviewing the proposal and drafting a recommendation…</p>
        {[0.6, 1, 0.95, 0.8].map((w, i) => <div key={i} className="h-3.5 rounded bg-gray-100 animate-pulse" style={{ width: `${w * 100}%` }} />)}
      </div>
    );
  }

  const fmtMoney = v => `$${Math.round(v).toLocaleString()}`;
  const stats = [
    { label: 'Asked for', value: r.askedCash ? fmtMoney(r.askedCash) : 'No cash', sub: r.askedCash ? 'in cash' : 'in-kind only' },
    { label: 'We offer', value: r.cashOffer ? fmtMoney(r.cashOffer) : 'No cash', sub: `+ ${fmtMoney(r.cost - r.cashOffer)} in promo value` },
    { label: 'Total cost to Grab', value: fmtMoney(r.cost), sub: 'estimated, if codes are fully used' },
    { label: 'Cost per person reached', value: r.reach ? `$${r.perPerson < 1 ? r.perPerson.toFixed(2) : r.perPerson.toFixed(1)}` : '—', sub: r.reach ? `${compact(r.reach)} people on site + online` : 'reach unknown' },
  ];

  return (
    <div className="p-4 sm:p-5 space-y-4 animate-fade-in">
      {/* Recommendation */}
      <div className={`rounded-xl border p-4 sm:p-5 ${d.box}`}>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${d.pill}`}>{d.label}</span>
          <AiWhy reasons={r.why.decision}><span className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-600"><SparkleIcon /> AI recommendation</span></AiWhy>
        </div>
        <h3 className="text-lg font-extrabold text-gray-900 m-0 mb-2">{r.headline}</h3>
        <p className="text-sm text-gray-700 leading-relaxed m-0">{r.summary}</p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-4">
          {stats.map(x => (
            <div key={x.label} className="bg-white/80 border border-white rounded-lg px-3 py-2.5 shadow-sm">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide m-0">{x.label}</p>
              <p className="text-base font-extrabold text-gray-900 m-0 mt-0.5">{x.value}</p>
              <p className="text-[11px] text-gray-500 m-0">{x.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended deal (read-only; adjusted in the offer draft) */}
      <RecommendedDeal r={r} />

      {/* Negotiation plan */}
      {r.counters.length > 0 && (
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60">
            <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">Negotiation plan</p>
            <p className="text-[11px] text-gray-500 m-0 mt-0.5">How to answer each thing they asked for</p>
          </div>
          <div className="divide-y divide-gray-100">
            {r.counters.map((c, i) => (
              <div key={i} className="grid sm:grid-cols-[minmax(0,0.9fr)_76px_minmax(0,1.4fr)] gap-x-4 gap-y-1 px-4 py-3 items-start">
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold m-0">They asked</p>
                  <p className="text-sm font-semibold text-gray-900 m-0">{c.ask}</p>
                </div>
                <span className={`self-center justify-self-start sm:justify-self-center w-[68px] text-center text-[11px] font-bold px-2 py-0.5 rounded-md border ${ACTION_STYLE[c.action]}`}>{c.action}</span>
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold m-0">We respond</p>
                  <p className="text-sm text-gray-900 m-0">{c.offer}</p>
                  <p className="text-xs text-gray-500 m-0 mt-0.5">{c.why}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Secure / Risks */}
      <div className="grid md:grid-cols-2 gap-3 items-start">
        <div className="border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0 mb-1">Ask for in return</p>
          <p className="text-[11px] text-gray-500 m-0 mb-2.5">Conditions to put in the offer so Grab gets full value</p>
          <ul className="list-none p-0 m-0 space-y-2">
            {r.secure.map((x, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-700">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00B14F" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 mt-1"><path d="M20 6L9 17l-5-5" /></svg>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0 mb-1">Risks to check</p>
          <p className="text-[11px] text-gray-500 m-0 mb-2.5">Verify these with the organizer before sending an offer</p>
          <ul className="list-none p-0 m-0 space-y-2">
            {r.risks.map((x, i) => (
              <li key={i} className="flex gap-2 text-sm text-gray-700">
                <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">!</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// Read-only view of the AI's recommended deal. Editing happens in the offer draft.
function RecommendedDeal({ r }) {
  const lines = dealPackage(r);
  const skipped = r.allSchemes.filter(sc => !r.aiSchemeIds.includes(sc.id));
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
        <div>
          <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">Recommended deal</p>
          <p className="text-[11px] text-gray-500 m-0 mt-0.5">{r.cashCap ? `Usual cash limit for an event like this: $${r.cashCap.toLocaleString()}` : 'No cash at this score'} · you can adjust it when drafting the offer</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-gray-500">Sponsorship type</span>
          <span className="text-sm font-bold text-gray-900">{r.aiType}</span>
          <AiWhy reasons={r.why.type} align="right"><span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 text-violet-600"><SparkleIcon /> AI suggested</span></AiWhy>
        </div>
      </div>
      <ul className="list-none p-0 m-0 divide-y divide-gray-100">
        {lines.map(sc => (
          <li key={sc.id} className="flex items-start justify-between gap-4 px-4 py-2.5">
            <div className="min-w-0 flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: sc.color }} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 m-0">
                  {sc.reason || sc.id === 'cash'
                    ? <AiWhy reasons={sc.id === 'cash' ? r.why.cash : sc.reason} title={`Why ${sc.service}`}>{sc.service}</AiWhy>
                    : sc.service}
                </p>
                <p className="text-xs text-gray-500 m-0">{sc.description}{sc.details ? ` · ${sc.details}` : ''}</p>
              </div>
            </div>
            <span className="text-sm font-bold text-gray-900 shrink-0">{sc.estimatedValue}</span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-4 px-4 py-2.5 bg-gray-50/60">
          <p className="text-sm font-bold text-gray-900 m-0">Estimated total</p>
          <span className="text-base font-extrabold text-[#00875A]">${r.cost.toLocaleString()}</span>
        </li>
      </ul>
      {skipped.length > 0 && (
        <p className="text-[11px] text-gray-500 px-4 py-2 m-0 border-t border-gray-100">
          Not recommended: {skipped.map(sc => sc.service).join(', ')}. You can still add {skipped.length === 1 ? 'it' : 'them'} in the offer draft.
        </p>
      )}
    </div>
  );
}

// Plain, factual summary of the application: what the event is, who runs it, when/where, size, budget,
// and what they offer and ask for. No scoring or judgement here; analysis lives further down.
function aiEventSummary(event) {
  const parts = [];
  const who = event.organizer || 'The organizer';
  if (event.description) parts.push(`${who} is applying for a Grab partnership for ${event.title}. ${event.description.replace(/\.?$/, '.')}`);
  else parts.push(`${who} is applying for a Grab partnership for ${event.title}.`);
  const when = [event.date && `on ${formatLongDate(event.date)}`, event.location && `at ${event.location}`].filter(Boolean).join(' ');
  if (when || event.attendees) {
    parts.push(`The event takes place ${when || 'on a date to be confirmed'}${event.attendees ? ` and expects around ${event.attendees.toLocaleString()} attendees` : ''}${event.targetAudience ? `, mainly ${lowerFirst(event.targetAudience)}` : ''}.`);
  }
  if (event.eventBudget) parts.push(`The organizer states an overall event budget of ${event.eventBudget.replace(/\s*-\s*/, ' to ')}${event.sponsorshipType ? ` and is looking for ${event.sponsorshipType.toLowerCase()} sponsorship` : ''}.`);
  if (event.contactName) parts.push(`The main contact is ${event.contactName}${event.contactPhone ? ` (${event.contactPhone})` : ''}.`);
  return parts.join(' ');
}

// Overview: what the organizer submitted, summarized in plain words. No scoring or judgement here;
// that lives in the AI Analysis tab.
function ApplicationSummary({ event }) {
  const submitted = formatDateTime(event.submittedDate);
  const groups = [
    { title: 'Event details', rows: [
      { label: 'Event', value: event.title },
      { label: 'Date', value: event.date && formatDate(event.date) },
      { label: 'Location', value: event.location },
      { label: 'Expected attendees', value: event.attendees && event.attendees.toLocaleString() },
      { label: 'Target audience', value: event.targetAudience },
      { label: 'Stated budget', value: event.eventBudget },
    ] },
    { title: 'Contact', rows: [
      { label: 'Organization', value: event.organizer },
      { label: 'Contact person', value: event.contactName },
      { label: 'Phone', value: event.contactPhone, href: event.contactPhone && `tel:${event.contactPhone.replace(/\s+/g, '')}` },
      { label: 'Email', value: event.contactEmail, href: event.contactEmail && `mailto:${event.contactEmail}` },
      { label: 'Submitted', value: [event.receivedAgo, submitted].filter(Boolean).join(' · ') },
    ] },
  ];
  const hasDetail = event.description || event.date || event.location || event.attendees;

  return (
    <div className="border border-gray-200 rounded-grab-md bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 bg-gray-50/60">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">Application summary</p>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 text-violet-600">
            <SparkleIcon /> AI summarized
          </span>
        </div>
        <span className="text-[11px] text-gray-400">From the uploaded proposal</span>
      </div>

      <div className="p-4 space-y-4">
        {hasDetail ? (
          <p className="text-sm text-gray-700 leading-relaxed m-0">{aiEventSummary(event)}</p>
        ) : (
          <p className="text-sm text-gray-500 m-0">No event details extracted yet. Open the proposal document below to review it.</p>
        )}

        <div className="grid md:grid-cols-2 gap-3">
          {groups.map(g => (
            <div key={g.title} className="border border-gray-100 rounded-lg overflow-hidden">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide m-0 px-3.5 py-2 bg-gray-50/70 border-b border-gray-100">{g.title}</p>
              <dl className="m-0 divide-y divide-gray-100">
                {g.rows.map(r => (
                  <div key={r.label} className="flex items-baseline gap-3 px-3.5 py-2">
                    <dt className="w-36 shrink-0 text-xs text-gray-500">{r.label}</dt>
                    <dd className="m-0 min-w-0 text-sm font-semibold text-gray-900 break-words">
                      {!r.value ? <span className="font-normal text-gray-400">—</span>
                        : r.href ? <a href={r.href} className="text-gray-900 hover:text-[#00875A] no-underline">{r.value}</a>
                        : r.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        {(event.whatYouOffer || event.whatGrabGets) && (
          <div className="grid md:grid-cols-2 gap-3">
            {[
              { title: 'What they offer Grab', text: event.whatYouOffer },
              { title: 'What they ask from Grab', text: event.whatGrabGets },
            ].map(x => (
              <div key={x.title} className="border border-gray-100 rounded-lg px-3.5 py-3">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide m-0 mb-1.5">{x.title}</p>
                {x.text ? (
                  <ul className="m-0 pl-4 list-disc text-sm text-gray-700 space-y-0.5">
                    {splitItems(x.text).map((it, i) => <li key={i}>{it}</li>)}
                  </ul>
                ) : <p className="text-sm text-gray-400 m-0">Not specified</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Splits "a, b, $10,000 funding and c" into items without breaking numbers like $10,000.
function splitItems(text = '') {
  return text.split(/,(?!\d{3})|;|\s+and\s+/i).map(s => s.trim()).filter(Boolean)
    .map(s => s[0].toUpperCase() + s.slice(1));
}

function reachNumber(text) {
  const m = text.match(/(\d+(?:\.\d+)?)\s*([KkMm])?\b/);
  if (!m) return 0;
  return Number(m[1]) * (/k/i.test(m[2] || '') ? 1000 : /m/i.test(m[2] || '') ? 1e6 : 1);
}

function compact(n) {
  return n >= 1000 ? `${Math.round(n / 100) / 10}K`.replace('.0K', 'K') : n.toLocaleString();
}

// Rule-based stand-in for the AI read of "what Grab receives": tag each deliverable, explain its value
// and suggest how to get the most out of it.
function analyzeGives(event) {
  const n = event.attendees || 0;
  const crowd = n ? `about ${n.toLocaleString()} attendees` : 'everyone on site';
  let online = 0;
  const items = splitItems(event.whatYouOffer).map(text => {
    if (/promo code|code|voucher/i.test(text)) return { text, tag: 'Measurable',
      note: `Gives Grab a direct way to count results. Each redemption is a real ride, order or new sign-up we can report on${n ? `, potentially across all ${n.toLocaleString()} attendees` : ''}.`,
      tip: 'Use a unique code per event so redemptions can be tracked separately.' };
    if (/social|reach|follower|linkedin|campaign|post|app feature/i.test(text)) {
      const r = reachNumber(text);
      online += r;
      return { text, tag: 'Digital',
        note: r ? `Extends the brand to roughly ${compact(r)} people online, about ${n ? Math.round(r / n) : '?'}× the on-site crowd, before and after the event.` : 'Extends the brand online beyond the people at the venue, before and after the event.',
        tip: 'Ask for the post schedule and past engagement numbers to confirm the reach.' };
    }
    if (/booth|demo|stall|ambassador|workshop|onboarding/i.test(text)) return { text, tag: 'Activation',
      note: `Face-to-face space to demo the app, hand out codes and sign up new users from ${crowd}. Usually the highest-converting deliverable.`,
      tip: 'Confirm booth size and position; near the entrance or food area performs best.' };
    if (/\bmc\b|mention|speaker|talk/i.test(text)) return { text, tag: 'Stage',
      note: 'Spoken callouts during the program keep Grab top of mind, especially when tied to a promo code or ride offer.',
      tip: 'Provide a short script with the promo code so every mention drives action.' };
    if (/stage|banner|logo|branding|jersey|signage|photo|material/i.test(text)) return { text, tag: 'Branding',
      note: `Grab logo seen by ${crowd} throughout the event, and in photos and videos shared afterwards.`,
      tip: 'Ask for logo size and placement mock-ups before approving.' };
    return { text, tag: 'Other', note: 'The value of this item is not clear from the proposal.', tip: 'Ask the organizer to describe the exact deliverable.' };
  });

  const tags = [...new Set(items.map(i => i.tag))];
  const measurable = tags.includes('Measurable');
  const exposure = n + online;
  const summary = items.length
    ? `The organizer offers ${items.length} deliverable${items.length > 1 ? 's' : ''} across ${joinList(tags.map(t => t.toLowerCase()))}${exposure ? `, with an estimated total exposure of about ${compact(exposure)} people (${n ? `${n.toLocaleString()} on site` : ''}${n && online ? ' + ' : ''}${online ? `${compact(online)} online` : ''})` : ''}. ${
        measurable ? 'Because it includes trackable codes, Grab can measure the real return after the event.' : 'Nothing in the package is trackable yet, so ask for promo codes or a sign-up target to measure the return.'}`
    : 'The organizer did not list what Grab gets in return.';
  return { items, summary, good: measurable, exposure, measurable };
}

// Same for "what the organizer asks for": flag what fits the standard schemes, what needs approval, and why.
function analyzeAsks(event) {
  const { cashCap } = levelForScore(event.aiScore);
  const cash = requestedCash(event);
  const n = event.attendees || 0;
  const items = splitItems(event.whatGrabGets).map(text => {
    if (/\$|fund|cash/i.test(text)) {
      const over = cash > cashCap;
      return { text, tag: 'Cash', ok: !over,
        note: over
          ? (cashCap ? `This is ${Math.round(cash / cashCap * 10) / 10}× Grab's usual $${cashCap.toLocaleString()} cash limit for an event like this. Anything above it needs budget-owner approval.` : 'At this score Grab would not normally give cash, so any amount needs budget-owner approval.')
          : `Within Grab's usual $${cashCap.toLocaleString()} cash limit, so no extra approval is needed.`,
        tip: over && cashCap ? `Offer $${cashCap.toLocaleString()} tied to deliverables, and top up with vouchers instead of more cash.` : null };
    }
    const special = SPECIAL_CASE_RULES.find(r => r.match.test(text));
    if (special) return { text, tag: 'Special case', ok: false, note: special.why, tip: special.suggestion };
    if (/ride|bike|voucher|promo|code/i.test(text) && !/food|mart/i.test(text)) return { text, tag: 'In-kind', ok: true,
      note: `Covered by the GrabRide promo scheme. Grab only pays when a code is redeemed, so cost scales with real usage${n ? ` from up to ${n.toLocaleString()} attendees` : ''}.`,
      tip: 'Cap the number of codes or the discount per ride to control spend.' };
    if (/food|mart|credit/i.test(text)) return { text, tag: 'In-kind', ok: true,
      note: 'Covered by the GrabFood / GrabMart promo schemes. Low cost to Grab and a good way to drive first orders.',
      tip: 'Limit credits to new users or first orders for the best return.' };
    return { text, tag: 'In-kind', ok: true, note: 'Low-cost support that fits the standard schemes.', tip: null };
  });

  const flagged = items.filter(i => !i.ok).length;
  const inKind = items.length - (cash ? 1 : 0);
  const summary = items.length
    ? `The organizer asks for ${cash ? `$${cash.toLocaleString()} in cash plus ` : ''}${inKind} in-kind item${inKind === 1 ? '' : 's'}. ${
        flagged
          ? `${joinList(items.filter(i => !i.ok).map(i => lowerFirst(i.text)))} ${flagged === 1 ? 'goes' : 'go'} beyond the standard schemes and need${flagged === 1 ? 's' : ''} approval; the rest can be offered as is.`
          : 'Everything fits within the standard schemes, so the offer can be sent without extra approval.'}`
    : 'The organizer did not list what they need from Grab.';
  return { items, summary, good: flagged === 0, flagged, cash, cashCap };
}

// Tap an AI suggestion to see why the AI made it.
function AiWhy({ title = 'Why the AI suggests this', reasons, children, placement = 'bottom', align = 'left', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent('aiwhy-open', { detail: ref.current }));
    const other = e => { if (e.detail !== ref.current) setOpen(false); };
    window.addEventListener('aiwhy-open', other);
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { window.removeEventListener('aiwhy-open', other); document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const list = (Array.isArray(reasons) ? reasons : [reasons]).filter(Boolean);
  return (
    <span ref={ref} className={`relative inline-flex ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); }}
        className="inline-flex items-center gap-1 bg-transparent border-none p-0 cursor-pointer text-left group"
      >
        {children}
        <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] font-bold leading-none shrink-0 transition-colors ${open ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-600 group-hover:bg-violet-200'}`}>?</span>
      </button>
      {open && (
        <span
          role="dialog"
          onClick={e => e.stopPropagation()}
          className={`absolute z-50 w-72 max-w-[80vw] bg-white border border-violet-200 rounded-xl shadow-xl shadow-violet-900/10 p-3.5 text-left animate-fade-in cursor-default
            ${placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'} ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-violet-600 uppercase tracking-wide mb-2"><SparkleIcon /> {title}</span>
          <span className="flex flex-col gap-1.5">
            {list.map((r, i) => (
              <span key={i} className="flex gap-2 text-xs text-gray-700 leading-relaxed normal-case tracking-normal font-normal">
                <span className="w-1 h-1 rounded-full bg-violet-400 mt-1.5 shrink-0" />
                <span>{r}</span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}

function SparkleIcon({ className = '' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
    </svg>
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

function AskMoreForm({ event, onCancel, onSend, embedded = false }) {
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
    <div className={embedded ? 'bg-white border border-gray-200 rounded-2xl p-4 sm:p-5' : 'bg-white border border-gray-200 rounded-grab-lg p-5 sm:p-8'}>
      <div className={`flex items-center gap-3 mb-5 ${embedded ? 'hidden' : ''}`}>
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

  return { companyBrief, offerBrief, strengths, concerns };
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

  const duration = score >= 75
    ? 'Campaign runs from 2 weeks before to 2 weeks after the event'
    : 'Campaign runs from 1 week before to 1 week after the event';
  const nextSteps = [
    'Accept the offer in the portal (or request changes in the Discussion tab)',
    'Grab sends the partnership agreement within 3 working days',
    'Share final event materials for logo and branding approval',
    'Receive promo codes and in-app assets 7 days before the event',
  ];

  return { grabProvides, organizerProvides, duration, nextSteps, specialCases: detectSpecialCases(event) };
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
function esc(s = '') {
  return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

// Organizer-facing offer letter (HTML for the rich-text editor), in plain, warm language.
function buildOfferLetter(event, summary, schemes = []) {
  const n = event.attendees || 0;
  const enabled = schemes.filter(s => s.enabled);
  const value = enabled.reduce((sum, s) => sum + (parseInt(s.estimatedValue.replace(/[$,]/g, '')) || 0), 0);
  const c = event.criteria || {};
  const name = esc(event.contactName || event.organizer || 'there');
  const when = [event.date && `on ${formatLongDate(event.date)}`, event.location && `at ${esc(event.location)}`].filter(Boolean).join(' ');

  const why = [];
  if ((c.audienceFit || 0) / 30 >= 0.7 && event.targetAudience) why.push(`Your audience of ${esc(lowerFirst(event.targetAudience))} matches the people who use Grab every day for rides, food and deliveries, which makes this a natural fit for us.`);
  if (n) why.push(`With around <strong>${n.toLocaleString()} attendees</strong> travelling to and from the venue, there is a real opportunity to make getting there easier and more affordable for your guests.`);
  if (event.whatYouOffer) why.push(`We also appreciate the visibility you have offered, including ${esc(lowerFirst(event.whatYouOffer))}.`);
  if (!why.length) why.push('Your event brings together a community we are keen to reach, and we believe a partnership can create real value for your attendees.');

  const pkg = enabled.length
    ? `<ul>${enabled.map(s => `<li><strong>${esc(s.service)}</strong>: ${esc(s.description)}${s.details ? ` <em>(${esc(s.details)})</em>` : ''}</li>`).join('')}</ul>
<p>Together, this package has an estimated value of <strong>$${value.toLocaleString()}</strong>. Promo codes and in-app assets are shared with you ahead of the event so you can include them in your own communications.</p>`
    : `<ul>${summary.grabProvides.map(g => `<li>${esc(g)}</li>`).join('')}</ul>`;

  const asks = summary.organizerProvides.length
    ? `<h3>What we ask in return</h3>
<p>To make the partnership work well for both sides, we would ask you to help us with the following:</p>
<ul>${summary.organizerProvides.map(o => `<li>${esc(o)}</li>`).join('')}</ul>
<p>Our team will share brand guidelines and logo files once the offer is accepted, and we are happy to review artwork before it goes to print.</p>`
    : '';

  const special = summary.specialCases.length
    ? `<h3>About your other requests</h3>
<p>Some items in your proposal, such as ${esc(joinList(summary.specialCases.slice(0, 2).map(sc => lowerFirst(sc.title.replace(/ requested$/i, '')))))}, fall outside our standard partnership schemes. These are not included in this offer, but we have passed them to the relevant team and will come back to you separately.</p>`
    : '';

  return `<p>Dear ${name},</p>
<p>Thank you for inviting Grab to be part of <strong>${esc(event.title)}</strong>${when ? `, taking place ${when}` : ''}. Our partnerships team has reviewed your proposal and supporting documents, and we are pleased to offer you a <strong>partnership</strong> for the event.</p>
<h3>Why we want to support your event</h3>
<p>${why.join(' ')}</p>
<h3>What Grab will provide</h3>
${pkg}
${asks}
${special}
<h3>Timeline and next steps</h3>
<p>${esc(summary.duration)}. Once you accept this offer in the portal, here is what happens next:</p>
<ol>${summary.nextSteps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
<blockquote>If you would like to adjust anything in this offer, reply in the Discussion tab and we will work through it with you.</blockquote>
<p>We are excited about the chance to work together and help make ${esc(event.title)} a great experience for everyone who attends.</p>
<p>Warm regards,<br><strong>Grab Partnerships Team</strong><br>Grab Cambodia</p>`;
}

function buildManualLetter(event) {
  const name = esc(event.contactName || event.organizer || 'there');
  return `<p>Dear ${name},</p>
<p>Thank you for submitting your partnership proposal for <strong>${esc(event.title)}</strong>. After careful review, we are pleased to offer you a <strong>partnership</strong> for the event.</p>
<h3>What Grab will provide</h3>
<ul><li></li></ul>
<h3>What we ask in return</h3>
<ul><li></li></ul>
<h3>Next steps</h3>
<p></p>
<p>Warm regards,<br><strong>Grab Partnerships Team</strong></p>`;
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
    const rec = buildRecommendation(event);
    return { summary: generated, schemes: dealPackage(rec), recommendation: rec.summary, type: rec.aiType, schemeIds: rec.aiSchemeIds, why: rec.why };
  });
  const [summary, setSummary] = useState(aiDraft.summary);
  // The package starts from the AI's recommended deal; the admin adjusts it here, not in AI Analysis.
  const [pkg, setPkg] = useState({ type: aiDraft.type, schemeIds: aiDraft.schemeIds, cash: null }); // cash null = AI amount
  const deal = buildRecommendation(event, pkg);
  const dealType = pkg.type;
  const schemeIds = pkg.schemeIds;
  const promoSchemes = dealPackage(deal);
  const pkgKey = list => list.map(x => x.id + x.estimatedValue).join();

  const [aiLetter] = useState(() => buildOfferLetter(event, aiDraft.summary, aiDraft.schemes));
  const [letter, setLetter] = useState(aiLetter);
  const [letterKey, setLetterKey] = useState(0);
  // Last letter the AI wrote. While the admin hasn't touched the letter, package changes rewrite it automatically.
  const [generatedLetter, setGeneratedLetter] = useState(aiLetter);
  const [letterPackage, setLetterPackage] = useState(() => pkgKey(aiDraft.schemes));
  const letterStale = pkgKey(promoSchemes) !== letterPackage;
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(false);

  const writeLetter = (list, sum = summary) => {
    const html = buildOfferLetter(event, sum, list);
    setLetter(html);
    setGeneratedLetter(html);
    setLetterKey(k => k + 1);
    setLetterPackage(pkgKey(list));
  };
  const changePackage = patch => {
    const next = { ...pkg, ...patch };
    setPkg(next);
    if (letter === generatedLetter) writeLetter(dealPackage(buildRecommendation(event, next)));
  };
  const setDealType = type => changePackage({ type });
  const toggleScheme = id => changePackage({
    schemeIds: schemeIds.includes(id) ? schemeIds.filter(x => x !== id) : deal.allSchemes.map(x => x.id).filter(x => x === id || schemeIds.includes(x)),
  });
  const setCash = value => changePackage({ cash: Math.max(0, parseInt(String(value).replace(/[^\d]/g, ''), 10) || 0) });
  const updateLetter = () => {
    if (!window.confirm('Rewrite the letter for the new package? Your edits to the letter will be replaced.')) return;
    writeLetter(promoSchemes);
  };

  const packageEdited = pkg.cash != null || dealType !== aiDraft.type || [...schemeIds].sort().join() !== [...aiDraft.schemeIds].sort().join();
  const isEdited = letter !== aiLetter || packageEdited || JSON.stringify(summary) !== JSON.stringify(aiDraft.summary);

  const updateSummary = (field, value) => setSummary(prev => ({ ...prev, [field]: value }));
  const resetToAi = () => {
    setSummary(aiDraft.summary);
    setPkg({ type: aiDraft.type, schemeIds: aiDraft.schemeIds, cash: null });
    setLetter(aiLetter);
    setGeneratedLetter(aiLetter);
    setLetterKey(k => k + 1);
    setLetterPackage(pkgKey(aiDraft.schemes));
  };

  useEffect(() => {
    const timer = setTimeout(() => setPhase('review'), 1800);
    return () => clearTimeout(timer);
  }, []);

  const totalValue = promoSchemes.reduce((sum, s) => sum + (parseInt(s.estimatedValue.replace(/[$,]/g, ''), 10) || 0), 0);

  if (phase === 'generating') {
    return (
      <div className="bg-white border border-gray-200 rounded-grab-lg p-8 sm:p-12">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center mx-auto mb-5 animate-pulse">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <h2 className="text-lg font-extrabold text-gray-900 mb-2">AI is drafting your offer…</h2>
          <p className="text-sm text-gray-400">Writing the letter from the recommended deal and the organizer's proposal</p>
          <div className="mt-6 flex items-center justify-center gap-2">
            {[0, 150, 300].map(d => <div key={d} className="w-2 h-2 rounded-full bg-[#00B14F] animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
          </div>
        </div>
      </div>
    );
  }

  const send = () => onSend({
    sponsorshipType: dealType,
    letterHtml: letter,
    grabProvides: promoSchemes.map(s => `${s.service}: ${s.description}`),
    organizerProvides: summary.organizerProvides.filter(x => x.trim()),
    schemes: promoSchemes.map(({ id, service, description, details, estimatedValue, color }) => ({ id, service, description, details, estimatedValue, color })),
    totalValue,
    notes: notes.trim(),
    duration: summary.duration,
    nextSteps: summary.nextSteps.filter(x => x.trim()),
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-grab-lg px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-grab-md bg-gradient-to-br from-[#00B14F] to-[#00875A] flex items-center justify-center shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-gray-900 m-0">AI Draft Offer</h2>
              {isEdited && <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">Edited</span>}
            </div>
            <p className="text-xs text-gray-400 m-0">Review the letter, check the terms on the right, then send to <span className="font-semibold text-gray-600">{event.contactName || event.organizer}</span></p>
          </div>
        </div>
        {isEdited && (
          <button type="button" onClick={resetToAi} className="text-xs font-semibold px-3 py-1.5 rounded-lg text-gray-500 hover:text-gray-800 bg-white border border-gray-200 hover:bg-gray-50 cursor-pointer">
            Reset to AI draft
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
        {/* Left: the letter the organizer will read */}
        <div className="bg-white border border-gray-200 rounded-grab-lg p-4 sm:p-5 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <p className="text-sm font-bold text-gray-900 m-0">Offer letter</p>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 text-violet-600"><SparkleIcon /> AI drafted</span>
          </div>
          <RichTextEditor value={letter} onChange={setLetter} resetKey={letterKey} placeholder="Write the offer letter…" minHeight={520} />
          <AiReason label="Internal: AI recommendation (not sent)">{aiDraft.recommendation}</AiReason>
        </div>

        {/* Right: structured terms + send, always in view */}
        <aside className="space-y-3 lg:sticky lg:top-20">
          <SidePanel title="Package" hint="Starts from the AI's recommended deal">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide m-0">Sponsorship type</p>
              <AiWhy reasons={aiDraft.why.type} align="right"><span className="text-[10px] font-semibold text-violet-600">✦ AI: {aiDraft.type}</span></AiWhy>
            </div>
            <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-1 rounded-lg border border-gray-200 bg-gray-50 p-0.5 mb-3">
              {SPONSORSHIP_TYPES.map(t => (
                <button key={t} type="button" onClick={() => setDealType(t)}
                  className={`px-1 py-1.5 text-[11px] font-semibold rounded-md border-none cursor-pointer whitespace-nowrap ${dealType === t ? 'bg-white text-[#00873D] shadow-sm' : 'bg-transparent text-gray-500 hover:text-gray-800'}`}>
                  {{ 'In-kind Only': 'In-kind', 'In-kind + Cash': 'In-kind + Cash', 'Cash Only': 'Cash only' }[t]}
                  {t === aiDraft.type && <span className="text-violet-500 ml-0.5" title="AI suggestion">✦</span>}
                </button>
              ))}
            </div>

            <ul className="list-none p-0 m-0 space-y-2">
              {dealType !== 'In-kind Only' && (
                <li className="flex items-start gap-2.5">
                  <span className="w-4 h-4 mt-2 rounded bg-[#00B14F] flex items-center justify-center shrink-0" title="Set by the sponsorship type">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <label htmlFor="cash-amount" className="text-sm font-semibold text-gray-900">Cash</label>
                        <AiWhy reasons={aiDraft.why.cash} title="Why this cash amount"><span className="text-[10px] font-semibold text-violet-600">✦ AI</span></AiWhy>
                      </span>
                      <div className="flex items-center w-28 border border-gray-200 rounded-lg bg-white focus-within:border-[#00B14F] focus-within:ring-1 focus-within:ring-[#00B14F]/20">
                        <span className="pl-2 text-sm text-gray-400">$</span>
                        <input
                          id="cash-amount"
                          inputMode="numeric"
                          value={deal.cashOffer ? deal.cashOffer.toLocaleString() : ''}
                          placeholder="0"
                          onChange={e => setCash(e.target.value)}
                          className="w-full min-w-0 px-1.5 py-1 text-sm font-bold text-gray-900 text-right bg-transparent border-none outline-none"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 m-0 mt-0.5 leading-snug">
                      Paid against deliverables{deal.askedCash ? ` · they asked $${deal.askedCash.toLocaleString()}` : ''}
                      {pkg.cash != null && <button type="button" onClick={() => changePackage({ cash: null })} className="ml-1 text-[11px] font-semibold text-[#00875A] bg-transparent border-none cursor-pointer p-0">Use AI amount</button>}
                    </p>
                    {deal.cashOffer > deal.cashCap && (
                      <p className="text-[11px] font-semibold text-amber-700 m-0 mt-0.5">
                        {deal.cashCap ? `Above Grab's usual $${deal.cashCap.toLocaleString()} limit. Needs budget-owner approval.` : 'Cash at this score needs budget-owner approval.'}
                      </p>
                    )}
                  </div>
                </li>
              )}
              {deal.allSchemes.map(sc => {
                const off = dealType === 'Cash Only';
                const on = !off && schemeIds.includes(sc.id);
                return (
                  <li key={sc.id} className={`flex items-start gap-2.5 ${on ? '' : 'opacity-55'}`}>
                    <button type="button" role="checkbox" aria-checked={on} aria-label={`Include ${sc.service}`} disabled={off} onClick={() => toggleScheme(sc.id)}
                      className={`w-4 h-4 mt-0.5 rounded border-2 flex items-center justify-center shrink-0 p-0 ${off ? 'cursor-not-allowed' : 'cursor-pointer'} ${on ? 'border-[#00B14F] bg-[#00B14F]' : 'border-gray-300 bg-white'}`}>
                      {on && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"><path d="M20 6L9 17l-5-5" /></svg>}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 m-0">
                        {sc.service}
                        <AiWhy reasons={sc.reason} title={aiDraft.schemeIds.includes(sc.id) ? `Why the AI picked ${sc.service}` : `Why ${sc.service} is optional`} className="ml-1 align-middle">
                          <span className={`text-[10px] font-semibold ${aiDraft.schemeIds.includes(sc.id) ? 'text-violet-600' : 'text-gray-400'}`}>{aiDraft.schemeIds.includes(sc.id) ? '✦ AI pick' : 'Optional'}</span>
                        </AiWhy>
                      </p>
                      <p className="text-[11px] text-gray-500 m-0 leading-snug">{sc.description}</p>
                    </div>
                    <span className={`text-sm font-bold shrink-0 ${on ? 'text-gray-900' : 'text-gray-400 line-through'}`}>{sc.estimatedValue}</span>
                  </li>
                );
              })}
              <li className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-xs font-bold text-gray-900">Estimated total</span>
                <span className="text-base font-extrabold text-[#00875A]">${totalValue.toLocaleString()}</span>
              </li>
            </ul>

            {letterStale && (
              <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">
                <p className="text-[11px] text-amber-800 m-0">You edited the letter, so it was not rewritten for the new package.</p>
                <button type="button" onClick={updateLetter} className="mt-1 text-[11px] font-bold text-amber-900 underline bg-transparent border-none cursor-pointer p-0">Rewrite the letter (replaces your edits)</button>
              </div>
            )}
          </SidePanel>

          {summary.specialCases.length > 0 && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-grab-lg p-4">
              <p className="text-xs font-bold text-amber-800 uppercase tracking-wide m-0 mb-2">Needs approval · not in this offer</p>
              <ul className="list-none p-0 m-0 space-y-2">
                {summary.specialCases.map((c, i) => (
                  <li key={i}>
                    <p className="text-sm font-semibold text-gray-900 m-0">{c.title}</p>
                    <p className="text-[11px] text-gray-600 m-0 leading-snug">{c.suggestion}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <SidePanel title="Terms" action={<button type="button" onClick={() => setEditing(v => !v)} className="text-[11px] font-semibold text-[#00875A] hover:text-[#00472F] bg-transparent border-none cursor-pointer p-0">{editing ? 'Done' : 'Edit'}</button>}>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide m-0 mb-1">Duration</p>
            {editing ? (
              <input type="text" value={summary.duration} onChange={e => updateSummary('duration', e.target.value)} className="w-full px-2.5 py-1.5 mb-3 rounded-lg border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#00B14F]" />
            ) : (
              <p className="text-sm text-gray-700 m-0 mb-3">{summary.duration}</p>
            )}
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide m-0 mb-1">Organizer provides</p>
            {editing ? (
              <EditableList items={summary.organizerProvides} onChange={v => updateSummary('organizerProvides', v)} placeholder="What should the organizer provide?" />
            ) : (
              <ul className="m-0 pl-4 list-disc text-sm text-gray-700 space-y-0.5">
                {summary.organizerProvides.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            )}
          </SidePanel>

          <SidePanel title="Note to organizer" hint="Optional, shown under the offer">
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Happy to jump on a call this week to finalise."
              rows={2}
              className="w-full px-2.5 py-2 rounded-lg border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-[#00B14F] resize-y"
            />
          </SidePanel>

        </aside>
      </div>

      {/* Send bar pinned to the bottom, same pattern as the review's decision bar */}
      <div className="sticky bottom-3 z-20">
        <div className="bg-white/95 backdrop-blur border border-gray-200 rounded-grab-lg shadow-lg shadow-black/5 px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold text-[#00875A] uppercase tracking-wide m-0">Ready to send</p>
            <p className="text-sm font-semibold text-gray-900 m-0 truncate">
              {dealType} · {promoSchemes.length} item{promoSchemes.length === 1 ? '' : 's'} · to {event.contactName || event.organizer}
              {letterStale && (
                <button type="button" onClick={updateLetter} className="ml-2 text-xs font-semibold text-amber-700 underline bg-transparent border-none cursor-pointer p-0">
                  Letter doesn't match the package · update
                </button>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-grab-md text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 bg-white cursor-pointer">Cancel</button>
            <button type="button" onClick={send} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-grab-md text-sm font-bold bg-[#00B14F] text-white hover:bg-[#009E47] border-none cursor-pointer whitespace-nowrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              Send offer · ${totalValue.toLocaleString()}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidePanel({ title, hint, action, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-grab-lg p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div>
          <p className="text-xs font-bold text-gray-900 uppercase tracking-wide m-0">{title}</p>
          {hint && <p className="text-[11px] text-gray-400 m-0">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// Textarea → list items, dropping bullet characters and blank lines.
function toLines(text) {
  return text.split('\n').map(l => l.replace(/^\s*[•\-*]\s*/, '').trim()).filter(Boolean);
}

function ManualProposal({ event, onCancel, onSend }) {
  const summary = generatePartnershipSummary(event);
  const [proposalText, setProposalText] = useState(() => buildManualLetter(event));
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
              <h2 className="text-base font-extrabold text-gray-900">Write Your Own Offer</h2>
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

        {/* Proposal body */}
        <div className="mb-5">
          <label className="block text-sm font-bold text-gray-900 mb-2">Offer letter</label>
          <RichTextEditor value={proposalText} onChange={setProposalText} placeholder="Write your offer to the organizer…" />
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
                letterHtml: proposalText,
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
  const offer = event.offer || {};
  const schemes = event.offer ? offer.schemes || [] : dealPackage(buildRecommendation(event));
  const grabProvides = offer.grabProvides || [];
  const total = offer.totalValue ?? schemes.reduce((sum, sc) => sum + (parseInt(String(sc.estimatedValue).replace(/[$,]/g, ''), 10) || 0), 0);
  const sentAt = getThread(event).filter(m => m.kind === 'offer').pop()?.at;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-6">
        <div className="w-14 h-14 rounded-full bg-[#00B14F]/10 flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><path d="M8 16l5 5 11-11" stroke="#00B14F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Offer Sent</h2>
        <p className="text-sm text-gray-500">{event.contactName || event.organizer} has been notified and can accept, decline or ask for changes.</p>
      </div>

      <Ticket className="mb-6 fade-slide-up">
        <TicketHeader
          variant="plain"
          status={<TicketStatus tone="submitted">Offer sent</TicketStatus>}
          title={event.title}
          subtitle={`${event.organizer} · ${event.refId}`}
        />

        <TicketSection title="Offer details">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
            <TicketField label="Sent to" value={event.contactName || event.organizer} />
            <TicketField label="Sponsorship type" value={offer.sponsorshipType || event.sponsorshipType} />
            <TicketField label="Sent" value={formatDateTime(sentAt) || 'Just now'} />
            <TicketField label="Estimated value" value={`$${total.toLocaleString()}`} />
          </div>
          {offer.duration && <p className="text-xs text-gray-500 mt-3 mb-0">{offer.duration}</p>}
        </TicketSection>

        <TicketTear />

        <TicketSection title={schemes.length ? 'Package' : 'Grab provides'}>
          {schemes.length > 0 ? (
            <ul className="list-none p-0 m-0 divide-y divide-dashed divide-gray-200">
              {schemes.map((sc, i) => (
                <li key={sc.id || i} className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
                  <div className="min-w-0 flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: sc.color || '#00B14F' }} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 m-0">{sc.service}</p>
                      <p className="text-xs text-gray-500 m-0">{sc.description}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-gray-900 shrink-0">{sc.estimatedValue}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-4 pt-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.18em]">Total</span>
                <span className="text-lg font-extrabold text-[#00875A]">${total.toLocaleString()}</span>
              </li>
            </ul>
          ) : grabProvides.length > 0 ? (
            <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1 m-0">
              {grabProvides.map((g, i) => <li key={i}>{g}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-gray-400 m-0">No package items</p>
          )}
        </TicketSection>

        <TicketTear />

        <TicketSection title="What happens next">
          <div className="flex items-center">
            <OfferStep num="1" label="Offer sent" done />
            <OfferStepLine done />
            <OfferStep num="2" label="Organizer reviews" active />
            <OfferStepLine />
            <OfferStep num="3" label="Agreement" />
          </div>
          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#00B14F]/[0.06] px-3.5 py-2.5">
            <span className="w-2 h-2 rounded-full bg-[#00B14F] animate-pulse shrink-0" />
            <p className="text-xs sm:text-sm text-[#00875A] m-0">
              <span className="font-semibold">Waiting for the organizer.</span> You'll get a notification when they respond.
            </p>
          </div>
        </TicketSection>
      </Ticket>

      <div className="flex justify-center">
        <button onClick={onBack} className="px-6 py-2.5 rounded-grab-md text-sm font-semibold bg-[#00B14F] text-white hover:bg-[#009E47] transition-colors cursor-pointer border-none">
          Back to Review Queue
        </button>
      </div>
    </div>
  );
}

function OfferStep({ num, label, done, active }) {
  return (
    <div className="flex flex-col items-center gap-1.5 w-20 sm:w-auto shrink-0">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        done ? 'bg-[#00B14F] text-white' : active ? 'bg-[#00B14F]/10 text-[#00B14F] ring-2 ring-[#00B14F]/30' : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-6" /></svg> : num}
      </div>
      <span className={`text-xs text-center leading-tight font-medium ${done || active ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
    </div>
  );
}

function OfferStepLine({ done }) {
  return <div className={`flex-1 min-w-[16px] h-px mx-1 sm:mx-2 self-start mt-[16px] ${done ? 'bg-[#00B14F]' : 'bg-[#E5E5E5]'}`} />;
}
