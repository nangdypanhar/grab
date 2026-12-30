import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from '../config/config.js';

export const SESSION_COOKIE = 'grab_session';
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

const EVALUATIONS = '/api/v1/proposal-evaluations';

export const hostOf = (request: Request) => (request.host ?? '').toLowerCase();

/** The portal page that sent this request, or null. */
export function originOf(request: Request, config: AppConfig): string | null {
  const origin = request.headers.origin;
  if (!origin) return null;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.host !== hostOf(request) || !config.portals.has(url.host))
    return null;
  if (config.production && url.protocol !== 'https:') return null;
  return url.origin;
}

/**
 * CSRF protection: a browser names the page it sends a write from. It has to be the portal itself.
 * Runs before any body is read, so a forged upload is refused unread.
 */
export const guardRequests =
  (config: AppConfig) =>
  (request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'no-store');
    // Evaluations read no cookie, so there is nothing for another site to ride on.
    // Remove this exception when they ask for a sign-in
    const path = request.path.toLowerCase();
    const usesCookie =
      path !== EVALUATIONS && !path.startsWith(`${EVALUATIONS}/`);
    if (!SAFE.has(request.method) && usesCookie && !originOf(request, config)) {
      response.status(403).json({
        message:
          'This request did not come from the portal. Reload the page and try again',
      });
      return;
    }
    next();
  };

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name)
      return part.slice(at + 1).trim() || null;
  }
  return null;
}
