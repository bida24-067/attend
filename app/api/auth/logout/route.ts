import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionTokenFromHeaders } from '@/lib/auth';
import { jwtVerify } from 'jose';
import { revokeToken } from '@/lib/session-revocation';

const JWT_SECRET_ENV = process.env.JWT_SECRET;
if (!JWT_SECRET_ENV) {
  throw new Error('JWT_SECRET environment variable is required');
}
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_ENV);

export async function POST() {
  try {
    const token = await getSessionTokenFromHeaders();
    if (token) {
      try {
        const { payload } = await jwtVerify(token, JWT_SECRET);
        const jti = (payload as { jti?: string }).jti;
        if (jti) {
          revokeToken(jti);
        }
      } catch {
        // Token is invalid, nothing to revoke
      }
    }
  } catch {
    // Ignore errors during revocation
  }

  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
