'use client';

import { useCallback, useEffect, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { bffRequest } from '@/services/bffClient';
import { waitForAuthUser } from '@/lib/firebaseAuth';
import { useAppSelector } from '@/store/hooks';

/**
 * "Verify your email" bar for a signed-in account whose email is not verified yet
 * (BFF GET account/email-verification, resend = POST account/email-verification/send).
 * The account works without it (cart, checkout). Verifying keeps the email-linked benefits
 * (business pricing, email coupons, reward points, past orders): the BFF locks them for
 * unverified emails when `benefitsLocked` is true.
 * Guests: renders nothing and calls nothing. Dismiss hides it for this browser session.
 */
interface Status {
  error?: boolean;
  emailVerified?: boolean;
  benefitsLocked?: boolean;
  loginPromptDue?: boolean;
  refreshToken?: boolean;
}
interface SendResult {
  error?: boolean;
  sent?: boolean;
  reason?: string;
  fallback?: string;
}

const DISMISS_KEY = 'emailVerifyBarDismissed';

async function idToken(): Promise<string | null> {
  const user = auth.currentUser || (await waitForAuthUser());
  return user ? user.getIdToken() : null;
}

export async function sendVerification(reason: 'resend' | 'login'): Promise<SendResult> {
  const token = await idToken();
  if (!token) return { sent: false };
  let result: SendResult;
  try {
    result = await bffRequest<SendResult>('account/email-verification/send', {
      body: { reason },
      extraHeaders: { authorization: `Bearer ${token}` },
    });
  } catch {
    // 429 (sent a moment ago / daily limit) and network errors land here.
    return { sent: false, reason: 'failed' };
  }
  if (result?.fallback === 'client' && auth.currentUser) {
    // The store has no email sender: Firebase sends its own verification email.
    await sendEmailVerification(auth.currentUser);
    return { sent: true };
  }
  return result || { sent: false };
}

export default function EmailVerificationBar() {
  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const uid = isLoggedIn ? user?.uid || user?.email || '' : '';
  const [status, setStatus] = useState<Status | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [sendState, setSendState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');

  useEffect(() => {
    setStatus(null);
    setSendState('idle');
    if (!uid) return;
    let alive = true;
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === uid);
    } catch {
      setDismissed(false);
    }
    (async () => {
      const token = await idToken();
      if (!token || !alive) return;
      const s = await bffRequest<Status>('account/email-verification', {
        method: 'GET',
        extraHeaders: { authorization: `Bearer ${token}` },
      });
      if (!alive || !s || s.error) return;
      // The link was clicked since this token was issued: pick up email_verified now.
      if (s.emailVerified && s.refreshToken) await auth.currentUser?.getIdToken(true);
      if (!alive) return;
      setStatus(s);
      // Existing account that never got the email: send it once (the BFF allows one ever).
      if (!s.emailVerified && s.loginPromptDue) {
        const r = await sendVerification('login');
        if (alive && r.sent) setSendState('sent');
      }
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, [uid]);

  const resend = useCallback(() => {
    setSendState('busy');
    sendVerification('resend')
      .then((r) => setSendState(r.sent ? 'sent' : 'failed'))
      .catch(() => setSendState('failed'));
  }, []);

  if (!uid || !status || status.emailVerified || dismissed) return null;

  return (
    <div
      role="status"
      data-testid="email-verify-bar"
      className="border-b border-[#C8A45D]/40 bg-[#C8A45D]/10 px-4 py-2.5 text-center text-[13px] text-[#F7F4EC]"
    >
      <strong>Please verify your email{user?.email ? ` (${user.email})` : ''}.</strong>{' '}
      {status.benefitsLocked
        ? 'Your account works as usual, but business pricing, email coupons, reward points and earlier orders stay hidden until you verify.'
        : 'Your account works as usual. Soon, business pricing, email coupons, reward points and earlier orders will need a verified email.'}{' '}
      {sendState === 'sent' ? (
        <span className="font-medium">Email sent. Check your inbox and spam folder.</span>
      ) : (
        <button
          type="button"
          disabled={sendState === 'busy'}
          onClick={resend}
          className="font-semibold text-[#C8A45D] underline disabled:opacity-60"
        >
          {sendState === 'busy'
            ? 'Sending…'
            : sendState === 'failed'
              ? 'Could not send. Wait a minute and try again'
              : 'Resend verification email'}
        </button>
      )}
      <button
        type="button"
        className="ml-3 text-[#AEB4C0] underline"
        onClick={() => {
          try {
            sessionStorage.setItem(DISMISS_KEY, uid);
          } catch {}
          setDismissed(true);
        }}
      >
        Dismiss
      </button>
    </div>
  );
}
