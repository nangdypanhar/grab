import { useState, useCallback } from 'react';
import Navbar from './components/Navbar';
import EventSelector from './components/EventSelector';
import SmallEventForm from './components/SmallEventForm';
import SmallEventSubmitted from './components/SmallEventSubmitted';
import SmallEventStatus from './components/SmallEventStatus';
import BigEventForm from './components/BigEventForm';
import BigEventSubmitted from './components/BigEventSubmitted';
import BigEventStatus from './components/BigEventStatus';
import AdminReview from './components/AdminReview';
import Dashboard from './components/Dashboard';
import { SplitToast } from './components/Toast';
import NotificationBell from './components/NotificationBell';

function generateCriteria(aiScore) {
  const maxes = { audienceReach: 30, audienceFit: 25, brandVisibility: 25, partnershipPotential: 20 };
  const ratio = aiScore / 100;
  const jitter = () => 0.85 + Math.random() * 0.3;
  const clamp = (v, max) => Math.min(max, Math.max(1, Math.round(v)));
  return {
    audienceReach: clamp(maxes.audienceReach * ratio * jitter(), maxes.audienceReach),
    audienceFit: clamp(maxes.audienceFit * ratio * jitter(), maxes.audienceFit),
    brandVisibility: clamp(maxes.brandVisibility * ratio * jitter(), maxes.brandVisibility),
    partnershipPotential: clamp(maxes.partnershipPotential * ratio * jitter(), maxes.partnershipPotential),
  };
}

const INITIAL_SUBMISSIONS = [
  { id: 1, title: 'University Tech Festival', type: 'Small', organizer: 'ABC University', refId: 'GP-1038', date: '2026-12-05', submittedDate: '2026-12-04T14:30:00', attendees: 200, promo: 500, lifecycle: 'review', potential: 'High', aiScore: 74, reviewer: 'Lina Sok', receivedAgo: '3d ago', criteria: { audienceReach: 22, audienceFit: 18, brandVisibility: 19, partnershipPotential: 15 } },
  { id: 2, title: 'Merchant Workshop - BKK1', type: 'Small', organizer: 'Phnom Penh Chamber', refId: 'GP-1040', date: '2026-11-28', submittedDate: '2026-11-27T09:15:00', attendees: 45, promo: 100, lifecycle: 'closed', potential: 'Medium', aiScore: 56, reviewer: 'Nita Chan', receivedAgo: '10d ago', closedAs: 'success', criteria: { audienceReach: 15, audienceFit: 14, brandVisibility: 13, partnershipPotential: 14 } },
  { id: 3, title: 'Community Ride Day', type: 'Small', organizer: 'Phnom Penh Cycling Club', refId: 'GP-1043', date: '2026-12-20', submittedDate: '2026-11-30T16:45:00', attendees: 180, promo: 50, lifecycle: 'waiting', potential: 'Low', aiScore: 28, reviewer: 'Lina Sok', receivedAgo: '7d ago', criteria: { audienceReach: 7, audienceFit: 8, brandVisibility: 6, partnershipPotential: 7 } },
  { id: 4, title: 'National Youth Festival', type: 'Big', organizer: 'SE Asia Events Co.', refId: 'GP-1041', date: '2027-01-15', submittedDate: '2026-12-05T10:00:00', attendees: 2000, promo: null, lifecycle: 'review', potential: 'High', aiScore: 89, reviewer: null, receivedAgo: '2d ago', criteria: { audienceReach: 27, audienceFit: 24, brandVisibility: 22, partnershipPotential: 16 } },
  { id: 5, title: 'Regional Food Expo', type: 'Big', organizer: 'Southeast Asia Foodies', refId: 'GP-1045', date: '2027-01-23', submittedDate: '2026-12-02T11:20:00', attendees: 1500, promo: null, lifecycle: 'waiting', potential: 'Medium', aiScore: 76, reviewer: 'Nita Chan', receivedAgo: '5d ago', criteria: { audienceReach: 21, audienceFit: 19, brandVisibility: 20, partnershipPotential: 16 } },
  { id: 6, title: 'Tech Startup Summit', type: 'Big', organizer: 'TechCambodia', refId: 'GP-1039', date: '2027-03-10', submittedDate: '2026-12-03T08:50:00', attendees: 500, promo: null, lifecycle: 'review', potential: 'Medium', aiScore: 65, reviewer: 'Lina Sok', receivedAgo: '4d ago', criteria: { audienceReach: 18, audienceFit: 16, brandVisibility: 17, partnershipPotential: 14 } },
  { id: 7, title: 'Local Market Day', type: 'Big', organizer: 'Village Council', refId: 'GP-1035', date: '2026-11-10', submittedDate: '2026-11-17T13:10:00', attendees: 300, promo: null, lifecycle: 'closed', potential: 'Low', aiScore: 32, reviewer: 'Lina Sok', receivedAgo: '20d ago', closedAs: 'declined', criteria: { audienceReach: 8, audienceFit: 9, brandVisibility: 8, partnershipPotential: 7 } },
  { id: 8, title: 'Driver Onboarding', type: 'Small', organizer: 'Grab Phnom Penh', refId: 'GP-1032', date: '2026-10-15', submittedDate: '2026-11-22T15:30:00', attendees: 32, promo: 80, lifecycle: 'decision', potential: 'High', aiScore: 81, reviewer: 'Nita Chan', receivedAgo: '15d ago', criteria: { audienceReach: 23, audienceFit: 21, brandVisibility: 20, partnershipPotential: 17 } },
  { id: 9, title: 'Campus GrabFood Day', type: 'Small', organizer: 'RUPP Student Union', refId: 'GP-1046', date: '2027-01-08', submittedDate: '2026-12-06T17:05:00', attendees: 350, promo: 200, lifecycle: 'review', potential: 'High', aiScore: 82, reviewer: null, receivedAgo: '1d ago', criteria: { audienceReach: 25, audienceFit: 22, brandVisibility: 19, partnershipPotential: 16 } },
];

function assignPotential(attendees) {
  const n = Number(attendees) || 0;
  const aiScore = n >= 500 ? 75 + Math.floor(Math.random() * 20) : n >= 100 ? 50 + Math.floor(Math.random() * 25) : 20 + Math.floor(Math.random() * 30);
  const potential = aiScore >= 70 ? 'High' : aiScore >= 45 ? 'Medium' : 'Low';
  return { potential, aiScore, criteria: generateCriteria(aiScore) };
}

function AppPanel({ role, submissions, onAddSubmission, onUpdateLifecycle, onOrganizerRespond, onOfferResponse, demoMode, toastNotifications, bellNotifications, onDismissToast, onClearBell, onRemoveBell }) {
  const [view, setView] = useState('home');
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);

  const selectedEvent = selectedEventId ? submissions.find(s => s.id === selectedEventId) || null : null;
  const setSelectedEvent = (ev) => setSelectedEventId(ev?.id || null);

  const isAdmin = role === 'admin';

  const navigate = useCallback(v => {
    setView(v);
  }, []);

  const addSmallSubmission = useCallback(data => {
    const { potential, aiScore, criteria } = assignPotential(data.attendees);
    const entry = {
      id: Date.now(),
      title: data.eventName,
      type: 'Small',
      organizer: data.organizer,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      date: data.date,
      attendees: Number(data.attendees),
      promo: Number(data.promoCodesRequested) || null,
      lifecycle: 'review',
      potential,
      aiScore,
      criteria,
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
    };
    onAddSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted({ ...data, type: 'Small' });
    navigate('small-submitted');
  }, [navigate, onAddSubmission]);

  const addBigSubmission = useCallback(data => {
    const { potential, aiScore, criteria } = assignPotential(data.expectedAttendees);
    const entry = {
      id: Date.now(),
      title: data.eventTitle,
      type: 'Big',
      organizer: data.orgName,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      date: data.eventDate,
      attendees: Number(data.expectedAttendees),
      promo: null,
      lifecycle: 'review',
      potential,
      aiScore,
      criteria,
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
    };
    onAddSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted({ ...data, type: 'Big' });
    navigate('big-submitted');
  }, [navigate, onAddSubmission]);

  return (
    <div className={`min-h-screen bg-[#fafafa] ${demoMode ? 'overflow-y-auto relative' : ''}`}>
      {/* Toast notifications (for sender confirmation) */}
      {demoMode && toastNotifications && (
        <SplitToast
          notifications={toastNotifications}
          onDismiss={onDismissToast}
          side={role === 'admin' ? 'admin' : 'organizer'}
        />
      )}

      {/* Panel header for demo mode */}
      {demoMode && (
        <div className={`sticky top-0 z-40 px-4 py-2 text-center text-xs font-bold uppercase tracking-widest ${
          isAdmin ? 'bg-[#00573F] text-white' : 'bg-[#00B14F] text-white'
        }`}>
          {isAdmin ? 'Grab Admin' : 'Organizer'}
        </div>
      )}

      {/* Mini nav for demo mode */}
      {demoMode && (
        <div className="sticky top-7 z-30 bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="6" fill="#00B14F" />
              <path d="M9 15.5C9 11.5 12 8 16 8s7 3.5 7 7.5c0 3-1.8 5.2-4 6.2l1 2.8h-8l1-2.8c-2.2-1-4-3.2-4-6.2z" fill="white" fillOpacity="0.95" />
            </svg>
            <span className="text-xs font-bold text-gray-900">
              Grab <span className="text-[#00B14F]">{isAdmin ? 'Admin' : 'Organizer'}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {view !== 'home' && (
              <button onClick={() => navigate('home')} className="text-[11px] px-2 py-1 rounded text-gray-500 hover:bg-gray-100 bg-transparent border-none cursor-pointer">Home</button>
            )}
            {!isAdmin && (
              <button onClick={() => navigate('dashboard')} className={`text-[11px] px-2 py-1 rounded border-none cursor-pointer ${view === 'dashboard' ? 'text-[#00B14F] font-semibold bg-green-50' : 'text-gray-500 hover:bg-gray-100 bg-transparent'}`}>My Submissions</button>
            )}
            <NotificationBell
              notifications={bellNotifications || []}
              onClear={onClearBell}
              onClickItem={(ev, notifId) => {
                if (onRemoveBell) onRemoveBell(notifId);
                setSelectedEvent(ev);
                if (isAdmin) navigate('admin-review');
                else navigate(ev.type === 'Small' ? 'small-status' : 'big-status');
              }}
            />
          </div>
        </div>
      )}

      {view === 'home' && !isAdmin && <EventSelector onSelect={navigate} />}
      {view === 'home' && isAdmin && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : (ev.type === 'Small' ? 'small-status' : 'big-status'));
          }}
        />
      )}

      {view === 'small-form' && (
        <SmallEventForm onBack={() => navigate('home')} onSubmitted={addSmallSubmission} />
      )}
      {view === 'small-submitted' && (
        <SmallEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'small-status' && !isAdmin && (
        <SmallEventStatus event={selectedEvent} onBack={() => navigate('dashboard')} onRespond={onOrganizerRespond} onOfferResponse={onOfferResponse} />
      )}

      {view === 'big-form' && (
        <BigEventForm onBack={() => navigate('home')} onSubmitted={addBigSubmission} />
      )}
      {view === 'big-submitted' && (
        <BigEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'big-status' && !isAdmin && (
        <BigEventStatus event={selectedEvent} onBack={() => navigate('dashboard')} onRespond={onOrganizerRespond} onOfferResponse={onOfferResponse} />
      )}

      {view === 'admin-review' && isAdmin && (
        <AdminReview event={selectedEvent} onBack={() => navigate('home')} onUpdateLifecycle={onUpdateLifecycle} />
      )}

      {view === 'dashboard' && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : (ev.type === 'Small' ? 'small-status' : 'big-status'));
          }}
        />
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
    pushBell('New Application Received', `${entry.title} from ${entry.organizer} — AI Score: ${entry.aiScore}/100`, 'new', 'admin', entry);
  }, [pushToast, pushBell]);

  const addSmallSubmission = useCallback(data => {
    const { potential, aiScore, criteria } = assignPotential(data.attendees);
    const entry = {
      id: Date.now(),
      title: data.eventName,
      type: 'Small',
      organizer: data.organizer,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      date: data.date,
      attendees: Number(data.attendees),
      promo: Number(data.promoCodesRequested) || null,
      lifecycle: 'review',
      potential,
      aiScore,
      criteria,
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
    };
    addSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted({ ...data, type: 'Small' });
    navigate('small-submitted');
  }, [navigate, addSubmission]);

  const addBigSubmission = useCallback(data => {
    const { potential, aiScore, criteria } = assignPotential(data.expectedAttendees);
    const entry = {
      id: Date.now(),
      title: data.eventTitle,
      type: 'Big',
      organizer: data.orgName,
      refId: `GP-${1050 + Math.floor(Math.random() * 100)}`,
      date: data.eventDate,
      attendees: Number(data.expectedAttendees),
      promo: null,
      lifecycle: 'review',
      potential,
      aiScore,
      criteria,
      reviewer: null,
      receivedAgo: 'Just now',
      submittedDate: new Date().toISOString(),
    };
    addSubmission(entry);
    setSelectedEvent(entry);
    setLastSubmitted({ ...data, type: 'Big' });
    navigate('big-submitted');
  }, [navigate, addSubmission]);

  const handleUpdateLifecycle = useCallback((id, newLifecycle, closedAs) => {
    const ev = submissions.find(s => s.id === id);
    setSubmissions(prev => prev.map(s =>
      s.id === id ? { ...s, lifecycle: newLifecycle, ...(closedAs ? { closedAs } : {}) } : s
    ));
    if (ev) {
      const updatedEv = { ...ev, lifecycle: newLifecycle, ...(closedAs ? { closedAs } : {}) };
      if (newLifecycle === 'waiting') {
        pushToast('Clarification Sent', `Questions sent to ${ev.organizer}.`, 'info', 'admin');
        pushBell('Action Required', `Grab has questions about "${ev.title}". Tap to view and respond.`, 'warning', 'organizer', updatedEv);
      } else if (newLifecycle === 'decision') {
        pushToast('Offer Sent', `Partnership offer sent to ${ev.organizer}.`, 'success', 'admin');
        pushBell('Offer Received!', `Grab sent you an offer for "${ev.title}". Review and respond.`, 'success', 'organizer', updatedEv);
      } else if (newLifecycle === 'closed' && closedAs === 'success') {
        pushToast('Partnership Confirmed', `"${ev.title}" partnership has been confirmed.`, 'success', 'admin');
        pushBell('Partnership Confirmed!', `Your partnership with Grab for "${ev.title}" is confirmed!`, 'success', 'organizer', updatedEv);
      } else if (newLifecycle === 'closed' && closedAs === 'declined') {
        pushToast('Application Declined', `"${ev.title}" has been declined.`, 'info', 'admin');
        pushBell('Application Update', `Your application "${ev.title}" has been declined.`, 'warning', 'organizer', updatedEv);
      }
    }
  }, [submissions, pushToast, pushBell]);

  const handleOrganizerRespond = useCallback((id, responseData) => {
    const ev = submissions.find(s => s.id === id);
    setSubmissions(prev => prev.map(s =>
      s.id === id ? { ...s, lifecycle: 'review', organizerResponse: responseData } : s
    ));
    if (ev) {
      const updatedEv = { ...ev, lifecycle: 'review', organizerResponse: responseData };
      pushToast('Response Sent', `Your response for "${ev.title}" has been sent to Grab.`, 'success', 'organizer');
      pushBell('Organizer Responded', `${ev.organizer} replied to your questions about "${ev.title}".${responseData.fileName ? ' Attached: ' + responseData.fileName : ''}`, 'new', 'admin', updatedEv);
    }
  }, [submissions, pushToast, pushBell]);

  const handleOfferResponse = useCallback((id, accepted) => {
    const ev = submissions.find(s => s.id === id);
    const closedAs = accepted ? 'success' : 'declined';
    setSubmissions(prev => prev.map(s =>
      s.id === id ? { ...s, lifecycle: 'closed', closedAs } : s
    ));
    if (ev) {
      const updatedEv = { ...ev, lifecycle: 'closed', closedAs };
      if (accepted) {
        pushToast('Offer Accepted', `You accepted the partnership offer for "${ev.title}".`, 'success', 'organizer');
        pushBell('Offer Accepted', `${ev.organizer} accepted the partnership offer for "${ev.title}".`, 'success', 'admin', updatedEv);
      } else {
        pushToast('Offer Declined', `You declined the partnership offer for "${ev.title}".`, 'info', 'organizer');
        pushBell('Offer Declined', `${ev.organizer} declined the partnership offer for "${ev.title}".`, 'warning', 'admin', updatedEv);
      }
    }
  }, [submissions, pushToast, pushBell]);

  if (demoMode) {
    return (
      <div className="h-screen flex flex-col">
        {/* Demo mode top bar */}
        <div className="bg-gray-900 text-white px-4 py-2 flex items-center justify-between shrink-0 z-50">
          <div className="flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="6" fill="#00B14F" />
              <path d="M9 15.5C9 11.5 12 8 16 8s7 3.5 7 7.5c0 3-1.8 5.2-4 6.2l1 2.8h-8l1-2.8c-2.2-1-4-3.2-4-6.2z" fill="white" fillOpacity="0.95" />
            </svg>
            <span className="text-sm font-bold">Grab Partnership Portal</span>
            <span className="text-[10px] font-semibold bg-amber-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wide">Live Demo</span>
          </div>
          <button
            onClick={() => setDemoMode(false)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer border-none"
          >
            Exit Split Screen
          </button>
        </div>

        {/* Two panels side by side */}
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 border-r-2 border-gray-300 overflow-y-auto relative">
            <AppPanel
              role="organizer"
              submissions={submissions}
              onAddSubmission={addSubmission}
              onUpdateLifecycle={handleUpdateLifecycle}
              onOrganizerRespond={handleOrganizerRespond}
              onOfferResponse={handleOfferResponse}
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
              onOrganizerRespond={handleOrganizerRespond}
              onOfferResponse={handleOfferResponse}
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
    <div className="min-h-screen bg-[#fafafa] relative">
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
            navigate(ev.type === 'Small' ? 'small-status' : 'big-status');
          }
        }}
      />

      {view === 'home' && !isAdmin && <EventSelector onSelect={navigate} />}
      {view === 'home' && isAdmin && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : (ev.type === 'Small' ? 'small-status' : 'big-status'));
          }}
        />
      )}

      {view === 'small-form' && (
        <SmallEventForm onBack={() => navigate('home')} onSubmitted={addSmallSubmission} />
      )}
      {view === 'small-submitted' && (
        <SmallEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'small-status' && !isAdmin && (
        <SmallEventStatus event={selectedEvent} onBack={() => navigate('dashboard')} onRespond={handleOrganizerRespond} onOfferResponse={handleOfferResponse} />
      )}

      {view === 'big-form' && (
        <BigEventForm onBack={() => navigate('home')} onSubmitted={addBigSubmission} />
      )}
      {view === 'big-submitted' && (
        <BigEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'big-status' && !isAdmin && (
        <BigEventStatus event={selectedEvent} onBack={() => navigate('dashboard')} onRespond={handleOrganizerRespond} onOfferResponse={handleOfferResponse} />
      )}

      {view === 'admin-review' && isAdmin && (
        <AdminReview event={selectedEvent} onBack={() => navigate('home')} onUpdateLifecycle={handleUpdateLifecycle} />
      )}

      {view === 'dashboard' && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => {
            setSelectedEvent(ev);
            navigate(isAdmin ? 'admin-review' : (ev.type === 'Small' ? 'small-status' : 'big-status'));
          }}
        />
      )}
    </div>
  );
}
