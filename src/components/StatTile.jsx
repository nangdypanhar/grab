// Headline number tile shared by the admin and organizer overviews, so both stay identical:
// white card, grey border, soft-green icon chip, big number, optional amber badge, footnote.
// Pass onClick to make the whole tile a button (shows an arrow on hover).
export const GREEN_CHIP = 'bg-[#00B14F]/10 text-[#00875A]';

export default function StatTile({ icon, tint = GREEN_CHIP, label, value, suffix, badge, foot, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group text-left bg-white border border-gray-200 rounded-grab-lg p-4 sm:p-5 flex flex-col ${onClick ? 'cursor-pointer hover:border-[#00B14F]/50 transition-colors' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-500">{label}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tint}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[32px] leading-none font-extrabold text-gray-900 tracking-tight tabular-nums">
          {value}{suffix && <span className="text-base font-semibold text-gray-400 ml-0.5">{suffix}</span>}
        </span>
        {badge && <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${badge.cls}`}>{badge.text}</span>}
      </div>
      <p className="mt-auto pt-3 text-[11px] text-gray-500 leading-snug">
        {foot}
        {onClick && <span className="text-[#00875A] font-semibold ml-1 opacity-0 group-hover:opacity-100 transition-opacity">→</span>}
      </p>
    </Tag>
  );
}
