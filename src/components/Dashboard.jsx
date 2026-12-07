import { useState } from 'react';

const STATUS_STYLE = {
  Pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Approved: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  Rejected: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  'Under Review': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  Clarification: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
};

const POTENTIAL_COLOR = { High: '#10b981', Medium: '#f59e0b', Low: '#ef4444' };

export default function Dashboard({ submissions, onNavigate, isAdmin, onSelectEvent }) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? submissions
    : submissions.filter(s => s.type.toLowerCase() === filter);

  const counts = {
    all: submissions.length,
    small: submissions.filter(s => s.type === 'Small').length,
    big: submissions.filter(s => s.type === 'Big').length,
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {isAdmin ? 'All Applications' : 'My Submissions'}
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">{counts.all} total</p>
        </div>
        {!isAdmin && (
          <button
            onClick={() => onNavigate('home')}
            className="bg-grab-green text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-grab-green-dark transition-colors"
          >
            + New Submission
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4">
        {[
          { key: 'all', label: 'All' },
          { key: 'small', label: 'Small Events' },
          { key: 'big', label: 'Big Events' },
        ].map(f => (
          <button
            key={f.key}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              f.key === filter ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-100'
            }`}
            onClick={() => setFilter(f.key)}
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left font-semibold text-gray-600 px-4 py-3">Event Name</th>
                <th className="text-left font-semibold text-gray-600 px-4 py-3">Organizer</th>
                <th className="text-left font-semibold text-gray-600 px-4 py-3">Type</th>
                {isAdmin && (
                  <th className="text-left font-semibold text-gray-600 px-4 py-3">Potential</th>
                )}
                {!isAdmin && (
                  <th className="text-right font-semibold text-gray-600 px-4 py-3">Promo</th>
                )}
                <th className="text-left font-semibold text-gray-600 px-4 py-3">Status</th>
                <th className="px-4 py-3 w-14"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => {
                const isLast = i === filtered.length - 1;
                const st = STATUS_STYLE[s.status] || STATUS_STYLE.Pending;
                return (
                  <tr key={s.id} className={`hover:bg-gray-50 transition-colors ${!isLast ? 'border-b border-gray-100' : ''}`}>
                    {/* Event Name */}
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900">{s.title}</span>
                    </td>

                    {/* Organizer */}
                    <td className="px-4 py-3 text-gray-500">{s.organizer}</td>

                    {/* Type */}
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                        s.type === 'Big' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'
                      }`}>{s.type === 'Big' ? 'Big Event' : 'Small Event'}</span>
                    </td>

                    {/* Admin: Potential */}
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: POTENTIAL_COLOR[s.potential] }}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: POTENTIAL_COLOR[s.potential] }} />
                          {s.potential}
                        </span>
                      </td>
                    )}

                    {/* Organizer: Promo codes */}
                    {!isAdmin && (
                      <td className="px-4 py-3 text-right text-gray-500 tabular-nums">
                        {s.promo ?? '—'}
                      </td>
                    )}

                    {/* Status pill */}
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full border ${st.bg} ${st.text} ${st.border}`}>
                        {s.status}
                      </span>
                    </td>

                    {/* Action — eye icon */}
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => {
                          if (isAdmin) {
                            onSelectEvent(s);
                          } else {
                            onNavigate(s.type === 'Small' ? 'small-status' : 'big-status');
                          }
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-gray-400 hover:text-grab-green hover:bg-green-50 transition-colors bg-transparent border-none cursor-pointer"
                        title={isAdmin ? 'Review' : 'View'}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-3 text-center">
        Showing {filtered.length} of {submissions.length}
      </p>
    </div>
  );
}
