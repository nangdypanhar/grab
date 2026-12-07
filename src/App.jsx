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

const INITIAL_SUBMISSIONS = [
  { id: 1, title: 'University Tech Festival', type: 'Small', organizer: 'ABC University', date: '2026-12-05', attendees: 200, promo: 500, status: 'Pending', potential: 'High', aiScore: 74 },
  { id: 2, title: 'Merchant Workshop - BKK1', type: 'Small', organizer: 'Phnom Penh Chamber', date: '2026-11-28', attendees: 45, promo: 100, status: 'Approved', potential: 'Medium', aiScore: 56 },
  { id: 3, title: 'Community Ride Day', type: 'Small', organizer: 'Local Group', date: '2026-11-20', attendees: 20, promo: 50, status: 'Rejected', potential: 'Low', aiScore: 28 },
  { id: 4, title: 'National Youth Festival', type: 'Big', organizer: 'SE Asia Events Co.', date: '2026-12-01', attendees: 2000, promo: null, status: 'Under Review', potential: 'High', aiScore: 89 },
  { id: 5, title: 'Regional Food Expo', type: 'Big', organizer: 'SE Asia Foodies', date: '2026-11-25', attendees: 1500, promo: null, status: 'Clarification', potential: 'Medium', aiScore: 72 },
  { id: 6, title: 'Tech Startup Summit', type: 'Big', organizer: 'TechCambodia', date: '2026-11-18', attendees: 500, promo: null, status: 'Under Review', potential: 'Medium', aiScore: 65 },
  { id: 7, title: 'Local Market Day', type: 'Big', organizer: 'Village Council', date: '2026-11-10', attendees: 300, promo: null, status: 'Rejected', potential: 'Low', aiScore: 32 },
  { id: 8, title: 'Driver Onboarding', type: 'Small', organizer: 'Grab Phnom Penh', date: '2026-10-15', attendees: 32, promo: 80, status: 'Approved', potential: 'High', aiScore: 81 },
];

function assignPotential(attendees) {
  const n = Number(attendees) || 0;
  if (n >= 500) return { potential: 'High', aiScore: 75 + Math.floor(Math.random() * 20) };
  if (n >= 100) return { potential: 'Medium', aiScore: 50 + Math.floor(Math.random() * 25) };
  return { potential: 'Low', aiScore: 20 + Math.floor(Math.random() * 30) };
}

export default function App() {
  const [view, setView] = useState('home');
  const [role, setRole] = useState('organizer');
  const [submissions, setSubmissions] = useState(INITIAL_SUBMISSIONS);
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const isAdmin = role === 'admin';

  const navigate = useCallback(v => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRoleChange = useCallback(newRole => {
    setRole(newRole);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addSmallSubmission = useCallback(data => {
    const { potential, aiScore } = assignPotential(data.attendees);
    const entry = {
      id: Date.now(),
      title: data.eventName,
      type: 'Small',
      organizer: data.organizer,
      date: data.date,
      attendees: Number(data.attendees),
      promo: Number(data.promoCodesRequested) || null,
      status: 'Pending',
      potential,
      aiScore,
    };
    setSubmissions(prev => [entry, ...prev]);
    setLastSubmitted({ ...data, type: 'Small' });
    navigate('small-submitted');
  }, [navigate]);

  const addBigSubmission = useCallback(data => {
    const { potential, aiScore } = assignPotential(data.expectedAttendees);
    const entry = {
      id: Date.now(),
      title: data.eventTitle,
      type: 'Big',
      organizer: data.orgName,
      date: data.eventDate,
      attendees: Number(data.expectedAttendees),
      promo: null,
      status: 'Under Review',
      potential,
      aiScore,
    };
    setSubmissions(prev => [entry, ...prev]);
    setLastSubmitted({ ...data, type: 'Big' });
    navigate('big-submitted');
  }, [navigate]);

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <Navbar currentView={view} onNavigate={navigate} role={role} onRoleChange={handleRoleChange} />

      {view === 'home' && !isAdmin && <EventSelector onSelect={navigate} />}
      {view === 'home' && isAdmin && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => { setSelectedEvent(ev); navigate('admin-review'); }}
        />
      )}

      {view === 'small-form' && (
        <SmallEventForm onBack={() => navigate('home')} onSubmitted={addSmallSubmission} />
      )}
      {view === 'small-submitted' && (
        <SmallEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'small-status' && !isAdmin && (
        <SmallEventStatus onBack={() => navigate('dashboard')} />
      )}

      {view === 'big-form' && (
        <BigEventForm onBack={() => navigate('home')} onSubmitted={addBigSubmission} />
      )}
      {view === 'big-submitted' && (
        <BigEventSubmitted formData={lastSubmitted || {}} onNavigate={navigate} />
      )}
      {view === 'big-status' && !isAdmin && (
        <BigEventStatus onBack={() => navigate('dashboard')} />
      )}

      {/* Admin review detail */}
      {view === 'admin-review' && isAdmin && (
        <AdminReview event={selectedEvent} onBack={() => navigate('home')} />
      )}

      {view === 'dashboard' && (
        <Dashboard
          submissions={submissions}
          onNavigate={navigate}
          isAdmin={isAdmin}
          onSelectEvent={ev => { setSelectedEvent(ev); navigate('admin-review'); }}
        />
      )}
    </div>
  );
}
