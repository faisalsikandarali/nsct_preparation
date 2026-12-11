'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { authLogin, fetchPublicPaymentConfig, resubmitPaymentProof } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import { GoogleSignInSection } from '@/components/auth/GoogleSignInSection';
import { EmailOtpVerifyCard } from '@/components/auth/EmailOtpVerifyCard';
import { PaymentProofSection } from '@/components/auth/PaymentProofSection';
import { PaymentMethod, PublicPaymentConfig } from '@/types/nsct';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, setSession } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleOnboarding, setGoogleOnboarding] = useState(false);
  const [pendingOtpEmail, setPendingOtpEmail] = useState<string | null>(null);
  const [pendingOtpMsg, setPendingOtpMsg] = useState<string | null>(null);
  const [rejectedPaymentMsg, setRejectedPaymentMsg] = useState<string | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PublicPaymentConfig | null>(null);
  const [resubmitDoneMsg, setResubmitDoneMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && !googleOnboarding) {
      router.replace(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [authLoading, user, googleOnboarding, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authLogin({ email: trimmedEmail, password });
      setSession(res.token, res.user);
      router.push(res.user.role === 'admin' ? '/admin' : '/dashboard');
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to log in. Please try again.';
      if (msg.toLowerCase().includes('verify your email first')) {
        setPendingOtpEmail(trimmedEmail);
        setPendingOtpMsg(msg);
      } else if (msg.toLowerCase().includes('rejected')) {
        setRejectedPaymentMsg(msg);
        fetchPublicPaymentConfig()
          .then((cfg) => setPaymentConfig(cfg))
          .catch(() => {});
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmitProof = async (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
  }) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await resubmitPaymentProof({
        email: email.trim(),
        password,
        paymentMethod: proof.paymentMethod,
        transactionId: proof.transactionId,
        screenshotDataUrl: proof.screenshotDataUrl,
      });
      setRejectedPaymentMsg(null);
      setResubmitDoneMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resubmit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-14">
      <div className="grid gap-5 sm:gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left Branded Showcase Column (shown below form on mobile) */}
        <div className="order-2 lg:order-1 lg:col-span-5 rounded-[20px] sm:rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-5 sm:p-10 text-[#FAF6F0] flex flex-col justify-between gap-6 sm:gap-10 shadow-elevated">
          <div className="space-y-4 sm:space-y-6">
            <BrandMark inverted size="lg" showTagline />
            <div className="space-y-2.5 sm:space-y-3 pt-1 sm:pt-2">
              <span className="inline-flex items-center rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold text-white">
                Email &amp; Password Sign In
              </span>
              <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight leading-[1.1] text-[#FAF6F0]">
                Pick up right where you left off.
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                Sign in with your registered email and password to open your readiness dashboard, weighted mocks, and topic coverage across all 10 areas.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 sm:space-y-3 text-xs sm:text-sm text-stone-200 border-t border-white/10 pt-5 sm:pt-6">
            {[
              'Per-area accuracy & 149-topic readiness tracker',
              'Timed 100-MCQ mocks weighted like the official paper',
              'Detailed Big-O, SQL, OS & networking explanations',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Sign In Form Card (shown first on mobile) */}
        <div className="order-1 lg:order-2 lg:col-span-7 rounded-[20px] sm:rounded-[24px] border border-[#E7E0D6] bg-white p-5 sm:p-10 shadow-sm flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-5 sm:space-y-6">
            {resubmitDoneMsg ? (
              <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 space-y-3 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#0D9488] mx-auto" />
                <h2 className="font-heading text-xl font-bold text-[#1C1917]">Proof Resubmitted</h2>
                <p className="text-sm text-stone-700">{resubmitDoneMsg}</p>
                <button
                  type="button"
                  onClick={() => setResubmitDoneMsg(null)}
                  className="rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white"
                >
                  Back to Login
                </button>
              </div>
            ) : rejectedPaymentMsg && paymentConfig ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-[#DC2626] space-y-1">
                  <p className="font-bold">Payment Verification Rejected</p>
                  <p>{rejectedPaymentMsg}</p>
                </div>
                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
                    {error}
                  </div>
                )}
                <PaymentProofSection
                  config={paymentConfig}
                  submitting={submitting}
                  onSubmitProof={handleResubmitProof}
                  submitLabel="Resubmit Payment Proof"
                />
                <button
                  type="button"
                  onClick={() => setRejectedPaymentMsg(null)}
                  className="text-xs font-bold text-stone-500 hover:text-[#EA580C]"
                >
                  Cancel &amp; Back to Login
                </button>
              </div>
            ) : pendingOtpEmail ? (
              <EmailOtpVerifyCard
                email={pendingOtpEmail}
                initialMessage={pendingOtpMsg}
                onBack={() => {
                  setPendingOtpEmail(null);
                  setPendingOtpMsg(null);
                }}
              />
            ) : (
              <>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                Student &amp; Candidate Portal
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                Sign in to nsctpreparation
              </h2>
              <p className="text-sm text-stone-600">
                Enter your email and password to go directly to your dashboard.
              </p>
            </div>

            <GoogleSignInSection mode="login" onOnboardingChange={setGoogleOnboarding} />

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Faisal@example.com"
                    className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-4 py-3 text-base sm:text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-11 py-3 text-base sm:text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-[#1C1917]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-[#DC2626]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="pt-4 border-t border-[#F3ECE1] space-y-3">
              <div className="rounded-2xl border border-orange-200 bg-[#FFEDD5]/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-medium text-stone-700">
                  Not registered yet?
                </span>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-[#1C1917] px-4 py-2 sm:py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors"
                >
                  <span>Register Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
