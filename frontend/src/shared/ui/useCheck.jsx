import { createContext, useContext } from 'react';
import { ErrorText } from './Bits.jsx';

/* The ids of the fields that have a problem */
export const FormErrors = createContext([]);

/* What an input needs to take part in the check: spread `check` on it and render `message` below it */
export function useCheck(id, error, hintId) {
  const wrong = useContext(FormErrors).includes(id);
  const described =
    [hintId, wrong && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return {
    check: {
      'data-check': id,
      'aria-invalid': wrong || undefined,
      'aria-describedby': described,
    },
    message: wrong ? <ErrorText id={`${id}-error`}>{error}</ErrorText> : null,
  };
}
