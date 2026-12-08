import { getAuth } from '@clerk/express';
import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export interface SessionLocals {
  owner: string;
  signedIn?: boolean;
}

export function createSessionMiddleware(clerkEnabled: boolean): RequestHandler {
  return (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'GET' && req.get('sec-fetch-site') === 'cross-site') {
      res.status(403).json({ error: 'Cross-site requests are disabled.' });
      return;
    }
    if (clerkEnabled) {
      const { userId } = getAuth(req);
      if (userId) {
        res.locals.owner = 'account:' + userId;
        res.locals.signedIn = true;
        next();
        return;
      }
      const expired = req.get('authorization') || /(?:^|;\s*)__session(?:_[^=;]+)?=/.test(req.headers.cookie ?? '');
      res.status(401).json({ error: expired ? 'Your account session expired. Sign in again.' : 'Sign in to continue.' });
      return;
    }
    // Browser-only guest drafts exist only when Clerk is not configured (local development).
    const cookie = req.headers.cookie?.match(/(?:^|;\s*)design_lab=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:;|$)/)?.[1];
    res.locals.owner = cookie ?? randomUUID();
    if (!cookie && req.method === 'GET') res.cookie('design_lab', res.locals.owner, {
      httpOnly: true, sameSite: 'lax', secure: req.get('x-forwarded-proto') === 'https',
      maxAge: 180 * 86400000, path: '/',
    });
    if (!cookie && req.method !== 'GET') {
      res.status(401).json({ error: 'Reload the lab to start a browser session.' });
      return;
    }
    next();
  };
}
