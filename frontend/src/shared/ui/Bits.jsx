import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { initials } from '../lib/format.js';
import { messageOf } from '../api/errors.js';
import { Icon } from './Icon.jsx';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';
import { Alert, AlertDescription, AlertTitle } from './shadcn/alert.jsx';
import { Badge } from './shadcn/badge.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './shadcn/empty.jsx';
import { PageSkeleton } from './PageSkeleton.jsx';

export const Tag = ({ kind, icon, children }) => (
  <Badge variant={kind || 'neutral'} className="tag">
    {icon && <Icon name={icon} />}
    {children}
  </Badge>
);

export const Avatar = ({ name, light, size }) => (
  <span
    className={`avatar${light ? ' light' : ''}${size ? ` ${size}` : ''}`}
    aria-hidden="true"
  >
    {name ? initials(name) : '?'}
  </span>
);

/* It is part of the page from the start, so it is not read out as an alarm */
export const Notice = ({ icon, title, children }) => (
  <Alert variant="warning" role={undefined} className="notice">
    <Icon name={icon} />
    {title && <AlertTitle>{title}</AlertTitle>}
    <AlertDescription className="block">{children}</AlertDescription>
  </Alert>
);

/* Text that people typed keeps its line breaks. React escapes it */
export const Lines = ({ text }) =>
  String(text ?? '')
    .split('\n')
    .map((line, i) => (
      <span key={i}>
        {i > 0 && <br />}
        {line}
      </span>
    ));

export function IconList({ items, empty }) {
  if (!items.length) return <p className="muted none">{empty}</p>;
  return (
    <ul className="duties">
      {items.map(([icon, text]) => (
        <li key={text}>
          <span className="round">
            <Icon name={icon} />
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
}

/* Nothing to show, and what to do about it. It stands in the middle of its place */
export function EmptyState({
  icon = 'inbox',
  title,
  level: Title = 'h2',
  children,
  action,
  className,
  ...rest
}) {
  return (
    <Empty className={className} {...rest}>
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="size-14 rounded-full bg-accent text-primary"
        >
          <Icon name={icon} />
        </EmptyMedia>
        <EmptyTitle>
          <Title className="text-xl">{title}</Title>
        </EmptyTitle>
        <EmptyDescription className="text-base">{children}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

export const EmptyCard = (props) => (
  <Card>
    <EmptyState {...props} />
  </Card>
);

/* stay: the page does not scroll to its top, for filters further down */
export function FilterLinks({ label, items, stay }) {
  return (
    <nav className="filters" aria-label={label}>
      {items.map(({ to, name, count, current }) => (
        <Link
          key={name}
          to={to}
          preventScrollReset={stay}
          aria-current={current ? 'true' : undefined}
        >
          {name}
          <b>{count}</b>
        </Link>
      ))}
    </nav>
  );
}

export const ErrorText = ({ id, children }) => (
  <p className="error" id={id}>
    <Icon name="circle-alert" />
    {children}
  </p>
);

/* The shape of what is coming. Screen readers hear what the page waits for, everyone else reads it when it takes long.
   page: the shape of a whole page, home, list or case. Without it, one card */
export function Loading({ label = 'Loading', page }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="loading">
      <p className={slow ? 'muted' : 'sr'} role="status">
        {slow ? 'Still loading. Thank you for your patience' : label}
      </p>
      <div className="loading-shape" aria-hidden="true">
        <PageSkeleton shape={page} />
      </div>
    </div>
  );
}

/* No answer at all is another problem than an answer that says no */
function failureOf(error) {
  if (error?.code !== 'network')
    return [
      'circle-alert',
      'Sorry, this could not be loaded',
      messageOf(error),
    ];
  if (!navigator.onLine)
    return [
      'wifi-off',
      'You seem to be offline',
      'Please check your internet connection and try again',
    ];
  return [
    'hourglass',
    'We are having trouble connecting',
    'Sorry about that. Please wait a moment and try again',
  ];
}

/* Loading and errors of a read. A failure says so and can be tried again */
export function ReadState({ query, label, page }) {
  if (!query.isError) return <Loading label={label} page={page} />;
  const [icon, title, text] = failureOf(query.error);
  return (
    <EmptyState
      role="alert"
      className="min-h-[min(60vh,480px)]"
      icon={icon}
      title={title}
      level="h1"
      action={
        <Button kind="main" onClick={() => query.refetch()}>
          Try again
        </Button>
      }
    >
      {text}
    </EmptyState>
  );
}

/* A failed action keeps the form as it is and explains what happened */
export const ActionError = ({ error }) =>
  error ? (
    <p className="error" role="alert">
      <Icon name="circle-alert" />
      {messageOf(error)}
    </p>
  ) : null;

/* Only in the demo, never in the product */
export const DemoNote = ({ children }) => (
  <p className="proto">
    <b>Demo</b> {children}
  </p>
);
