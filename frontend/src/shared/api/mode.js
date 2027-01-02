/* The one switch between the local demo and a real backend. Each feature reads it in its api.js */
export const isMock = (import.meta.env?.VITE_DATA_MODE ?? 'mock') !== 'live';
