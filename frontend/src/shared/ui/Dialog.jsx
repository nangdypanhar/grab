import { useEffect, useRef } from 'react';
import { Icon } from './Icon.jsx';

/* A native modal: the browser traps the focus, closes on Escape and returns the focus to the button that opened it */
export function Dialog({
  open,
  onClose,
  labelledBy,
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!open) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-autofocus]')?.focus();
    /* The second tap of a double tap must not answer the question that has just opened */
    dialog.style.pointerEvents = 'none';
    const timer = setTimeout(() => {
      dialog.style.pointerEvents = '';
    }, 400);
    return () => {
      clearTimeout(timer);
      dialog.style.pointerEvents = '';
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      {...rest}
    >
      {children}
    </dialog>
  );
}

export function DialogHead({ id, title, onClose }) {
  return (
    <div className="card-head">
      <h2 id={id} tabIndex={-1} data-autofocus>
        {title}
      </h2>
      <button className="icon-btn" type="button" onClick={onClose}>
        <Icon name="x" />
        <span className="sr">Close</span>
      </button>
    </div>
  );
}
