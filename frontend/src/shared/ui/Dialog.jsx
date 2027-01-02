import { useRef } from 'react';
import { cn } from 'cn';
import {
  Dialog as Root,
  DialogContent,
  DialogTitle as Title,
} from './shadcn/dialog.jsx';
import { IconButton } from './Button.jsx';
import { Icon } from './Icon.jsx';

/* Keeps the focus inside, closes on Escape and returns the focus to the button that opened it.
   It needs a DialogTitle or a DialogHead, which gives it its name */
export function Dialog({ open, onClose, className, children, ...rest }) {
  const content = useRef(null);
  const opener = useRef(null);
  const start = (event) => {
    event.preventDefault();
    opener.current = document.activeElement;
    const node = content.current;
    (node.querySelector('[data-autofocus]') ?? node).focus();
    /* The second tap of a double tap must not answer the question that has just opened */
    node.style.pointerEvents = 'none';
    setTimeout(() => {
      node.style.pointerEvents = 'auto';
    }, 400);
  };
  const finish = (event) => {
    event.preventDefault();
    /* An action may have moved the focus to its result already */
    const at = document.activeElement;
    if (!at || at === document.body || content.current?.contains(at))
      opener.current?.focus();
  };
  return (
    <Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        ref={content}
        showCloseButton={false}
        aria-describedby={undefined}
        className={cn(
          'dialog block max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-7',
          className,
        )}
        onOpenAutoFocus={start}
        onCloseAutoFocus={finish}
        /* A press beside it would lose what the person has typed */
        onInteractOutside={(event) => event.preventDefault()}
        {...rest}
      >
        {children}
      </DialogContent>
    </Root>
  );
}

/* The question gets the focus so that it is read first, unless a field takes it */
export function DialogTitle({ focus = true, children }) {
  return (
    <Title asChild className="text-xl leading-7">
      <h2 tabIndex={-1} data-autofocus={focus || undefined}>
        {children}
      </h2>
    </Title>
  );
}

export function DialogHead({ title, onClose }) {
  return (
    <div className="card-head">
      <DialogTitle>{title}</DialogTitle>
      <IconButton variant="ghost" onClick={onClose}>
        <Icon name="x" />
        <span className="sr">Close</span>
      </IconButton>
    </div>
  );
}
