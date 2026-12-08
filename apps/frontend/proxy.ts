import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse, type NextProxy } from 'next/server';
import { clerkConfigured } from './auth-config';

// Everything except the landing page and the sign-in/sign-up screens needs an account.
// The draft API checks the session itself in apps/backend.
const isPublic = createRouteMatcher(['/', '/sign-in(.*)', '/sign-up(.*)', '/api(.*)']);

const withClerk = clerkMiddleware(async (auth, request) => {
  if (!isPublic(request)) await auth.protect();
}, { signInUrl: '/sign-in', signUpUrl: '/sign-up' });

export const proxy: NextProxy = (request, event) =>
  clerkConfigured() ? withClerk(request, event) : NextResponse.next();

export const config = {
  matcher: ['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|webp|png|svg|woff2?|ico)).*)', '/(api)(.*)'],
};
