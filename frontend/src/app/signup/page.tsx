'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Building2,
  ArrowRight,
  Check,
  AlertCircle,
  Clock,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { authSignup, fetchPublicPaymentConfig } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import { GoogleSignInSection } from '@/components/auth/GoogleSignInSection';
import { EmailOtpVerifyCard } from '@/components/auth/EmailOtpVerifyCard';
import { PaymentProofSection } from '@/components/auth/PaymentProofSection';
import { PaymentMethod, PublicPaymentConfig } from '@/types/nsct';
import { cn } from '@/lib/cn';

const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
  'Graduate / Alumni',
];

export default function SignupPage() {
  const router = useRouter();
  const { user, loading: authLoading, setSession } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [semester, setSemester] = useState('7th Semester');
  const [university, setUniversity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleOnboarding, setGoogleOnboarding] = useState(false);
  const [pendingOtpEmail, setPendingOtpEmail] = useState<string | null>(null);
  const [pendingOtpMsg, setPendingOtpMsg] = useState<string | null>(null);
  const [pendingOtpSendCount, setPendingOtpSendCount] = useState<number>(1);
  const [paymentConfig, setPaymentConfig] = useState<PublicPaymentConfig | null>(null);
  const [signupStep, setSignupStep] = useState<'details' | 'payment' | 'pending_done'>('details');
  const [pendingPaymentMessage, setPendingPaymentMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicPaymentConfig()
      .then((cfg) => setPaymentConfig(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!authLoading && user && !googleOnboarding) {
      router.replace('/dashboard');
    }
  }, [authLoading, user, googleOnboarding, router]);

  const pwChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
  };
  const passwordStrong =
    pwChecks.length && pwChecks.upper && pwChecks.lower && pwChecks.digit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!semester.trim()) {
      setError('Please select your current semester.');
      return;
    }
    if (university.trim().length < 2) {
      setError('Please enter your university or institution name.');
      return;
    }
    if (!passwordStrong) {
      setError('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authSignup({
        name: name.trim(),
        email: email.trim(),
        semester,
        university: university.trim(),
        password,
      });
      if (res.needsPayment && res.token && res.user) {
        setSession(res.token, res.user);
        router.push('/payment');
        router.refresh();
        return;
      }
      if (res.paymentPending) {
        setPendingPaymentMessage(
          res.message ||
            'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive an email.'
        );
        setSignupStep('pending_done');
        window.setTimeout(() => {
          router.push('/');
        }, 3500);
        return;
      }
      if (res.needsVerification) {
        setPendingOtpEmail(res.email || email.trim().toLowerCase());
        setPendingOtpMsg(res.message || null);
        setPendingOtpSendCount(res.otpSendCount ?? 1);
        return;
      }
      if (res.token && res.user) {
        setSession(res.token, res.user);
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSignup = async (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
  }) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await authSignup({
        name: name.trim(),
        email: email.trim(),
        semester,
        university: university.trim(),
        password,
        paymentMethod: proof.paymentMethod,
        transactionId: proof.transactionId,
        screenshotDataUrl: proof.screenshotDataUrl,
      });
      if (res.paymentPending) {
        setPendingPaymentMessage(
          res.message ||
            'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive an email.'
        );
        setSignupStep('pending_done');
        window.setTimeout(() => {
          router.push('/');
        }, 3500);
        return;
      }
      if (res.token && res.user) {
        setSession(res.token, res.user);
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment proof.');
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
              <span className="inline-flex items-center rounded-full bg-[#0D9488] px-3 py-1 text-xs font-bold text-white">
                {paymentConfig?.paymentRequired
                  ? `Full NSCT 2027 Access · Rs. ${paymentConfig.feeAmountPkr}`
                  : 'Free Student Registration'}
              </span>
              <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight leading-[1.1] text-[#FAF6F0]">
                Prepare smarter &amp; clear HEC NSCT 2027.
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                Register with your university and semester to unlock 2,800+ MCQs, 75/25 weighted CBT mocks, Part B Prompt Writing (C1–C5), and Top 10 rankings.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 border-t border-white/10 pt-5 sm:pt-6">
            <div className="rounded-2xl bg-white/5 p-3.5 sm:p-4 border border-white/10">
              <p className="font-mono text-xl sm:text-2xl font-bold text-teal-300">2,800+</p>
              <p className="text-xs text-stone-300 mt-0.5">Core &amp; Domain MCQs</p>
            </div>
            <div className="rounded-2xl bg-white/5 p-3.5 sm:p-4 border border-white/10">
              <p className="font-mono text-xl sm:text-2xl font-bold text-orange-300">10 BS</p>
              <p className="text-xs text-stone-300 mt-0.5">Degree Tracks</p>
            </div>
          </div>
        </div>

        {/* Right Sign Up Form Card (shown first on mobile) */}
        <div className="order-1 lg:order-2 lg:col-span-7 rounded-[20px] sm:rounded-[24px] border border-[#E7E0D6] bg-white p-5 sm:p-10 shadow-sm">
          <div className="max-w-lg w-full mx-auto space-y-5 sm:space-y-6">
            {signupStep === 'pending_done' ? (
              <div className="space-y-5 text-center py-6">
                <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FFEDD5] text-[#EA580C]">
                  <Clock className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">
                    Request Sent to Admin
                  </p>
                  <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                    Account Approval Within 2 Hours
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {pendingPaymentMessage}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 text-xs text-stone-700 space-y-1">
                  <p className="font-bold flex items-center justify-center gap-1.5 text-[#0D9488]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Email Confirmation Included</span>
                  </p>
                  <p>As soon as the admin matches your payment, your account will open and you will receive an email at <strong>{email}</strong>.</p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    href="/login"
                    className="rounded-full bg-[#EA580C] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C]"
                  >
                    Go to Login
                  </Link>
                  <Link
                    href="/"
                    className="rounded-full border border-[#E7E0D6] px-6 py-2.5 text-sm font-bold text-[#1C1917] hover:border-[#EA580C]"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : signupStep === 'payment' && paymentConfig ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSignupStep('details');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#EA580C]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Account Details</span>
                </button>
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                    Step 2 of 2 · Registration Payment
                  </p>
                  <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                    Pay Fee &amp; Submit Proof
                  </h2>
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
                <PaymentProofSection
                  config={paymentConfig}
                  submitting={submitting}
                  onSubmitProof={handlePaymentSignup}
                />
              </div>
            ) : pendingOtpEmail ? (
              <EmailOtpVerifyCard
                email={pendingOtpEmail}
                initialMessage={pendingOtpMsg}
                initialSendCount={pendingOtpSendCount}
                onBack={() => {
                  setPendingOtpEmail(null);
                  setPendingOtpMsg(null);
                }}
              />
            ) : (
              <>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                Create Account
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                Register on nsctpreparation
              </h2>
              <p className="text-sm text-stone-600">
                Fill in your details below to go straight to your personal dashboard.
              </p>
            </div>

            <GoogleSignInSection mode="signup" onOnboardingChange={setGoogleOnboarding} />

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <input
                      id="signup-name"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Faisal Ali"
                      className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-4 py-3 text-base sm:text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="signup-semester"
                    className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                  >
                    Semester
                  </label>
                  <div className="relative">
                    <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <select
                      id="signup-semester"
                      required
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-4 py-3 text-base sm:text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors"
                    >
                      {SEMESTER_OPTIONS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-university"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  University / Institution Name
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="signup-university"
                    type="text"
                    required
                    autoComplete="organization"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="Government College University Faisalabad"
                    className="w-full rounded-[12px] border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-4 py-3 text-base sm:text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="signup-email"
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

              <div className="space-y-2">
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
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

                {/* Live Password Strength Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {[
                    { ok: pwChecks.length, label: '8+ characters' },
                    { ok: pwChecks.upper, label: 'Uppercase (A-Z)' },
                    { ok: pwChecks.lower, label: 'Lowercase (a-z)' },
                    { ok: pwChecks.digit, label: 'Number (0-9)' },
                  ].map((rule) => (
                    <span
                      key={rule.label}
                      className={cn(
                        'inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors',
                        rule.ok ? 'text-[#115E59] font-semibold' : 'text-stone-400'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-4 w-4 items-center justify-center rounded-full border',
                          rule.ok
                            ? 'bg-[#0D9488] border-[#0D9488] text-white'
                            : 'bg-white border-[#D6CFC4] text-transparent'
                        )}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      {rule.label}
                    </span>
                  ))}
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
                <span>
                  {submitting
                    ? 'Creating account...'
                    : paymentConfig?.paymentRequired
                    ? `Continue to Payment (Rs. ${paymentConfig.feeAmountPkr})`
                    : 'Create Account'}
                </span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="text-center text-xs text-stone-500 pt-2 border-t border-[#F3ECE1]">
              Already registered?{' '}
              <Link href="/login" className="font-bold text-[#EA580C] underline underline-offset-4">
                Sign in with email &amp; password
              </Link>
            </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
