import { useState, useRef, useEffect } from 'react';
import NotificationBell from './NotificationBell';
import { GrabPartnershipLogo } from './GrabLogo';

export default function Navbar({ currentView, onNavigate, role, onRoleChange, onToggleDemo, bellNotifications, onClearBell, onClickNotification }) {
  const isAdmin = role === 'admin';
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <button
          className="flex items-center gap-2 bg-transparent border-none cursor-pointer"
          onClick={() => onNavigate('home')}
        >
          <GrabPartnershipLogo height={22} />
        </button>

        <div className="flex items-center gap-1">
          {currentView !== 'home' && (
            <button
              className="hidden sm:flex items-center px-3 py-1.5 rounded-md text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              onClick={() => onNavigate('home')}
            >
              Home
            </button>
          )}

          <button
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors bg-transparent border-none cursor-pointer ${
              currentView === 'flow' ? 'text-[#8B5CF6] bg-purple-50' : 'text-gray-500 hover:text-[#8B5CF6] hover:bg-purple-50'
            }`}
            onClick={() => onNavigate('flow')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="6" r="3"/><path d="M5 9v6"/><circle cx="5" cy="18" r="3"/><path d="M12 6h5a2 2 0 012 2v5"/><circle cx="19" cy="18" r="3"/><path d="M19 15v-3"/></svg>
            Flow
          </button>

          {/* Notification Bell */}
          <NotificationBell
            notifications={bellNotifications || []}
            onClear={onClearBell}
            onClickItem={onClickNotification}
          />

          {/* Split Screen Demo */}
          <button
            onClick={onToggleDemo}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium text-gray-500 hover:text-[#00B14F] hover:bg-green-50 transition-colors bg-transparent border-none cursor-pointer"
            title="Split screen demo mode"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18" /></svg>
            Split Screen
          </button>

          {/* Role Switcher — custom dropdown */}
          <div className="relative ml-1 pl-1 sm:ml-2 sm:pl-2 border-l border-gray-200" ref={ref}>
            <button
              onClick={() => setOpen(!open)}
              className="flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-grab-md border border-[#E5E5E5] whitespace-nowrap bg-white text-sm font-medium text-[#1C1C1C] hover:bg-[#F7F7F7] transition-colors cursor-pointer"
            >
              <span className={`w-2 h-2 rounded-full ${isAdmin ? 'bg-[#00875A]' : 'bg-grab-green'}`} />
              {isAdmin ? 'Grab Admin' : 'Organizer'}
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
            </button>

            {open && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-[#E5E5E5] rounded-grab-md shadow-grab-md overflow-hidden">
                <button
                  onClick={() => { onRoleChange('organizer'); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer border-none ${
                    !isAdmin ? 'bg-green-50 text-grab-green font-semibold' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-grab-green" />
                  Organizer View
                  {!isAdmin && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ml-auto"><path d="M3.5 8.5l3 3 6-6" /></svg>}
                </button>
                <div className="border-t border-gray-100" />
                <button
                  onClick={() => { onRoleChange('admin'); setOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer border-none ${
                    isAdmin ? 'bg-gray-50 text-gray-900 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#00875A]" />
                  Grab Admin
                  {isAdmin && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ml-auto"><path d="M3.5 8.5l3 3 6-6" /></svg>}
                </button>
              </div>
            )}
          </div>

          {/* User profile */}
          <div className="hidden min-[360px]:flex items-center gap-2.5 ml-1 pl-1 sm:ml-2 sm:pl-2 border-l border-gray-200">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm font-semibold text-gray-900">{isAdmin ? 'Admin User' : 'Sari Vong'}</p>
              <p className="text-[11px] text-gray-400">{isAdmin ? 'Grab Partnership Team' : 'Event Organizer'}</p>
            </div>
            <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-bold ${isAdmin ? 'bg-[#00875A]' : 'bg-grab-green'}`}>
              {isAdmin ? 'GA' : 'SV'}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
