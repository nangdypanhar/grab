import { useState, useCallback } from 'react';
import Navbar from './components/shared/Navbar';
import EventStatus from './components/organizer/EventStatus';
import EventForm from './components/organizer/EventForm';
import EventSubmitted from './components/organizer/EventSubmitted';
import AdminReview from './components/admin/AdminReview';
import { getThread } from './data/discussion';
import { SCORING_CRITERIA } from './data/scoring';
import Dashboard from './components/shared/Dashboard';
import PartnershipFlow from './components/shared/PartnershipFlow';
import { SplitToast } from './components/shared/Toast';
import NotificationBell from './components/shared/NotificationBell';
import { GrabPartnershipLogo } from './components/shared/GrabLogo';

function generateCriteria(aiScore) {
  const ratio = aiScore / 100;
  const jitter = () => 0.85 + Math.random() * 0.3;
  const clamp = (v, max) => Math.min(max, Math.max(1, Math.round(v)));
  return Object.fromEntries(SCORING_CRITERIA.map(c => [c.key, clamp(c.max * ratio * jitter(), c.max)]));
}

function assignPotential(attendees) {
  const n = Number(attendees) || 0;
  const aiScore = n >= 500 ? 75 + Math.floor(Math.random() * 20) : n >= 100 ? 50 + Math.floor(Math.random() * 25) : 20 + Math.floor(Math.random() * 30);
  const potential = aiScore >= 70 ? 'High' : aiScore >= 45 ? 'Medium' : 'Low';
  return { potential, aiScore, criteria: generateCriteria(aiScore) };
}

const INITIAL_SUBMISSIONS = [
  { id: 1, title: 'University Tech Festival', organizer: 'ABC University', contactName: 'Sokha Lim', contactPhone: '+855 12 345 678', contactEmail: 'sokha@abc-university.edu.kh', refId: 'GP-1038', documents: [{ name: 'Tech_Festival_Proposal.pdf', size: 1800000 }], description: 'Two-day festival of student tech projects, hackathon finals and startup talks for engineering students.', date: '2026-12-05', submittedDate: '2026-12-04T14:30:00', attendees: 200, lifecycle: 'review', potential: 'High', aiScore: 74, reviewer: 'Lina Sok', receivedAgo: '3d ago', criteria: { audienceFit: 22, mobilityDemand: 18, measurableValue: 15, brandVisibility: 19 }, location: 'ITC Building, Phnom Penh', targetAudience: 'Engineering students', sponsorshipType: 'In-kind + Cash', eventBudget: '$5,000 - $15,000', whatYouOffer: 'Logo on banners, booth space, MC mentions, social media posts to 5K followers', whatGrabGets: 'Ride vouchers for students, $3,000 funding, GrabFood promo codes' },
  { id: 2, title: 'Merchant Workshop - BKK1', organizer: 'Phnom Penh Chamber', contactName: 'Dara Chea', contactPhone: '+855 17 890 123', contactEmail: 'dara@ppchamber.org', refId: 'GP-1040', documents: [{ name: 'Merchant_Workshop_Plan.docx', size: 420000 }], description: 'Hands-on workshop helping BKK1 shop owners get online, take delivery orders and manage digital payments.', date: '2026-11-28', submittedDate: '2026-11-27T09:15:00', attendees: 45, lifecycle: 'closed', potential: 'Medium', aiScore: 56, reviewer: 'Nita Chan', receivedAgo: '10d ago', closedAs: 'success', criteria: { audienceFit: 17, mobilityDemand: 12, measurableValue: 14, brandVisibility: 13 }, location: 'BKK1 Community Hall', targetAudience: 'Local merchants', sponsorshipType: 'In-kind Only', eventBudget: '$1,000 - $5,000', whatYouOffer: 'Merchant onboarding workshop, Grab branding at venue', whatGrabGets: 'GrabMart merchant vouchers, logistics support' },
  { id: 3, title: 'Community Ride Day', organizer: 'Phnom Penh Cycling Club', contactName: 'Visal Meas', contactPhone: '+855 16 456 789', contactEmail: 'visal@ppcycling.com', refId: 'GP-1043', documents: [{ name: 'Ride_Day_Route_and_Plan.pdf', size: 950000 }], description: 'A free morning group ride along the riverside, open to all ages, with a short safety talk and family activities.', date: '2026-12-20', submittedDate: '2026-11-30T16:45:00', attendees: 180, lifecycle: 'waiting', potential: 'Low', aiScore: 28, reviewer: 'Lina Sok', receivedAgo: '7d ago', criteria: { audienceFit: 10, mobilityDemand: 6, measurableValue: 6, brandVisibility: 6 }, location: 'Riverside Park', targetAudience: 'Cycling enthusiasts', sponsorshipType: 'In-kind Only', eventBudget: 'Under $1,000', whatYouOffer: 'Jersey branding, event photos with Grab logo', whatGrabGets: 'GrabBike promo codes for participants' },
  { id: 4, title: 'National Youth Festival', organizer: 'SE Asia Events Co.', contactName: 'Sari Vong', contactPhone: '+855 12 567 890', contactEmail: 'sari@seaevents.com', refId: 'GP-1041', documents: [{ name: 'Youth_Festival_Proposal.pdf', size: 2400000 }, { name: 'Sponsorship_Deck.pptx', size: 5100000 }], description: 'A large-scale youth festival targeting university students across Cambodia, with live music, tech demos, food stalls and career workshops.', date: '2027-01-15', submittedDate: '2026-12-05T10:00:00', attendees: 2000, lifecycle: 'review', potential: 'High', aiScore: 89, reviewer: null, receivedAgo: '2d ago', criteria: { audienceFit: 29, mobilityDemand: 22, measurableValue: 16, brandVisibility: 22 }, location: 'Koh Pich Convention Center', targetAudience: 'University students 18-25', sponsorshipType: 'In-kind + Cash', eventBudget: '$15,000 - $50,000', whatYouOffer: 'Main stage branding, dedicated Grab booth, MC mentions, 50K social reach, promo codes to all attendees', whatGrabGets: '$10,000 funding, ride vouchers, GrabFood credits, co-branded merchandise' },
  { id: 5, title: 'Regional Food Expo', organizer: 'Southeast Asia Foodies', contactName: 'Bopha Keo', contactPhone: '+855 15 234 567', contactEmail: 'bopha@seafoodies.co', refId: 'GP-1045', documents: [{ name: 'Food_Expo_Proposal.pdf', size: 1300000 }], description: 'Weekend food expo bringing 40+ regional vendors, cooking demos and tasting sessions to families at AEON Mall.', date: '2027-01-23', submittedDate: '2026-12-02T11:20:00', attendees: 1500, lifecycle: 'waiting', potential: 'Medium', aiScore: 76, reviewer: 'Nita Chan', receivedAgo: '5d ago', criteria: { audienceFit: 23, mobilityDemand: 18, measurableValue: 15, brandVisibility: 20 }, location: 'AEON Mall Sen Sok', targetAudience: 'Food lovers, families', sponsorshipType: 'In-kind + Cash', eventBudget: '$5,000 - $15,000', whatYouOffer: 'GrabFood branding at all booths, app feature, social campaign', whatGrabGets: '$5,000 funding, GrabFood delivery vouchers, food vendor partnerships' },
  { id: 6, title: 'Tech Startup Summit', organizer: 'TechCambodia', contactName: 'Rith Phan', contactPhone: '+855 11 678 901', contactEmail: 'rith@techcambodia.org', refId: 'GP-1039', documents: [{ name: 'Startup_Summit_Deck.pptx', size: 4200000 }], description: 'One-day summit for founders and tech professionals with keynotes, a demo floor and investor meetups.', date: '2027-03-10', submittedDate: '2026-12-03T08:50:00', attendees: 500, lifecycle: 'review', potential: 'Medium', aiScore: 65, reviewer: 'Lina Sok', receivedAgo: '4d ago', criteria: { audienceFit: 19, mobilityDemand: 15, measurableValue: 14, brandVisibility: 17 }, location: 'Factory Phnom Penh', targetAudience: 'Tech professionals, startups', sponsorshipType: 'In-kind Only', eventBudget: '$5,000 - $15,000', whatYouOffer: 'Speaker slot, demo booth, logo on all materials, LinkedIn campaign', whatGrabGets: 'Ride vouchers for attendees, tech recruitment booth' },
  { id: 7, title: 'Local Market Day', organizer: 'Village Council', contactName: 'Channa Ros', contactPhone: '+855 10 345 678', contactEmail: 'channa@village-council.kh', refId: 'GP-1035', documents: [{ name: 'Market_Day_Overview.pdf', size: 600000 }], description: 'Monthly village market day showcasing local produce and crafts from Mondulkiri farmers.', date: '2026-11-10', submittedDate: '2026-11-17T13:10:00', attendees: 300, lifecycle: 'closed', potential: 'Low', aiScore: 32, reviewer: 'Lina Sok', receivedAgo: '20d ago', closedAs: 'declined', criteria: { audienceFit: 11, mobilityDemand: 7, measurableValue: 6, brandVisibility: 8 }, location: 'Sen Monorom Village', targetAudience: 'Local residents', sponsorshipType: 'In-kind Only', eventBudget: 'Under $1,000', whatYouOffer: 'Banner placement at market entrance', whatGrabGets: 'GrabMart delivery promotion' },
  { id: 8, title: 'Driver Onboarding', organizer: 'Grab Phnom Penh', contactName: 'Kunthea Heng', contactPhone: '+855 12 901 234', contactEmail: 'kunthea@grab.com', refId: 'GP-1032', documents: [{ name: 'Onboarding_Program.docx', size: 380000 }], description: 'Onboarding sessions that train new Grab drivers on the app, safety standards and customer service.', date: '2026-10-15', submittedDate: '2026-11-22T15:30:00', attendees: 32, lifecycle: 'decision', potential: 'High', aiScore: 81, reviewer: 'Nita Chan', receivedAgo: '15d ago', criteria: { audienceFit: 25, mobilityDemand: 19, measurableValue: 17, brandVisibility: 20 }, location: 'Grab Office, Phnom Penh', targetAudience: 'New Grab drivers', sponsorshipType: 'In-kind Only', eventBudget: '$1,000 - $5,000', whatYouOffer: 'Driver training materials, onboarding support', whatGrabGets: 'Training facility, refreshments, driver starter kits',
    offer: {
      grabProvides: [
        'Training room at the Grab Phnom Penh office for all onboarding sessions',
        'Refreshments for every session, capped at $300 in total',
        'Grab driver starter kits (vest, phone holder, welcome guide) for all 32 new drivers',
      ],
      schemes: [
        { service: 'GrabRide', description: '50% OFF, capped at KHR 5,000 per ride', details: 'Up to 2 rides per driver · 64 total redemptions', estimatedValue: '$115' },
        { service: 'In-App Visibility', description: 'Driver-app banner + push notification', details: 'Geo-targeted to Phnom Penh · 1-day campaign', estimatedValue: '$800' },
      ],
      totalValue: 915,
      organizerProvides: [
        'Grab logo on all training slides and printed materials',
        'Photos and a short recap post after each session',
        'Attendance list so Grab can track driver activation',
      ],
      duration: 'Campaign runs from 2 weeks before to 2 weeks after the event',
      nextSteps: [
        'Accept the offer in the portal (or request changes in the Discussion tab)',
        'Grab sends the partnership agreement within 3 working days',
        'Share final event materials for logo and branding approval',
        'Receive promo codes and in-app assets 7 days before the event',
      ],
      notes: 'Starter kits will be delivered to the venue one day before the first session.',
    } },
  { id: 9, title: 'Campus GrabFood Day', organizer: 'RUPP Student Union', contactName: 'Thida Oum', contactPhone: '+855 17 123 456', contactEmail: 'thida@rupp-union.edu.kh', refId: 'GP-1046', documents: [{ name: 'Campus_Food_Day_Proposal.pdf', size: 1100000 }], description: 'Campus food day where students order from GrabFood partner stalls set up across the RUPP campus.', date: '2027-01-08', submittedDate: '2026-12-06T17:05:00', attendees: 350, lifecycle: 'review', potential: 'High', aiScore: 82, reviewer: null, receivedAgo: '1d ago', criteria: { audienceFit: 26, mobilityDemand: 21, measurableValue: 16, brandVisibility: 19 }, location: 'RUPP Campus, Phnom Penh', targetAudience: 'University students', sponsorshipType: 'In-kind + Cash', eventBudget: '$1,000 - $5,000', whatYouOffer: 'Campus-wide promotion, student ambassador program, social media campaign', whatGrabGets: '$2,000 funding, GrabFood credits, campus delivery setup' },
];

function AppPanel({ role, submissions, onAddSubmission, onUpdateLifecycle, onUpdateEvent, onSendMessage, onOrganizerRespond, onOfferResponse, onNegotiate, demoMode, toastNotifications, bellNotifications, onDismissToast, onClearBell, onRemoveBell }) {
  const [view, setView] = useState('home');
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);

  const selectedEvent = selectedEventId ? submissions.find(s => s.id === selectedEventId) || null : null;
  const setSelectedEvent = (ev) => setSelectedEventId(ev?.id || null);

  const isAdmin = role === 'admin';

  const navigate = useCallback(v => {
    setView(v);
  }, []);

  const addEventSubmission = useCallback(data => {
    const docName = data.documents?.[0]?.name?.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ') || 'Partnership Proposal';
    const aiScore = 50 + Math.floor(Math.random() * 40);
    const potential = aiScore >= 70 ? 'High' : aiScore >= 45 ? 'Medium' : 'Low';
    const entry = {
      id: Date.now(),
      title: docName,
      organizer: data.contactName,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      aiScore,
      potential,
      criteria: generateCriteria(aiScore),
      lifecycle: 'review',
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
      documents: data.documents || [],
    };
    onAddSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted(data);
    navigate('submitted');
  }, [navigate, onAddSubmission]);

  return (
    <div className={`min-h-screen bg-[#F7F7F7] ${demoMode ? 'overflow-y-auto relative' : ''}`}>
      {/* Toast notifications (for sender confirmation) */}
      {demoMode && toastNotifications && (
        <SplitToast
          notifications={toastNotifications}
          onDismiss={onDismissToast}
          side={role === 'admin' ? 'admin' : 'organizer'}
        />
      )}

      {/* Mini nav for demo mode */}
      {demoMode && (
        <div className={`sticky top-0 z-40 px-4 py-2.5 flex items-center justify-between border-b ${
          isAdmin ? 'bg-[#00875A] border-[#00875A]' : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center gap-2">
            <GrabPartnershipLogo height={16} color={isAdmin ? '#fff' : '#00B14F'} />
          </div>
          <span className={`text-[10px] font-bold uppercase tracking-widest ${
            isAdmin ? 'text-white/70' : 'text-gray-400'
          }`}>{isAdmin ? 'Admin' : 'Organizer'}</span>
          <div className="flex items-center gap-1.5">
            {view !== 'home' && (
              <button onClick={() => navigate('home')} className={`text-[11px] px-2 py-1 rounded-md border-none cursor-pointer transition-colors ${
                isAdmin ? 'text-white/80 hover:bg-white/10 bg-transparent' : 'text-gray-500 hover:bg-gray-100 bg-transparent'
              }`}>Home</button>
            )}
            <NotificationBell
              onDark={isAdmin}
              notifications={bellNotifications || []}
              onClear={onClearBell}
              onClickItem={(ev, notifId) => {
                if (onRemoveBell) onRemoveBell(notifId);
                setSelectedEvent(ev);
                if (isAdmin) navigate('admin-review');
                else navigate('status');
              }}
            />
          </div>
        </div>
      )}

      {(view === 'home' || view === 'dashboard') && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          demoMode={demoMode}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : 'status');
          }}
        />
      )}

            {view === 'new-event' && (
        <EventForm onBack={() => navigate('home')} onSubmitted={addEventSubmission} />
      )}
      {view === 'submitted' && (
        <EventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'status' && !isAdmin && (
        <EventStatus event={selectedEvent} onBack={() => navigate('home')} onUpdateEvent={onUpdateEvent} onSendMessage={onSendMessage} onRespond={onOrganizerRespond} onOfferResponse={onOfferResponse} onNegotiate={onNegotiate} />
      )}

      {view === 'admin-review' && isAdmin && (
        <AdminReview event={selectedEvent} onBack={() => navigate('home')} onUpdateLifecycle={onUpdateLifecycle} onUpdateEvent={onUpdateEvent} onSendMessage={onSendMessage} />
      )}
      {view === 'flow' && (
        <PartnershipFlow onBack={() => navigate('home')} />
      )}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState('home');
  const [role, setRole] = useState('organizer');
  const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [demoMode, setDemoMode] = useState(false);

  const selectedEvent = selectedEventId ? submissions.find(s => s.id === selectedEventId) || null : null;
  const setSelectedEvent = (ev) => setSelectedEventId(ev?.id || null);
  const [toasts, setToasts] = useState([]);
  const [adminBell, setAdminBell] = useState([]);
  const [organizerBell, setOrganizerBell] = useState([]);

  const isAdmin = role === 'admin';

  const pushToast = useCallback((title, message, type, target) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, message, type, target }]);
  }, []);

  const pushBell = useCallback((title, message, type, target, eventData) => {
    const id = Date.now() + Math.random();
    const entry = { id, title, message, type, eventData };
    if (target === 'admin') setAdminBell(prev => [entry, ...prev]);
    else setOrganizerBell(prev => [entry, ...prev]);
  }, []);

  const dismissToast = useCallback(id => {
    setToasts(prev => prev.filter(n => n.id !== id));
  }, []);

  const navigate = useCallback(v => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRoleChange = useCallback(newRole => {
    setRole(newRole);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addSubmission = useCallback(entry => {
    setSubmissions(prev => [entry, ...prev]);
    pushToast('Application Submitted', `"${entry.title}" sent to Grab for review.`, 'success', 'organizer');
    pushBell('New Application Received', `"${entry.title}" from ${entry.contactName}`, 'new', 'admin', entry);
  }, [pushToast, pushBell]);

  const addEventSubmission = useCallback(data => {
    const docName = data.documents?.[0]?.name?.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ') || 'Partnership Proposal';
    const aiScore = 50 + Math.floor(Math.random() * 40);
    const potential = aiScore >= 70 ? 'High' : aiScore >= 45 ? 'Medium' : 'Low';
    const entry = {
      id: Date.now(),
      title: docName,
      organizer: data.contactName,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      contactEmail: data.contactEmail,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      aiScore,
      potential,
      criteria: generateCriteria(aiScore),
      lifecycle: 'review',
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
      documents: data.documents || [],
    };
    addSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted(data);
    navigate('submitted');
  }, [navigate, addSubmission]);

  const handleUpdateEvent = useCallback((id, patch) => {
    setSubmissions(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
  }, []);

  // `extra` carries what Grab sent, and each item is also appended to the discussion thread:
  //   message   → clarification questions   (kind: 'questions')
  //   offer     → partnership offer         (kind: 'offer')
  //   rejection → decline reasons + message (kind: 'decline')
  const handleUpdateLifecycle = useCallback((id, newLifecycle, closedAs, extra = {}) => {
    const { message, offer, rejection } = extra;
    const ev = submissions.find(s => s.id === id);
    const at = new Date().toISOString();
    const posts = [
      message && { from: 'grab', kind: 'questions', at, ...message },
      offer && { from: 'grab', kind: 'offer', at, offer },
      rejection && { from: 'grab', kind: 'decline', at, ...rejection },
    ].filter(Boolean);
    const apply = s => ({
      ...s,
      lifecycle: newLifecycle,
      ...(closedAs ? { closedAs } : {}),
      ...(message ? { clarification: message } : {}),
      ...(offer ? { offer, organizerResponse: null } : {}),
      ...(rejection ? { rejection } : {}),
      ...(posts.length ? { discussion: [...getThread(s), ...posts] } : {}),
    });
    setSubmissions(prev => prev.map(s => s.id === id ? apply(s) : s));
    if (ev) {
      const updatedEv = apply(ev);
      if (newLifecycle === 'waiting') {
        pushToast('Clarification Sent', `Questions sent to ${ev.contactName}.`, 'info', 'admin');
        pushBell('Action Required', `Grab has questions about "${ev.title}". Tap to view and respond.`, 'warning', 'organizer', updatedEv);
      } else if (newLifecycle === 'decision') {
        pushToast('Offer Sent', `Partnership offer sent to ${ev.contactName}.`, 'success', 'admin');
        pushBell('Offer Received!', `Grab sent you an offer for "${ev.title}". Review and respond.`, 'success', 'organizer', updatedEv);
      } else if (newLifecycle === 'closed' && closedAs === 'success') {
        pushToast('Partnership Confirmed', `"${ev.title}" partnership is confirmed.`, 'success', 'admin');
        pushBell('Partnership Confirmed', `Your partnership with Grab for "${ev.title}" is confirmed.`, 'success', 'organizer', updatedEv);
      } else if (newLifecycle === 'closed' && closedAs === 'declined') {
        pushToast('Application Declined', `"${ev.title}" was declined.`, 'info', 'admin');
        pushBell('Application Update', `Your application "${ev.title}" was declined.`, 'warning', 'organizer', updatedEv);
      }
    }
  }, [submissions, pushToast, pushBell]);

  // Free-form chat message from either side; does not change the application's stage.
  const handleSendMessage = useCallback((id, from, msg) => {
    const ev = submissions.find(s => s.id === id);
    const apply = s => ({ ...s, discussion: [...getThread(s), { from, kind: 'message', at: new Date().toISOString(), ...msg }] });
    setSubmissions(prev => prev.map(s => s.id === id ? apply(s) : s));
    if (!ev) return;
    const preview = msg.text ? `"${msg.text.slice(0, 80)}${msg.text.length > 80 ? '…' : ''}"` : `Sent ${msg.fileName}`;
    if (from === 'grab') pushBell('New message from Grab', `${ev.title}: ${preview}`, 'info', 'organizer', apply(ev));
    else pushBell(`New message from ${ev.contactName || ev.organizer}`, `${ev.title}: ${preview}`, 'info', 'admin', apply(ev));
  }, [submissions, pushBell]);

  const handleOrganizerRespond = useCallback((id, response) => {
    const ev = submissions.find(s => s.id === id);
    const responseData = { ...response, respondedAt: new Date().toISOString() };
    const apply = s => ({
      ...s,
      lifecycle: 'review',
      organizerResponse: responseData,
      discussion: [...getThread(s), { from: 'organizer', kind: 'reply', at: responseData.respondedAt, ...response }],
    });
    setSubmissions(prev => prev.map(s => s.id === id ? apply(s) : s));
    if (ev) {
      const updatedEv = apply(ev);
      pushToast('Response Sent', `Your response for "${ev.title}" was sent to Grab.`, 'success', 'organizer');
      pushBell('Organizer Responded', `${ev.contactName} replied to your questions about "${ev.title}".${responseData.fileName ? ' Attached: ' + responseData.fileName : ''}`, 'new', 'admin', updatedEv);
    }
  }, [submissions, pushToast, pushBell]);

  const handleNegotiate = useCallback((id, text) => {
    const ev = submissions.find(s => s.id === id);
    const at = new Date().toISOString();
    const apply = s => ({
      ...s,
      lifecycle: 'review',
      organizerResponse: { text, kind: 'negotiation', respondedAt: at },
      discussion: [...getThread(s), { from: 'organizer', kind: 'negotiation', at, text }],
    });
    setSubmissions(prev => prev.map(s => s.id === id ? apply(s) : s));
    if (ev) {
      pushToast('Change Request Sent', `Your requested changes for "${ev.title}" were sent to Grab.`, 'success', 'organizer');
      pushBell('Offer Changes Requested', `${ev.contactName} asked for changes to the offer for "${ev.title}".`, 'new', 'admin', apply(ev));
    }
  }, [submissions, pushToast, pushBell]);

  const handleOfferResponse = useCallback((id, accepted) => {
    const ev = submissions.find(s => s.id === id);
    const closedAs = accepted ? 'success' : 'declined';
    const apply = s => ({
      ...s,
      lifecycle: 'closed',
      closedAs,
      discussion: [...getThread(s), { from: 'organizer', kind: 'offer-response', accepted, at: new Date().toISOString() }],
    });
    setSubmissions(prev => prev.map(s => s.id === id ? apply(s) : s));
    if (ev) {
      const updatedEv = apply(ev);
      if (accepted) {
        pushToast('Offer Accepted', `You accepted the partnership offer for "${ev.title}".`, 'success', 'organizer');
        pushBell('Offer Accepted', `${ev.contactName} accepted the partnership offer for "${ev.title}".`, 'success', 'admin', updatedEv);
      } else {
        pushToast('Offer Declined', `You declined the partnership offer for "${ev.title}".`, 'info', 'organizer');
        pushBell('Offer Declined', `${ev.contactName} declined the partnership offer for "${ev.title}".`, 'warning', 'admin', updatedEv);
      }
    }
  }, [submissions, pushToast, pushBell]);

  if (demoMode) {
    return (
      <div className="h-screen flex flex-col">
        {/* Demo mode top bar */}
        <div className="bg-[#1C1C1C] text-white px-5 py-2.5 flex items-center justify-between shrink-0 z-50">
          <div className="flex items-center gap-2">
            <GrabPartnershipLogo height={16} color="#00B14F" />
            <span className="text-[9px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded uppercase tracking-wider ml-1">Demo</span>
          </div>
          <button
            onClick={() => setDemoMode(false)}
            className="text-xs font-semibold px-3 py-1.5 rounded-grab-md bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer border-none"
          >
            Exit Split Screen
          </button>
        </div>

        {/* Two panels side by side */}
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 border-r border-gray-200 overflow-y-auto relative">
            <AppPanel
              role="organizer"
              submissions={submissions}
              onAddSubmission={addSubmission}
              onUpdateLifecycle={handleUpdateLifecycle}
              onUpdateEvent={handleUpdateEvent}
              onSendMessage={handleSendMessage}
              onOrganizerRespond={handleOrganizerRespond}
              onOfferResponse={handleOfferResponse}
              onNegotiate={handleNegotiate}
              demoMode
              toastNotifications={toasts}
              bellNotifications={organizerBell}
              onDismissToast={dismissToast}
              onClearBell={() => setOrganizerBell([])}
              onRemoveBell={id => setOrganizerBell(prev => prev.filter(n => n.id !== id))}
            />
          </div>
          <div className="flex-1 overflow-y-auto relative">
            <AppPanel
              role="admin"
              submissions={submissions}
              onAddSubmission={addSubmission}
              onUpdateLifecycle={handleUpdateLifecycle}
              onUpdateEvent={handleUpdateEvent}
              onSendMessage={handleSendMessage}
              onOrganizerRespond={handleOrganizerRespond}
              onOfferResponse={handleOfferResponse}
              onNegotiate={handleNegotiate}
              demoMode
              toastNotifications={toasts}
              bellNotifications={adminBell}
              onDismissToast={dismissToast}
              onClearBell={() => setAdminBell([])}
              onRemoveBell={id => setAdminBell(prev => prev.filter(n => n.id !== id))}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] relative">
      <SplitToast
        notifications={toasts}
        onDismiss={dismissToast}
        side={isAdmin ? 'admin' : 'organizer'}
        fixed
      />
      <Navbar
        currentView={view}
        onNavigate={navigate}
        role={role}
        onRoleChange={handleRoleChange}
        demoMode={demoMode}
        onToggleDemo={() => setDemoMode(true)}
        bellNotifications={isAdmin ? adminBell : organizerBell}
        onClearBell={() => isAdmin ? setAdminBell([]) : setOrganizerBell([])}
        onClickNotification={(ev, notifId) => {
          setSelectedEvent(ev);
          if (isAdmin) {
            setAdminBell(prev => prev.filter(n => n.id !== notifId));
            navigate('admin-review');
          } else {
            setOrganizerBell(prev => prev.filter(n => n.id !== notifId));
            navigate('status');
          }
        }}
      />

      {(view === 'home' || view === 'dashboard') && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          demoMode={demoMode}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : 'status');
          }}
        />
      )}

            {view === 'new-event' && (
        <EventForm onBack={() => navigate('home')} onSubmitted={addEventSubmission} />
      )}
      {view === 'submitted' && (
        <EventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'status' && !isAdmin && (
        <EventStatus event={selectedEvent} onBack={() => navigate('home')} onUpdateEvent={handleUpdateEvent} onSendMessage={handleSendMessage} onRespond={handleOrganizerRespond} onOfferResponse={handleOfferResponse} onNegotiate={handleNegotiate} />
      )}

      {view === 'admin-review' && isAdmin && (
        <AdminReview event={selectedEvent} onBack={() => navigate('home')} onUpdateLifecycle={handleUpdateLifecycle} onUpdateEvent={handleUpdateEvent} onSendMessage={handleSendMessage} />
      )}
      {view === 'flow' && (
        <PartnershipFlow onBack={() => navigate('home')} />
      )}
    </div>
  );
}
