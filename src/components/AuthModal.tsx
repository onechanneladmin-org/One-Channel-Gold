import { useState, FormEvent } from 'react';
import { X, Loader2, MailCheck, CheckCircle2 } from 'lucide-react';
import { sendVerification } from './EmailVerificationBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  loginUser,
  registerUser,
  forgotPassword,
  clearAuthError,
} from '../store/authSlice';

interface AuthModalProps {
  mode: 'signin' | 'register' | 'forgot';
  onClose: () => void;
  onSwitchMode: (mode: 'signin' | 'register' | 'forgot') => void;
  onSuccess?: (message: string) => void;
}

export default function AuthModal({ mode, onClose, onSwitchMode, onSuccess }: AuthModalProps) {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  /** Set after Create Account: the verification email went to `email`. */
  const [registered, setRegistered] = useState<{ email: string; signedIn: boolean } | null>(null);
  const [resendState, setResendState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');

  const isLoading = status === 'loading';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    dispatch(clearAuthError());

    if (mode === 'forgot') {
      const result = await dispatch(forgotPassword(email.trim()));
      if (forgotPassword.fulfilled.match(result)) {
        setForgotSent(true);
        onSuccess?.('Password reset email sent. Check your inbox.');
      }
      return;
    }

    if (mode === 'register') {
      if (password !== confirm) return;
      const result = await dispatch(registerUser({ name: name.trim(), email: email.trim(), password }));
      if (registerUser.fulfilled.match(result)) {
        if (result.payload.created) {
          setRegistered({ email: email.trim(), signedIn: Boolean(result.payload.authUser) });
        } else {
          onSuccess?.('This email already has a OneGold account, so we signed you in.');
          onClose();
        }
      }
      return;
    }

    const result = await dispatch(loginUser({ email: email.trim(), password }));
    if (loginUser.fulfilled.match(result)) {
      onSuccess?.('Signed in successfully.');
      onClose();
    }
  };

  const resend = async () => {
    setResendState('busy');
    const res = await sendVerification('resend');
    setResendState(res.sent ? 'sent' : 'failed');
  };

  const switchMode = (next: 'signin' | 'register' | 'forgot') => {
    dispatch(clearAuthError());
    setForgotSent(false);
    setRegistered(null);
    setResendState('idle');
    onSwitchMode(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080A0D]/85 backdrop-blur-md">
      <div className="bg-[#171A21] border border-[#C8A45D] w-full max-w-sm rounded-xl overflow-hidden shadow-2xl">
        <div className="p-5 bg-[#11141A] border-b border-white/5 flex justify-between items-center">
          <h4 className="text-sm font-black text-[#F7F4EC] uppercase tracking-wider">
            {registered ? 'Verify Your Email' : mode === 'signin' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h4>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 hover:bg-white/5 rounded-full text-[#AEB4C0] cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {registered ? (
          <div className="p-6 text-center space-y-5" role="status" aria-live="polite">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#C8A45D]/10 border border-[#C8A45D]/40 flex items-center justify-center">
              <MailCheck className="w-8 h-8 text-[#E3C27A]" strokeWidth={1.6} />
            </div>
            <div className="space-y-2">
              <h5 className="text-lg font-semibold text-[#F7F4EC]">Check your email</h5>
              <p className="text-sm leading-relaxed text-[#AEB4C0]">
                Your account is created. We&apos;ve sent a verification link to
              </p>
              <p className="text-sm font-semibold text-[#E3C27A] break-all">{registered.email}</p>
              <p className="text-sm leading-relaxed text-[#AEB4C0]">
                Open the email and click the link to verify your account.
              </p>
            </div>

            <div className="text-left rounded-lg bg-[#11141A] border border-white/5 p-3.5 space-y-1.5 text-[13px] text-[#AEB4C0]">
              <p className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#2F9D70]" />
                {registered.signedIn
                  ? 'You’re signed in and can keep shopping while you verify.'
                  : 'Once verified, sign in with your email and password.'}
              </p>
              <p className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#2F9D70]" />
                Verifying unlocks business pricing, coupons, reward points and your order history.
              </p>
              <p className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#2F9D70]" />
                Can&apos;t find it? Check your spam or promotions folder.
              </p>
            </div>

            {registered.signedIn ? (
              <button
                type="button"
                onClick={() => {
                  onSuccess?.('Welcome to OneGold! Remember to verify your email.');
                  onClose();
                }}
                className="w-full bg-[#C8A45D] hover:bg-[#E3C27A] text-[#080A0D] py-2.5 font-bold uppercase tracking-widest rounded-lg cursor-pointer"
              >
                Continue to OneGold
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="w-full bg-[#C8A45D] hover:bg-[#E3C27A] text-[#080A0D] py-2.5 font-bold uppercase tracking-widest rounded-lg cursor-pointer"
              >
                Go to Sign In
              </button>
            )}

            {registered.signedIn && (
              <div className="text-[13px] text-[#AEB4C0]/80">
                {resendState === 'sent' ? (
                  <span className="text-[#2F9D70]">A new verification email is on its way.</span>
                ) : resendState === 'failed' ? (
                  <span className="text-red-300">Couldn&apos;t resend right now. Please wait a minute and try again.</span>
                ) : (
                  <>
                    Didn&apos;t get the email?{' '}
                    <button
                      type="button"
                      onClick={resend}
                      disabled={resendState === 'busy'}
                      className="text-[#E3C27A] font-bold hover:underline cursor-pointer disabled:opacity-60 inline-flex items-center gap-1"
                    >
                      {resendState === 'busy' && <Loader2 className="w-3 h-3 animate-spin" />}
                      Resend
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="block text-[13px] text-[#AEB4C0] uppercase tracking-wider font-bold">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Your name"
                className="w-full bg-[#11141A] border border-[rgba(255,255,255,0.08)] rounded p-2.5 text-sm text-[#F7F4EC] focus:outline-none focus:border-[#C8A45D]/50"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-[13px] text-[#AEB4C0] uppercase tracking-wider font-bold">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="e.g. investor@vault.com"
              className="w-full bg-[#11141A] border border-[rgba(255,255,255,0.08)] rounded p-2.5 text-sm text-[#F7F4EC] focus:outline-none focus:border-[#C8A45D]/50"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1">
              <label className="block text-[13px] text-[#AEB4C0] uppercase tracking-wider font-bold">
                Password
              </label>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 6 : undefined}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Your password'}
                className="w-full bg-[#11141A] border border-[rgba(255,255,255,0.08)] rounded p-2.5 text-sm text-[#F7F4EC] focus:outline-none focus:border-[#C8A45D]/50"
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="block text-[13px] text-[#AEB4C0] uppercase tracking-wider font-bold">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full bg-[#11141A] border border-[rgba(255,255,255,0.08)] rounded p-2.5 text-sm text-[#F7F4EC] focus:outline-none focus:border-[#C8A45D]/50"
              />
              {confirm && confirm !== password && (
                <p className="text-xs text-red-400">Passwords don&apos;t match.</p>
              )}
            </div>
          )}

          {mode === 'signin' && (
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-[13px] text-[#C8A45D] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm leading-relaxed">
              {error}
            </div>
          )}

          {forgotSent && mode === 'forgot' && (
            <div className="p-2.5 rounded-lg bg-[#2F9D70]/10 border border-[#2F9D70]/30 text-[#2F9D70] text-sm">
              Reset email sent. Check your inbox.
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || (mode === 'register' && password !== confirm)}
            className="w-full bg-[#C8A45D] hover:bg-[#E3C27A] disabled:opacity-60 text-[#080A0D] py-2.5 font-bold uppercase tracking-widest rounded-lg cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signin' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
          </button>

          <div className="text-center text-[13px] text-[#AEB4C0]/70 pt-2 border-t border-[rgba(255,255,255,0.03)]">
            {mode === 'signin' ? (
              <p>
                No account yet?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-[#E3C27A] cursor-pointer hover:underline font-bold"
                >
                  Register
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-[#E3C27A] cursor-pointer hover:underline font-bold"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
