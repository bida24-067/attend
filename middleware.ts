import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSessionFromRequest } from './lib/auth';

const PUBLIC_ROUTES = ['/', '/api/auth/login', '/api/auth/logout', '/api/auth/me', '/api/auth/change-password'];
const ROLE_PATH_PREFIXES: Record<string, string> = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ROUTES.includes(pathname) || pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon')) {
    return NextResponse.next();
  }

  const session = await getSessionFromRequest(request);

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const loginUrl = new URL('/', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Enforce password reset before accessing any portal or non-auth API
  if (
    session.must_change_password &&
    pathname !== '/reset-password' &&
    !pathname.startsWith('/api/auth/')
  ) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Password reset required before accessing this resource.' },
        { status: 403 }
      );
    }
    const resetUrl = new URL('/reset-password', request.url);
    return NextResponse.redirect(resetUrl);
  }

  if (pathname === '/reset-password') {
    return NextResponse.next();
  }

  const expectedPrefix = ROLE_PATH_PREFIXES[session.role];
  if (expectedPrefix && !pathname.startsWith(expectedPrefix) && !pathname.startsWith('/api/')) {
    const roleUrl = new URL(expectedPrefix, request.url);
    return NextResponse.redirect(roleUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
