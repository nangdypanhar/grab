import { isMock } from '../api/mode.js';

/* The sample proposals are written around this day. A fixed day keeps "waiting 3 days" and "in 15 days" true */
const DEMO_DAY = '2026-12-26';
export const now = () => {
  const real = new Date().toISOString();
  return isMock ? `${DEMO_DAY}${real.slice(10)}` : real;
};
export const today = () => now().slice(0, 10);

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const DAY = 864e5;
const dateOf = (value) => value.slice(0, 10);

export function dateParts(value) {
  const [year, month, date] = dateOf(value).split('-').map(Number);
  return { year, month: MONTHS[month - 1], date };
}
export function day(value) {
  const { year, month, date } = dateParts(value);
  return `${date}\u00a0${month}\u00a0${year}`;
}
/* The day of a moment, in the time of the reader. A value without a time stays that date */
export function localDay(value) {
  if (value.length <= 10) return day(value);
  const at = new Date(value);
  return `${at.getDate()}\u00a0${MONTHS[at.getMonth()]}\u00a0${at.getFullYear()}`;
}
/* 04:00AM, in the time of the reader. Empty for a value without a time */
export function clock(value) {
  if (value.length <= 10) return '';
  const at = new Date(value);
  const two = (n) => String(n).padStart(2, '0');
  const hour = at.getHours();
  return `${two(hour % 12 || 12)}:${two(at.getMinutes())}${hour < 12 ? 'AM' : 'PM'}`;
}
/* 11 Dec 2026, 04:00AM */
export const dayTime = (value) =>
  [localDay(value), clock(value)].filter(Boolean).join(', ');
/* Today, Yesterday or 11 Dec 2026 */
export function dayName(value) {
  const name = localDay(value);
  if (name === localDay(now())) return 'Today';
  const before = new Date(Date.parse(now()) - DAY).toISOString();
  return name === localDay(before) ? 'Yesterday' : name;
}
export const daysBetween = (from, to = today()) =>
  Math.round((Date.parse(dateOf(to)) - Date.parse(dateOf(from))) / DAY);
export const addDays = (value, n) =>
  new Date(Date.parse(dateOf(value)) + n * DAY).toISOString().slice(0, 10);

export const num = (n) => Number(n).toLocaleString('en-US');
export const usd = (n) => `$${num(n)}`;
export const many = (n, one, more = `${one}s`) =>
  `${num(n)}\u00a0${n === 1 ? one : more}`;
export const listOf = (items) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
export const sum = (items) => items.reduce((a, b) => a + b, 0);
export const capitalize = (text) =>
  text.charAt(0).toUpperCase() + text.slice(1);
export const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
export const megabytes = (bytes) =>
  bytes < 1e5 ? 'Under 0.1 MB' : `${(bytes / 1e6).toFixed(1)} MB`;
