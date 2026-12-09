import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { cookies } from 'next/headers';
import { clerkConfigured } from '../auth-config';

const apiBase = `http://127.0.0.1:${process.env.LAB_API_PORT ?? 4101}/api`;

/**
 * GET from the lab API while rendering on the server, as the signed-in user, so pages arrive
 * with their data instead of waiting for Clerk to load in the browser. Returns null when the
 * request fails; callers show an unavailable state.
 */
export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const headers: Record<string, string> = {};
    if (clerkConfigured()) {
      const token = await (await auth()).getToken();
      if (!token) return null;
      headers.Authorization = `Bearer ${token}`;
    } else {
      // Guest mode: the API identifies the browser by its session cookie.
      const guest = (await cookies()).get('design_lab');
      if (guest) headers.Cookie = `design_lab=${guest.value}`;
    }
    const response = await fetch(`${apiBase}${path}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    return response.ok ? await response.json() as T : null;
  } catch {
    return null;
  }
}

export type LabProgress = Record<string, 'attempted' | 'solved'>;

/** Attempted and solved status per lab slug, or null when it cannot be read. */
export async function getProgress() {
  return (await apiGet<{ labs: LabProgress }>('/progress'))?.labs ?? null;
}
