import { GrabPartnershipLogo } from './GrabLogo';

// Ticket / boarding-pass building blocks shared by the review and submitted screens.
// Notches are circles in the page colour, so the card reads as a perforated ticket.

const PAGE_BG = '#F7F7F7';

export function Ticket({ children, className = '' }) {
  return (
    <div className={`relative bg-white rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] ${className}`}>
      {children}
    </div>
  );
}

// Ticket header: logo and status, then the event title and organizer.
// `variant="green"` is the filled band with the logo; `variant="plain"` is white, logo-free, with a tear line underneath.
export function TicketHeader({ status, title, subtitle, variant = 'green' }) {
  const plain = variant === 'plain';
  return (
    <>
      <div className={`relative rounded-t-2xl px-5 sm:px-7 pt-4 pb-5 ${plain ? 'bg-white text-gray-900' : 'overflow-hidden bg-gradient-to-br from-[#00B14F] to-[#00875A] text-white'}`}>
        {plain ? (
          // No logo here: title on the left, status pill on the right.
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-extrabold leading-tight break-words">{title || 'Untitled event'}</h2>
              {subtitle && <p className="text-sm mt-1 text-gray-500">{subtitle}</p>}
            </div>
            <div className="shrink-0 pt-1">{status}</div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 mb-4">
              <GrabPartnershipLogo height={16} color="#fff" />
              <div className="flex items-center gap-2">{status}</div>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight break-words">{title || 'Untitled event'}</h2>
            {subtitle && <p className="text-sm mt-1 text-white/80">{subtitle}</p>}
          </>
        )}
      </div>
      {plain && <TicketTear />}
    </>
  );
}

export function TicketStatus({ children, tone = 'light' }) {
  const cls = {
    light: 'bg-white text-[#00875A]',
    outline: 'bg-white/15 text-white ring-1 ring-white/30',
    draft: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    submitted: 'bg-[#00B14F]/10 text-[#00875A] ring-1 ring-[#00B14F]/30',
  }[tone];
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${cls}`}>{children}</span>;
}

// Perforated tear line with half-circle notches on both edges.
export function TicketTear() {
  return (
    <div className="relative h-7" aria-hidden>
      <span className="absolute -left-3.5 top-0 w-7 h-7 rounded-full" style={{ backgroundColor: PAGE_BG, boxShadow: 'inset -4px 0 5px -3px rgba(0,0,0,0.12)' }} />
      <span className="absolute -right-3.5 top-0 w-7 h-7 rounded-full" style={{ backgroundColor: PAGE_BG, boxShadow: 'inset 4px 0 5px -3px rgba(0,0,0,0.12)' }} />
      <div className="absolute left-6 right-6 top-1/2 border-t-2 border-dashed border-gray-200" />
    </div>
  );
}

export function TicketSection({ title, action, children, className = '' }) {
  return (
    <div className={`px-5 sm:px-7 py-4 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-3">
          {title && <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.18em]">{title}</p>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

// Boarding-pass style field: small caps label over a bold value.
export function TicketField({ label, value, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-sm font-bold break-words ${value ? 'text-gray-900' : 'text-gray-300'}`}>{value || '—'}</p>
    </div>
  );
}
