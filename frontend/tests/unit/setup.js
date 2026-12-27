/* The mocks keep their records in localStorage. Node has no usable one, so the tests bring a plain copy */
const values = new Map();
const storage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: (key) => values.delete(key),
  clear: () => values.clear(),
};
Object.defineProperty(globalThis, 'localStorage', {
  value: storage,
  configurable: true,
});
Object.defineProperty(globalThis, 'sessionStorage', {
  value: { ...storage },
  configurable: true,
});

export const sari = {
  accountId: 'acc-sari',
  role: 'organizer',
  name: 'Sari Vong',
};
export const sophea = {
  accountId: 'acc-sophea',
  role: 'organizer',
  name: 'Sophea M.',
};
export const dara = {
  accountId: 'acc-dara',
  role: 'reviewer',
  name: 'Dara K.',
};
