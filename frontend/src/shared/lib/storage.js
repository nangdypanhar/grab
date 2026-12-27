import { AppError } from '../api/errors.js';

export const STORE_PREFIX = 'grab-demo/';

/* A versioned JSON record in localStorage. A new version starts under a new key, so old data is never misread.
   read and update are synchronous: no other tab can write between the check and the save */
export function createStore(name, version, seed) {
  const key = `${STORE_PREFIX}${name}/v${version}`;
  const write = (value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      throw new AppError(
        'storage',
        'This could not be saved in this browser. Free some space or leave private mode, then try again',
      );
    }
  };
  const read = () => {
    let value = null;
    try {
      value = JSON.parse(localStorage.getItem(key));
    } catch {
      /* unreadable: starts from the sample data again */
    }
    return value && typeof value === 'object' ? value : structuredClone(seed());
  };
  return {
    read,
    update(change) {
      const value = read();
      const result = change(value);
      write(value);
      return result;
    },
  };
}

/* Who is signed in: this tab first, so that two tabs can hold both roles. A new tab starts with the last one */
const SESSION = `${STORE_PREFIX}session`;
export const tabSession = {
  get() {
    try {
      const last = localStorage.getItem(SESSION);
      /* From now on this tab has its own session, whatever other tabs do */
      if (sessionStorage.getItem(SESSION) === null && last)
        sessionStorage.setItem(SESSION, last);
      return sessionStorage.getItem(SESSION);
    } catch {
      return null;
    }
  },
  set(id) {
    try {
      sessionStorage.setItem(SESSION, id);
      localStorage.setItem(SESSION, id);
    } catch {
      throw new AppError(
        'storage',
        'This browser blocks storage, so the demo cannot keep you signed in',
      );
    }
  },
  clear() {
    try {
      /* An empty value keeps this tab signed out while another tab stays signed in */
      sessionStorage.setItem(SESSION, '');
      localStorage.removeItem(SESSION);
    } catch {
      /* nothing was kept */
    }
  },
};

export function clearStores() {
  for (const key of Object.keys(localStorage))
    if (key.startsWith(STORE_PREFIX)) localStorage.removeItem(key);
}
