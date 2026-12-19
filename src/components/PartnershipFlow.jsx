import { useState, useEffect, useCallback } from 'react';

const STEPS = [
  {
    id: 'start', label: 'Start', lane: 'organizer', type: 'start',
    detail: 'The organizer begins the partnership application process through the Grab Portal.',
    color: '#0EA5E9',
  },
  {
    id: 'submit', label: 'Submit Application', sublabel: '3-step form & docs',
    lane: 'organizer', type: 'activity', gradient: 'sky',
    detail: 'Organizer fills out a 3-step form: event details, expected reach, and supporting documents (permits, past event data).',
    color: '#0EA5E9',
  },
  {
    id: 'ai-score', label: 'AI Score', sublabel: 'Auto score + brief',
    lane: 'admin', type: 'activity', gradient: 'grab',
    detail: 'The system automatically scores the proposal using AI based on past partnerships, event scale, and market fit. A brief summary is generated for the admin.',
    color: '#00B14F',
  },
  {
    id: 'admin-review', label: 'Admin Review', sublabel: 'See AI summary',
    lane: 'admin', type: 'activity', gradient: 'grab',
    detail: 'Grab admin reviews the AI-generated score and summary. They can inspect all submitted documents and the scoring breakdown.',
    color: '#00B14F',
  },
  {
    id: 'admin-decision', label: 'Admin Decision', lane: 'admin', type: 'decision',
    detail: 'Admin decides: Provide Offer (approve), open a Discussion (request more info), or Decline the application.',
    color: '#F59E0B',
    branches: [
      { label: 'Provide Offer', color: '#00B14F' },
      { label: 'Discussion', color: '#F59E0B', optional: true },
      { label: 'Decline', color: '#EF4444', optional: true },
    ],
  },
  {
    id: 'draft-offer', label: 'Draft & Send Offer', sublabel: 'AI Draft Proposal',
    lane: 'admin', type: 'activity', gradient: 'violet',
    detail: 'Admin drafts a partnership offer (AI can auto-generate a proposal draft with promo schemes and pricing). The offer is sent to the organizer.',
    color: '#8B5CF6',
  },
  {
    id: 'review-offer', label: 'Review Offer', sublabel: 'Check terms & promos',
    lane: 'organizer', type: 'activity', gradient: 'sky',
    detail: 'The organizer reviews the partnership offer, including terms, promotional schemes, pricing, and any conditions.',
    color: '#0EA5E9',
  },
  {
    id: 'org-decision', label: 'Offer OK?', lane: 'organizer', type: 'decision',
    detail: 'Organizer decides: Accept the offer, Request Changes (sends back to admin for revision), or Decline.',
    color: '#F59E0B',
    branches: [
      { label: 'Accept', color: '#00B14F' },
      { label: 'Request Changes', color: '#F59E0B', optional: true },
      { label: 'Decline', color: '#EF4444', optional: true },
    ],
  },
  {
    id: 'accepted', label: 'Partnership Accepted', lane: 'organizer', type: 'end',
    detail: 'Partnership is confirmed! Both parties proceed with the agreed terms and promotional activities.',
    color: '#00B14F',
  },
];

const BRANCH_NODES = [
  {
    id: 'respond', label: 'Respond', sublabel: 'Answer & attach',
    lane: 'organizer', type: 'activity', optional: true,
    detail: 'Organizer responds to admin questions, provides additional documents or clarifications. The application loops back to AI Score for re-evaluation.',
    color: '#F59E0B',
    after: 'admin-decision',
  },
  {
    id: 'declined-admin', label: 'Declined (Admin)', lane: 'admin', type: 'end-fail', optional: true,
    detail: 'The Grab admin declines the partnership application. The organizer receives a notification with the reasons.',
    color: '#EF4444',
    after: 'respond',
  },
  {
    id: 'declined-org', label: 'Declined (Organizer)', lane: 'organizer', type: 'end-fail', optional: true,
    detail: 'The organizer declines the partnership offer. The process ends and Grab is notified.',
    color: '#EF4444',
    after: 'org-decision',
  },
];

function getWalkSteps(full) {
  if (!full) return STEPS;
  const result = [];
  for (const step of STEPS) {
    result.push(step);
    for (const branch of BRANCH_NODES) {
      if (branch.after === step.id) result.push(branch);
    }
  }
  return result;
}

const ALL_NODES = [...STEPS, ...BRANCH_NODES];

function StepTimeline({ steps, walkStep, onStepClick }) {
  return (
    <div className="flex items-center gap-0 py-3 overflow-x-auto">
      {steps.map((step, i) => {
        const done = walkStep >= 0 && i <= walkStep;
        const current = walkStep === i;
        const isOptional = step.optional;
        return (
          <div key={step.id} className="flex items-center">
            <button
              onClick={() => onStepClick(i)}
              className="border-none cursor-pointer transition-all duration-300 flex items-center justify-center shrink-0 relative"
              title={step.label}
              style={{
                width: 32, height: 32, borderRadius: '50%',
                border: `2px ${isOptional ? 'dashed' : 'solid'} ${done ? step.color : '#DBDBDB'}`,
                background: done ? step.color : '#fff',
                color: done ? '#fff' : '#9A9A9A',
                fontWeight: 700, fontSize: 12,
                boxShadow: current ? `0 0 0 4px ${step.color}22` : 'none',
              }}
            >
              {i + 1}
            </button>
            {i < steps.length - 1 && (
              <div
                className="transition-colors duration-300"
                style={{
                  height: 2, width: 20, minWidth: 12,
                  background: walkStep >= 0 && i < walkStep ? steps[i].color : '#DBDBDB',
                  borderTop: steps[i + 1]?.optional ? '2px dashed' : 'none',
                  borderColor: walkStep >= 0 && i < walkStep ? steps[i].color : '#DBDBDB',
                  ...(steps[i + 1]?.optional ? { height: 0 } : {}),
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function DetailPanel({ nodeId, onClose }) {
  if (!nodeId) return null;
  const n = ALL_NODES.find(s => s.id === nodeId);
  if (!n) return null;
  return (
    <div className="bg-white border border-grab-neutral-200 rounded-grab-lg p-4 mt-3 shadow-grab-md max-w-xl relative animate-[fadeSlide_300ms_ease]"
      style={{ borderLeft: `4px solid ${n.color}` }}>
      <button onClick={onClose} className="absolute top-2.5 right-3 bg-transparent border-none text-grab-neutral-500 hover:text-grab-dark cursor-pointer text-lg leading-none">&times;</button>
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2 h-2 rounded-full" style={{ background: n.color }} />
        <strong className="text-sm text-grab-dark">{n.label}</strong>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-grab-neutral-500 bg-grab-neutral-100 px-2 py-0.5 rounded">
          {n.lane === 'organizer' ? 'Organizer' : 'Grab Admin'}
        </span>
      </div>
      <p className="text-sm text-grab-neutral-700 leading-relaxed">{n.detail}</p>
      {n.branches && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {n.branches.map(b => (
            <span key={b.label} className="text-[11px] font-semibold px-2.5 py-1 rounded-md border"
              style={{ borderColor: b.color, color: b.color, opacity: b.optional ? 0.65 : 1 }}>
              {b.label}{b.optional ? ' (alt)' : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function FlowSVG({ showBranches, activeNode, onNodeClick, walkStep, walkSteps }) {
  const nodeOpacity = (id) => {
    if (walkStep < 0) return 1;
    const idx = walkSteps.findIndex(s => s.id === id);
    if (idx < 0) return showBranches ? 0.25 : 0;
    return idx <= walkStep ? 1 : 0.12;
  };

  const branchNodeOpacity = (id) => {
    if (!showBranches) return 0;
    if (walkStep < 0) return 1;
    const idx = walkSteps.findIndex(s => s.id === id);
    if (idx < 0) return 0.25;
    return idx <= walkStep ? 1 : 0.12;
  };

  const branchVis = showBranches && walkStep < 0;
  const branchWalkVis = showBranches && walkStep >= 0;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox="0 0 1060 386" className="w-full h-auto block" style={{ minWidth: 720 }}
        role="img" aria-label="Grab Partnership Flow">
        <defs>
          <marker id="a-sky" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="#0EA5E9"/></marker>
          <marker id="a-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="#00B14F"/></marker>
          <marker id="a-violet" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="#8B5CF6"/></marker>
          <marker id="a-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="#F59E0B"/></marker>
          <marker id="a-red" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5z" fill="#EF4444"/></marker>
          <linearGradient id="gSky" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#0EA5E9"/><stop offset="100%" stopColor="#0284C7"/></linearGradient>
          <linearGradient id="gGrab" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#00B14F"/><stop offset="100%" stopColor="#00875A"/></linearGradient>
          <linearGradient id="gViolet" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#8B5CF6"/><stop offset="100%" stopColor="#7C3AED"/></linearGradient>
        </defs>

        {/* Swimlanes */}
        <rect x="8" y="8" width="1044" height="174" rx="14" fill="rgba(14,165,233,0.05)" stroke="rgba(14,165,233,0.18)" strokeWidth="1.2"/>
        <path d="M22 8L46 8L46 182L22 182Q8 182 8 168L8 22Q8 8 22 8Z" fill="url(#gSky)"/>
        <text x="27" y="95" fill="#FFF" fontSize="11" fontWeight="700" letterSpacing="1.5" textAnchor="middle" dominantBaseline="central" transform="rotate(-90 27 95)">ORGANIZER</text>

        <rect x="8" y="194" width="1044" height="174" rx="14" fill="rgba(0,177,79,0.05)" stroke="rgba(0,177,79,0.18)" strokeWidth="1.2"/>
        <path d="M22 194L46 194L46 368L22 368Q8 368 8 354L8 208Q8 194 22 194Z" fill="url(#gGrab)"/>
        <text x="27" y="281" fill="#FFF" fontSize="11" fontWeight="700" letterSpacing="1.5" textAnchor="middle" dominantBaseline="central" transform="rotate(-90 27 281)">GRAB ADMIN</text>

        {/* Main connectors */}
        <g opacity={nodeOpacity('submit')} className="transition-opacity duration-300">
          <line x1="88" y1="95" x2="112" y2="95" stroke="#0EA5E9" strokeWidth="1.8" markerEnd="url(#a-sky)"/>
        </g>
        <g opacity={nodeOpacity('ai-score')} className="transition-opacity duration-300">
          <line x1="168" y1="122" x2="168" y2="248" stroke="#0EA5E9" strokeWidth="1.8" markerEnd="url(#a-sky)"/>
          <rect x="112" y="176" width="80" height="18" rx="9" fill="#fff" stroke="rgba(14,165,233,0.3)" strokeWidth="1"/>
          <text x="152" y="185" fill="#0284C7" fontSize="9" fontWeight="600" textAnchor="middle" dominantBaseline="central">Under Review</text>
        </g>
        <g opacity={nodeOpacity('admin-review')} className="transition-opacity duration-300">
          <line x1="248" y1="274" x2="278" y2="274" stroke="#00B14F" strokeWidth="1.8" markerEnd="url(#a-green)"/>
        </g>
        <g opacity={nodeOpacity('admin-decision')} className="transition-opacity duration-300">
          <line x1="398" y1="274" x2="434" y2="274" stroke="#00B14F" strokeWidth="1.8" markerEnd="url(#a-green)"/>
        </g>
        <g opacity={nodeOpacity('draft-offer')} className="transition-opacity duration-300">
          <line x1="500" y1="274" x2="558" y2="274" stroke="#00B14F" strokeWidth="1.8" markerEnd="url(#a-green)"/>
          <text x="530" y="263" fill="#00875A" fontSize="9" fontWeight="700" textAnchor="middle">[Approve]</text>
        </g>
        <g opacity={nodeOpacity('review-offer')} className="transition-opacity duration-300">
          <line x1="628" y1="248" x2="628" y2="122" stroke="#8B5CF6" strokeWidth="1.8" markerEnd="url(#a-violet)"/>
          <rect x="592" y="176" width="72" height="18" rx="9" fill="#fff" stroke="rgba(139,92,246,0.3)" strokeWidth="1"/>
          <text x="628" y="185" fill="#7C3AED" fontSize="9" fontWeight="600" textAnchor="middle" dominantBaseline="central">Offer Sent</text>
        </g>
        <g opacity={nodeOpacity('org-decision')} className="transition-opacity duration-300">
          <line x1="698" y1="95" x2="728" y2="95" stroke="#8B5CF6" strokeWidth="1.8" markerEnd="url(#a-violet)"/>
        </g>
        <g opacity={nodeOpacity('accepted')} className="transition-opacity duration-300">
          <line x1="794" y1="95" x2="848" y2="95" stroke="#00B14F" strokeWidth="2" markerEnd="url(#a-green)"/>
          <text x="820" y="84" fill="#00875A" fontSize="9" fontWeight="700" textAnchor="middle">[Accept]</text>
        </g>

        {/* Optional branches — Discussion path */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('respond') : 0, pointerEvents: showBranches ? 'auto' : 'none' }}>
          <line x1="467" y1="242" x2="467" y2="122" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#a-amber)"/>
          <text x="492" y="160" fill="#D97706" fontSize="9" fontWeight="600" textAnchor="start">[Discussion]</text>
          <path d="M430 122L430 214Q430 222 422 222L347 222Q339 222 339 230L339 248" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#a-amber)"/>
          <text x="380" y="216" fill="#D97706" fontSize="9" fontWeight="600" textAnchor="middle">[Re-review]</text>
        </g>

        {/* Optional branches — Decline (admin) path */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('declined-admin') : 0, pointerEvents: showBranches ? 'auto' : 'none' }}>
          <path d="M467 306L467 324Q467 332 475 332L514 332" fill="none" stroke="#EF4444" strokeWidth="1.6" markerEnd="url(#a-red)"/>
          <text x="490" y="320" fill="#DC2626" fontSize="9" fontWeight="600" textAnchor="middle">[Decline]</text>
        </g>

        {/* Optional branches — Request Changes path */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('declined-org') : 0, pointerEvents: showBranches ? 'auto' : 'none' }}>
          <path d="M762 128L762 356Q762 364 754 364L347 364Q339 364 339 356L339 300" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#a-amber)"/>
          <text x="550" y="356" fill="#D97706" fontSize="9" fontWeight="600" textAnchor="middle">[Request Changes]</text>
        </g>

        {/* Optional branches — Decline (organizer) path */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('declined-org') : 0, pointerEvents: showBranches ? 'auto' : 'none' }}>
          <path d="M762 62L762 42Q762 34 770 34L848 34" fill="none" stroke="#EF4444" strokeWidth="1.6" markerEnd="url(#a-red)"/>
          <text x="806" y="27" fill="#DC2626" fontSize="9" fontWeight="600" textAnchor="middle">[Decline]</text>
        </g>

        {/* ===== NODES ===== */}

        {/* Start */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('start') }} onClick={() => onNodeClick('start')}>
          <circle cx="74" cy="95" r="16" fill="rgba(14,165,233,0.12)">
            {activeNode === 'start' && <animate attributeName="r" values="16;22;16" dur="2s" repeatCount="indefinite"/>}
          </circle>
          <circle cx="74" cy="95" r="7.5" fill="#0EA5E9"/>
          <text x="74" y="120" fill="#9A9A9A" fontSize="10" fontWeight="600" textAnchor="middle">Start</text>
        </g>

        {/* Submit Application */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('submit') }} onClick={() => onNodeClick('submit')}>
          <rect x="116" y="68" width="120" height="52" rx="12" fill="url(#gSky)"
            stroke={activeNode === 'submit' ? '#0284C7' : 'none'} strokeWidth={activeNode === 'submit' ? 3 : 0}/>
          <text x="176" y="88" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">Submit</text>
          <text x="176" y="102" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">Application</text>
        </g>

        {/* Respond (optional) */}
        <g className="cursor-pointer transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('respond') : 0 }} onClick={() => onNodeClick('respond')}>
          <rect x="400" y="68" width="120" height="52" rx="12" fill="#fff" stroke="#F59E0B" strokeWidth="2"
            strokeDasharray={activeNode === 'respond' ? 'none' : 'none'}/>
          <text x="460" y="88" fill="#1C1C1C" fontSize="11" fontWeight="700" textAnchor="middle">Respond</text>
          <text x="460" y="102" fill="#9A9A9A" fontSize="9" textAnchor="middle">Answer & attach docs</text>
        </g>

        {/* AI Score */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('ai-score') }} onClick={() => onNodeClick('ai-score')}>
          <rect x="116" y="248" width="132" height="52" rx="12" fill="url(#gGrab)"
            stroke={activeNode === 'ai-score' ? '#00875A' : 'none'} strokeWidth={activeNode === 'ai-score' ? 3 : 0}/>
          <text x="182" y="268" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">AI Score</text>
          <text x="182" y="282" fill="rgba(255,255,255,0.88)" fontSize="9" textAnchor="middle">Auto score + brief</text>
        </g>

        {/* Admin Review */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('admin-review') }} onClick={() => onNodeClick('admin-review')}>
          <rect x="280" y="248" width="118" height="52" rx="12" fill="url(#gGrab)"
            stroke={activeNode === 'admin-review' ? '#00875A' : 'none'} strokeWidth={activeNode === 'admin-review' ? 3 : 0}/>
          <text x="339" y="268" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">Admin Review</text>
          <text x="339" y="282" fill="rgba(255,255,255,0.88)" fontSize="9" textAnchor="middle">See AI summary</text>
        </g>

        {/* Admin Decision */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('admin-decision') }} onClick={() => onNodeClick('admin-decision')}>
          <polygon points="467,242 500,274 467,306 434,274" fill="#fff" stroke="#F59E0B" strokeWidth="2"/>
          <text x="467" y="270" fill="#D97706" fontSize="8.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">Admin</text>
          <text x="467" y="281" fill="#D97706" fontSize="8.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">Decision</text>
        </g>

        {/* Declined (admin) */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('declined-admin') : 0 }}>
          <circle cx="528" cy="332" r="9" fill="#fff" stroke="#EF4444" strokeWidth="1.8"/>
          <circle cx="528" cy="332" r="5" fill="#EF4444"/>
          <text x="544" y="332" fill="#DC2626" fontSize="10" fontWeight="700" dominantBaseline="central">Declined</text>
        </g>

        {/* Draft & Send Offer */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('draft-offer') }} onClick={() => onNodeClick('draft-offer')}>
          <rect x="560" y="248" width="132" height="52" rx="12" fill="url(#gViolet)"
            stroke={activeNode === 'draft-offer' ? '#7C3AED' : 'none'} strokeWidth={activeNode === 'draft-offer' ? 3 : 0}/>
          <text x="626" y="268" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">Draft & Send Offer</text>
          <text x="626" y="283" fill="rgba(255,255,255,0.8)" fontSize="9" textAnchor="middle">AI Draft / Write Own</text>
        </g>

        {/* Review Offer */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('review-offer') }} onClick={() => onNodeClick('review-offer')}>
          <rect x="560" y="68" width="132" height="52" rx="12" fill="url(#gSky)"
            stroke={activeNode === 'review-offer' ? '#0284C7' : 'none'} strokeWidth={activeNode === 'review-offer' ? 3 : 0}/>
          <text x="626" y="88" fill="#FFF" fontSize="11" fontWeight="700" textAnchor="middle">Review Offer</text>
          <text x="626" y="102" fill="rgba(255,255,255,0.88)" fontSize="9" textAnchor="middle">Check terms & promos</text>
        </g>

        {/* Organizer Decision */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('org-decision') }} onClick={() => onNodeClick('org-decision')}>
          <polygon points="762,62 796,95 762,128 728,95" fill="#fff" stroke="#F59E0B" strokeWidth="2"/>
          <text x="762" y="91" fill="#D97706" fontSize="8.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">Offer</text>
          <text x="762" y="102" fill="#D97706" fontSize="8.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">OK?</text>
        </g>

        {/* Declined (organizer) */}
        <g className="transition-opacity duration-300" style={{ opacity: branchVis ? 1 : branchWalkVis ? branchNodeOpacity('declined-org') : 0 }}>
          <circle cx="862" cy="34" r="9" fill="#fff" stroke="#EF4444" strokeWidth="1.8"/>
          <circle cx="862" cy="34" r="5" fill="#EF4444"/>
          <text x="878" y="34" fill="#DC2626" fontSize="10" fontWeight="700" dominantBaseline="central">Declined</text>
        </g>

        {/* Accepted */}
        <g className="cursor-pointer" style={{ opacity: nodeOpacity('accepted') }} onClick={() => onNodeClick('accepted')}>
          <circle cx="874" cy="95" r="16" fill="rgba(0,177,79,0.12)">
            {(activeNode === 'accepted' || (walkStep >= 0 && walkStep === walkSteps.length - 1)) &&
              <animate attributeName="r" values="16;22;16" dur="2s" repeatCount="indefinite"/>}
          </circle>
          <circle cx="874" cy="95" r="11" fill="#fff" stroke="#00B14F" strokeWidth="2.2"/>
          <circle cx="874" cy="95" r="7" fill="#00B14F"/>
          <text x="874" y="124" fill="#00875A" fontSize="10" fontWeight="700" textAnchor="middle">Partnership</text>
          <text x="874" y="136" fill="#00875A" fontSize="10" fontWeight="700" textAnchor="middle">Accepted</text>
        </g>
      </svg>
    </div>
  );
}

export default function PartnershipFlow({ onBack }) {
  const [showBranches, setShowBranches] = useState(true);
  const [activeNode, setActiveNode] = useState(null);
  const [walkStep, setWalkStep] = useState(-1);
  const [walkMode, setWalkMode] = useState(false);

  const handleNodeClick = useCallback((id) => {
    setActiveNode(prev => prev === id ? null : id);
  }, []);

  const walkSteps = getWalkSteps(showBranches);

  const handleWalkToggle = () => {
    if (walkMode) {
      setWalkMode(false);
      setWalkStep(-1);
      setActiveNode(null);
    } else {
      setWalkMode(true);
      setWalkStep(0);
      setActiveNode(walkSteps[0].id);
    }
  };

  const goTo = useCallback((i) => {
    const steps = getWalkSteps(showBranches);
    if (i >= 0 && i < steps.length) {
      setWalkStep(i);
      setActiveNode(steps[i].id);
    }
  }, [showBranches]);

  useEffect(() => {
    if (!walkMode) return;
    const steps = getWalkSteps(showBranches);
    const handler = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setWalkStep(prev => {
          const next = Math.min(prev + 1, steps.length - 1);
          setActiveNode(steps[next].id);
          return next;
        });
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setWalkStep(prev => {
          const next = Math.max(prev - 1, 0);
          setActiveNode(steps[next].id);
          return next;
        });
      }
      if (e.key === 'Escape') {
        setWalkMode(false);
        setWalkStep(-1);
        setActiveNode(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [walkMode, showBranches]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      {/* Header Card */}
      <div className="bg-white rounded-grab-lg border border-grab-neutral-200 shadow-grab-sm mb-4 overflow-hidden">
        {/* Top row: title + back */}
        <div className="px-5 pt-4 pb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              {onBack && (
                <button onClick={onBack} className="text-grab-neutral-500 hover:text-grab-dark bg-transparent border-none cursor-pointer p-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                </button>
              )}
              <h2 className="text-base font-bold text-grab-dark leading-tight">Partnership Flow</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider text-grab-neutral-500 bg-grab-neutral-100 px-2 py-0.5 rounded">UML Activity</span>
            </div>
            <p className="text-xs text-grab-neutral-500 ml-7">
              How partnership applications move from submission to approval
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Branch toggle */}
            <div className="inline-flex rounded-grab-md p-0.5 bg-grab-neutral-50 border border-grab-neutral-200 text-xs">
              <button
                onClick={() => { setShowBranches(true); if (walkMode) { setWalkStep(0); setActiveNode(getWalkSteps(true)[0].id); } }}
                className="px-3 py-1.5 rounded-md font-semibold border-none cursor-pointer transition-all duration-200"
                style={{
                  background: showBranches ? '#00B14F' : 'transparent',
                  color: showBranches ? '#fff' : '#6E6E6E',
                  boxShadow: showBranches ? '0 1px 3px rgba(0,177,79,0.3)' : 'none',
                }}
              >
                Full Activity
              </button>
              <button
                onClick={() => { setShowBranches(false); if (walkMode) { setWalkStep(0); setActiveNode(getWalkSteps(false)[0].id); } }}
                className="px-3 py-1.5 rounded-md font-semibold border-none cursor-pointer transition-all duration-200"
                style={{
                  background: !showBranches ? '#00B14F' : 'transparent',
                  color: !showBranches ? '#fff' : '#6E6E6E',
                  boxShadow: !showBranches ? '0 1px 3px rgba(0,177,79,0.3)' : 'none',
                }}
              >
                Success Flow
              </button>
            </div>

            {/* Walkthrough toggle */}
            <button
              onClick={handleWalkToggle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-grab-md text-xs font-semibold border cursor-pointer transition-all duration-200"
              style={{
                background: walkMode ? '#8B5CF6' : '#fff',
                color: walkMode ? '#fff' : '#6E6E6E',
                borderColor: walkMode ? '#8B5CF6' : '#E5E5E5',
                boxShadow: walkMode ? '0 1px 3px rgba(139,92,246,0.3)' : 'none',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                {walkMode
                  ? <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></>
                  : <polygon points="5,3 19,12 5,21"/>}
              </svg>
              {walkMode ? 'Exit' : 'Walkthrough'}
            </button>
          </div>
        </div>

        {/* Legend bar */}
        <div className="px-5 py-2 bg-grab-neutral-50 border-t border-grab-neutral-200 flex flex-wrap items-center gap-4 text-[11px] text-grab-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" /> Start
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-[7px] h-[7px] rounded-full bg-[#00B14F]" />
            <span className="w-[7px] h-[7px] rounded-full bg-[#8B5CF6]" />
            Activity
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rotate-45 bg-[#F59E0B]" /> Decision
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#00B14F] inline-flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#00B14F]" />
            </span>
            End
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t border-dashed border-[#F59E0B]" /> Optional path
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-[#00B14F]" /> Main path
          </span>
        </div>
      </div>

      {/* Walk timeline */}
      {walkMode && (
        <div className="bg-white rounded-grab-lg border border-grab-neutral-200 shadow-grab-sm px-5 py-3 mb-4">
          <StepTimeline steps={walkSteps} walkStep={walkStep} onStepClick={goTo} />
          <div className="flex items-center justify-between mt-1">
            <button
              onClick={() => walkStep > 0 && goTo(walkStep - 1)}
              disabled={walkStep <= 0}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-grab-md border border-grab-neutral-200 bg-grab-neutral-50 hover:bg-grab-neutral-100 cursor-pointer disabled:opacity-30 disabled:cursor-default text-grab-neutral-700 transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg>
              Prev
            </button>
            <div className="text-center">
              <span className="text-xs font-semibold text-grab-dark">
                Step {walkStep + 1} of {walkSteps.length}
              </span>
              <span className="text-[10px] text-grab-neutral-500 ml-1.5">
                &middot; arrow keys or click nodes
              </span>
            </div>
            <button
              onClick={() => walkStep < walkSteps.length - 1 && goTo(walkStep + 1)}
              disabled={walkStep >= walkSteps.length - 1}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-grab-md border border-grab-neutral-200 bg-grab-neutral-50 hover:bg-grab-neutral-100 cursor-pointer disabled:opacity-30 disabled:cursor-default text-grab-neutral-700 transition-colors"
            >
              Next
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          </div>
        </div>
      )}

      {/* SVG Diagram */}
      <div className="bg-white rounded-grab-lg border border-grab-neutral-200 p-4 shadow-grab-sm">
        <FlowSVG
          showBranches={showBranches}
          activeNode={activeNode}
          onNodeClick={handleNodeClick}
          walkStep={walkStep}
          walkSteps={walkSteps}
        />
      </div>

      {/* Detail panel */}
      <DetailPanel nodeId={activeNode} onClose={() => setActiveNode(null)} />

      {/* Hint */}
      {!activeNode && !walkMode && (
        <p className="text-[11px] text-grab-neutral-500 text-center mt-3 flex items-center justify-center gap-1.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
          Click any node for details, or try Walkthrough mode
        </p>
      )}
    </div>
  );
}
