import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | Grab Partnership`;
  }, [title]);
}

/* After an action the page shows its result at the top. The heading of the result gets the focus, so it is read out */
export function focusResult() {
  setTimeout(() => {
    scrollTo(0, 0);
    document
      .querySelector('#main [data-result]')
      ?.focus({ preventScroll: true });
  }, 30);
}
