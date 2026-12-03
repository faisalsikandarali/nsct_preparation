'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Clock, Mail, RefreshCw } from 'lucide-react';
import { authResendOtp, authVerifyOtp } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';

const OTP_TTL_SECONDS = 120;

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function EmailOtpVerifyCard({
  email,
  initialMessage,
  onBack,
}: {
  email: string;
  initialMessage?: string | null;
  onBack: () => void;
}) {
  const router = useRouter();
  const { setSession } = useAuth();

  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    initialMessage || `A 6-digit verification code has been sent to ${email}.`
  );

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const isExpired = secondsLeft <= 0;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isExpired) {
      setError('OTP code has expired after 2 minutes. Please click Resend OTP Code.');
      return;
    }
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP code from your email.');
      return;
    }

    setVerifying(true);
    try {
      const res = await authVerifyOtp({ email, otp: cleanOtp });
      setSession(res.token, res.user);
      router.push(res.user.role === 'admin' ? '/admin' : '/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify OTP.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      const res = await authResendOtp({ email });
      setSecondsLeft(OTP_TTL_SECONDS);
      setOtp('');
      setInfo(res.message || `A new 6-digit code has been sent to ${email} (valid for 2 minutes).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
            <Mail className="h-3.5 w-3.5" /> Email Verification Required
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold tabular-nums border ${
              isExpired
                ? 'border-red-200 bg-red-50 text-[#DC2626]'
                : secondsLeft <= 30
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-teal-200 bg-[#CCFBF1]/70 text-[#115E59]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {isExpired ? 'Expired (00:00)' : `Expires in ${formatMmSs(secondsLeft)}`}
          </span>
        </div>

        <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
          Enter 6-Digit OTP Code
        </h2>
        <p className="text-sm text-stone-600">
          We sent a 2-minute verification code to <strong className="text-[#1C1917]">{email}</strong>. Check your inbox (and spam folder).
        </p>
      </div>

      {info && !isExpired && (
        <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-[#CCFBF1]/60 px-3.5 py-2.5 text-xs text-[#115E59]">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{info}</span>
        </div>
      )}

      {isExpired && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Your 2-minute OTP code has expired. Click <strong>Resend OTP Code</strong> below to get a new code.</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="otp-code-input"
            className="block text-xs font-bold uppercase tracking-wider text-stone-600"
          >
            6-Digit Verification Code
          </label>
          <input
            id="otp-code-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            disabled={isExpired}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.4em] text-[#1C1917] placeholder:text-stone-300 focus:border-[#EA580C] focus:bg-white focus:outline-none disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={verifying || isExpired}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
        >
          <span>{verifying ? 'Verifying Code...' : isExpired ? 'OTP Expired — Resend Below' : 'Verify Email & Open Dashboard'}</span>
          {!isExpired && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7E0D6] text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-[#1C1917]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Use different email</span>
        </button>

        <button
          type="button"
          disabled={resending}
          onClick={handleResend}
          className="inline-flex items-center gap-1 font-bold text-[#EA580C] hover:underline disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
          <span>{resending ? 'Sending...' : 'Resend OTP Code'}</span>
        </button>
      </div>
    </div>
  );
}
