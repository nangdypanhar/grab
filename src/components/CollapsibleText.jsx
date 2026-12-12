import { useState } from 'react';

// A labelled block of text whose label toggles it open or closed. Open by default.
export default function CollapsibleText({
  label,
  text,
  defaultOpen = true,
  labelClass = 'text-[10px] font-bold text-gray-400 uppercase tracking-wide',
  textClass = 'text-xs text-gray-600 leading-relaxed',
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 bg-transparent border-none p-0 cursor-pointer text-left group"
      >
        <span className={`${labelClass} group-hover:text-gray-600 transition-colors`}>{label}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`shrink-0 text-gray-400 group-hover:text-gray-600 transition-transform ${open ? 'rotate-180' : ''}`}><path d="M4 6l4 4 4-4" /></svg>
      </button>
      {open && <p className={`${textClass} whitespace-pre-wrap mt-1.5`}>{text}</p>}
    </div>
  );
}
