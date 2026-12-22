import { useState, useRef, useEffect } from 'react';

// `onDark`: render the trigger for a dark/colored header (e.g. the green admin bar in split screen).
export default function NotificationBell({ notifications, onClear, onClickItem, onDark = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const count = notifications.length;

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
        className={`relative w-8 h-8 rounded-lg flex items-center justify-center bg-transparent border-none cursor-pointer transition-colors ${
          onDark ? 'hover:bg-white/15' : 'hover:bg-gray-100'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={onDark ? '#ffffff' : '#6b7280'} strokeWidth="2" strokeLinecap="round">
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
        {count > 0 && (
          <span className={`absolute -top-0.5 -right-0.5 w-4.5 h-4.5 min-w-[18px] bg-red-500 text-white ${onDark ? 'ring-2 ring-[#00875A]' : ''} text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce`}
            style={{ animationIterationCount: 3, animationDuration: '0.5s' }}
          >
            {count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:w-80 mt-2 bg-white border border-gray-200 rounded-grab-md shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">Notifications</span>
            {count > 0 && (
              <button
                onClick={() => { onClear(); setOpen(false); }}
                className="text-[10px] font-semibold text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto">
            {count === 0 && (
              <div className="px-4 py-8 text-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5" strokeLinecap="round" className="mx-auto mb-2">
                  <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 01-3.46 0" />
                </svg>
                <p className="text-xs text-gray-400">No notifications yet</p>
              </div>
            )}
            {notifications.map(n => (
              <NotificationItem key={n.id} notification={n} onClick={() => {
                if (onClickItem && n.eventData) {
                  onClickItem(n.eventData, n.id);
                  setOpen(false);
                }
              }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification, onClick }) {
  const typeConfig = {
    new: { dot: 'bg-[#00B14F]', icon: '+', iconBg: 'bg-[#00B14F]/10', iconColor: 'text-[#00B14F]' },
    success: { dot: 'bg-emerald-500', icon: '✓', iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
    warning: { dot: 'bg-amber-500', icon: '!', iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
    info: { dot: 'bg-blue-500', icon: 'i', iconBg: 'bg-blue-50', iconColor: 'text-blue-600' },
  };
  const cfg = typeConfig[notification.type] || typeConfig.info;

  return (
    <div
      className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${notification.eventData ? 'cursor-pointer' : ''}`}
      onClick={notification.eventData ? onClick : undefined}
    >
      <div className="flex items-start gap-3">
        <div className={`w-7 h-7 rounded-lg ${cfg.iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
          <span className={`text-xs font-bold ${cfg.iconColor}`}>{cfg.icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold text-gray-900">{notification.title}</p>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} shrink-0`} />
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{notification.message}</p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-[10px] text-gray-300">Just now</p>
            {notification.eventData && (
              <span className="text-[10px] font-semibold text-[#00B14F]">View →</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
