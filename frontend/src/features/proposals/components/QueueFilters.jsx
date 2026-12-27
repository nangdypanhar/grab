import { useEffect, useRef } from 'react';
import { Button, Icon } from '@/shared/ui/index.js';
import { NO_FILTERS, WHEN } from '../model.js';

function Pick({ id, label, any, options, value, onChange }) {
  return (
    <div className={`pick-one${value ? ' is-on' : ''}`}>
      <label className="sr" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{any}</option>
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

const Day = ({ id, label, value, onChange }) => (
  <label className="day" htmlFor={id}>
    {label}
    <input
      id={id}
      type="date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);

/* The address holds the text a moment after it was typed. The field keeps its own text while someone writes,
   and follows the address when a link or "Clear filters" changed it */
function SearchText({ q, hint, onChange }) {
  const input = useRef(null);
  useEffect(() => {
    if (document.activeElement !== input.current) input.current.value = q;
  }, [q]);
  return (
    <div className="search-in">
      <label className="sr" htmlFor="queue-q">
        Search in the table
      </label>
      <Icon name="search" />
      <input
        ref={input}
        id="queue-q"
        type="search"
        placeholder={hint}
        autoComplete="off"
        defaultValue={q}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/* scores: [value, name] of the bands. reviewers: [id, name]. Organizers have neither */
export function QueueFilters({
  view,
  scores,
  reviewers,
  hint = 'Event, organization or contact',
  onChange,
}) {
  const isFiltered = Object.keys(NO_FILTERS).some(
    (key) => key !== 'stages' && view[key],
  );
  return (
    <div className="sift" role="search" aria-label="Filter the table">
      <SearchText hint={hint} q={view.q} onChange={(q) => onChange({ q })} />
      <Pick
        id="when"
        label="Event date"
        any="Any event date"
        options={['30', '90', 'past', 'none', 'custom'].map((key) => [
          key,
          WHEN[key],
        ])}
        value={view.when}
        onChange={(when) => onChange({ when, from: '', to: '' })}
      />
      {view.when === 'custom' && (
        <div className="days">
          <Day
            id="from"
            label="From"
            value={view.from}
            onChange={(from) => onChange({ from })}
          />
          <Day
            id="to"
            label="To"
            value={view.to}
            onChange={(to) => onChange({ to })}
          />
        </div>
      )}
      {scores && (
        <Pick
          id="score"
          label="AI score"
          any="Any AI score"
          options={[...scores, ['none', 'No score']]}
          value={view.score}
          onChange={(score) => onChange({ score })}
        />
      )}
      {reviewers && (
        <Pick
          id="reviewer"
          label="Reviewer"
          any="Any reviewer"
          options={[...reviewers, ['none', 'Not assigned']]}
          value={view.reviewer}
          onChange={(reviewer) => onChange({ reviewer, mine: false })}
        />
      )}
      {isFiltered && (
        <Button kind="quiet" icon="x" onClick={() => onChange(NO_FILTERS)}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
