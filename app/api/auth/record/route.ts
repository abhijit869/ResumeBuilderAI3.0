import { authenticateRequest } from '@/lib/server-auth';
import { readRequestJson } from '@/lib/read-request-json';
import { NextRequest, NextResponse } from 'next/server';
import { logMongoAuthRecord, logMongoAuditEvent } from '@/lib/services/mongodb-service';
import { isMongoConfigured } from '@/lib/mongodb';
import { sanitizeUntrustedPromptInput } from '@/lib/security-utils';

export const dynamic = 'force-dynamic';

type AuthAction = 'login' | 'logout' | 'token_refresh' | 'failed_attempt' | 'password_reset';
type AuthStatus = 'success' | 'failure';

const ALLOWED_ACTIONS: Record<string, AuthAction> = {
  login: 'login',
  logout: 'logout',
  signup: 'login',
  account_created: 'login',
  token_refresh: 'token_refresh',
  failed_attempt: 'failed_attempt',
  password_reset: 'password_reset',
};

export async function POST(req: NextRequest) {
  const identity = await authenticateRequest(req);
  if (identity instanceof Response) return identity;

  if (!isMongoConfigured()) {
    return NextResponse.json({ recorded: false, reason: 'MongoDB not configured' }, { status: 200 });
  }

  try {
    const body = await readRequestJson(req, 8 * 1024);
    if (body instanceof Response) return body;

    if (typeof body.userId !== 'string' || typeof body.action !== 'string') {
      return NextResponse.json(
        { recorded: false, error: 'userId and action must be valid strings' },
        { status: 400 }
      );
    }

    const rawUserId = body.userId.trim();
    const rawAction = body.action.trim().toLowerCase();

    if (!rawUserId || !rawAction) {
      return NextResponse.json({ recorded: false, error: 'Missing userId or action' }, { status: 400 });
    }

    // Input sanitization and bounds checking
    if (rawUserId !== identity.uid) return NextResponse.json({ error: 'User identity mismatch.' }, { status: 403 });
    const userId = identity.uid;
    if (!Object.hasOwn(ALLOWED_ACTIONS, rawAction)) {
      return NextResponse.json({ recorded: false, error: 'Invalid auth event action.' }, { status: 400 });
    }
    const action = ALLOWED_ACTIONS[rawAction];
    const status: AuthStatus = body.status === 'failure' || body.status === 'failed' ? 'failure' : 'success';
    const sessionId = sanitizeUntrustedPromptInput(String(body.sessionId || `sess_${Date.now()}`), 128);
    const provider = sanitizeUntrustedPromptInput(String(body.provider || 'email'), 64);
    const failureReason = body.failureReason ? sanitizeUntrustedPromptInput(String(body.failureReason), 256) : undefined;

    const rawIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const ipAddress = sanitizeUntrustedPromptInput(rawIp.split(',')[0].trim(), 64);
    const rawUserAgent = req.headers.get('user-agent') || 'unknown';
    const userAgent = sanitizeUntrustedPromptInput(rawUserAgent, 256);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7-day session TTL

    // Record session tracking
    const recorded = await logMongoAuthRecord({
      userId,
      sessionId,
      ipAddress,
      userAgent,
      provider,
      action,
      status,
      failureReason,
      expiresAt,
    });

    // Record high-level audit trail
    if (action === 'login') {
      await logMongoAuditEvent({
        userId,
        action: 'account_login',
        ipHash: ipAddress.slice(0, 10),
        userAgent,
        metadata: { provider, status },
      });
    }

    return NextResponse.json({ recorded });
  } catch (err) {
    console.error('Failed to record auth event in MongoDB:', err);
    return NextResponse.json({ recorded: false, error: 'Database tracking unavailable' }, { status: 200 });
  }
}
