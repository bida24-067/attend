import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest } from 'next/server';
import { isTokenRevoked } from './session-revocation';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error(
      'JWT_SECRET environment variable is required. Set it in your environment variables.'
    );
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  [key: string]: unknown;
  userId: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
  email?: string;
  fullName?: string;
  studentCode?: string;
  formLevel?: string;
  jti?: string; // unique token ID for revocation
  issuedAt?: number;
  must_change_password?: boolean;
}

export async function signSession(payload: Omit<SessionPayload, 'jti' | 'issuedAt'>): Promise<string> {
  const jti = crypto.randomUUID();
  return await new SignJWT({ ...payload, jti, issuedAt: Date.now() })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .setJti(jti)
    .sign(getJwtSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const session = payload as unknown as SessionPayload;

    // Check if the token has been revoked
    if (session.jti && isTokenRevoked(session.jti)) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

/** Read the session token from a Next.js request (middleware context). */
export function getSessionTokenFromRequest(request: NextRequest): string | undefined {
  return request.cookies.get('gis_session')?.value ?? undefined;
}

/** Read the session token from next/headers cookies (route handler context). */
export async function getSessionTokenFromHeaders(): Promise<string | undefined> {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  return cookieStore.get('gis_session')?.value;
}

/** Get the verified session from a request (middleware). */
export async function getSessionFromRequest(
  request: NextRequest
): Promise<SessionPayload | null> {
  const token = getSessionTokenFromRequest(request);
  if (!token) return null;
  return await verifySession(token);
}

/** Get the verified session from next/headers (route handlers). */
export async function getSession(): Promise<SessionPayload | null> {
  const token = await getSessionTokenFromHeaders();
  if (!token) return null;
  return await verifySession(token);
}

/** Set the session cookie on a NextResponse (middleware). */
export function setSessionCookieOnResponse(
  response: NextResponseType,
  token: string
): void {
  response.cookies.set('gis_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** Set the session cookie using next/headers (route handlers). */
export async function setSessionCookie(token: string): Promise<void> {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  cookieStore.set('gis_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  cookieStore.delete('gis_session');
}

export const ROLE_ROUTES: Record<string, string> = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

type NextResponseType = {
  cookies: {
    set: (name: string, value: string, opts?: Record<string, unknown>) => void;
  };
};
