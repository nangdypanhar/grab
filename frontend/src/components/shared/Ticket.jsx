import { GrabPartnershipLogo } from './GrabLogo';

import { useLayoutEffect, useRef, useState } from 'react';

// Ticket / boarding-pass building blocks.
// Notches are real holes: the card is masked with a circle at both edges of every <TicketTear>,
// and a drop-shadow on the wrapper draws the outline around the cut shape.

const NOTCH = 10; // notch radius in px

export function Ticket({ children, className = '' }) {
  const ref = useRef(null);
  const [mask, setMask] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const top = el.getBoundingClientRect().top;
      const ys = [...el.querySelectorAll('[data-ticket-tear]')].map(t => {
        const r = t.getBoundingClientRect();
        return Math.round(r.top - top + r.height / 2);
      });
      if (!ys.length) { setMask(null); return; }
      const holes = ys.flatMap(y => [
        `radial-gradient(circle ${NOTCH}px at 0 ${y}px, transparent ${NOTCH - 0.5}px, #000 ${NOTCH}px)`,
        `radial-gradient(circle ${NOTCH}px at 100% ${y}px, transparent ${NOTCH - 0.5}px, #000 ${NOTCH}px)`,
      ]).join(', ');
      setMask(holes);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maskStyle = mask ? {
    WebkitMaskImage: mask, maskImage: mask,
    WebkitMaskComposite: 'source-in', maskComposite: 'intersect',
  } : undefined;

  return (
    <div className={`relative [filter:drop-shadow(0_0_0.6px_rgba(0,0,0,0.22))_drop-shadow(0_6px_14px_rgba(0,0,0,0.06))] ${className}`}>
      <div ref={ref} className="relative bg-white rounded-2xl overflow-hidden" style={maskStyle}>
        {children}
      </div>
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

// Perforated tear line; the Ticket cuts a half-circle notch at both edges level with it.
// `line={false}` keeps the notches without the dashed line (e.g. on a header/body boundary);
// `className` lets it overlap a boundary, e.g. "-my-2.5".
export function TicketTear({ line = true, className = '' }) {
  return (
    <div data-ticket-tear className={`relative h-5 ${className}`} aria-hidden>
      {line && <div className="absolute left-5 right-5 top-1/2 border-t-2 border-dashed border-gray-200" />}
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
