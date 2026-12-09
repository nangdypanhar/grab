import { useState, useEffect } from 'react';

export default function Toast({ notifications, onDismiss }) {
  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto z-[100] flex flex-col-reverse gap-2 max-w-sm">
      {notifications.map(n => (
        <ToastItem key={n.id} notification={n} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export function SplitToast({ notifications, onDismiss, side, fixed }) {
  const filtered = notifications.filter(n => n.target === side || n.target === 'both');
  if (filtered.length === 0) return null;

  return (
    <div className={`${fixed ? 'fixed' : 'absolute'} bottom-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col-reverse gap-2 w-[90%] max-w-sm`}>
      {filtered.map(n => (
        <ToastItem key={n.id} notification={n} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ notification, onDismiss }) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => onDismiss(notification.id), 300);
    }, 4000);
    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  const styles = {
    success: { bg: 'bg-emerald-50 border-emerald-200', icon: '#10b981', iconBg: 'bg-emerald-100' },
    info: { bg: 'bg-blue-50 border-blue-200', icon: '#3b82f6', iconBg: 'bg-blue-100' },
    warning: { bg: 'bg-amber-50 border-amber-200', icon: '#f59e0b', iconBg: 'bg-amber-100' },
    new: { bg: 'bg-[#00B14F]/5 border-[#00B14F]/30', icon: '#00B14F', iconBg: 'bg-[#00B14F]/10' },
  };
  const s = styles[notification.type] || styles.info;

  return (
    <div
      className={`border rounded-grab-md p-3.5 shadow-lg backdrop-blur-sm transition-all duration-300 ${s.bg} ${
        visible && !exiting ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg ${s.iconBg} flex items-center justify-center shrink-0`}>
          {notification.type === 'new' && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.icon} strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          )}
          {notification.type === 'success' && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.icon} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" /></svg>
          )}
          {notification.type === 'info' && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.icon} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
          )}
          {notification.type === 'warning' && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.icon} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-gray-900">{notification.title}</p>
          <p className="text-xs text-gray-600 mt-0.5">{notification.message}</p>
        </div>
        <button
          onClick={() => onDismiss(notification.id)}
          className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-0.5 shrink-0"
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        </button>
      </div>
    </div>
  );
}
