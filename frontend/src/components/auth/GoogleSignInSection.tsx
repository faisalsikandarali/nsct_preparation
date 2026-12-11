'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, GraduationCap, Building2, User, AlertCircle, Sparkles } from 'lucide-react';
import {
  authGoogle,
  fetchPublicPaymentConfig,
  submitAuthenticatedPaymentProof,
  updateMyProfile,
} from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { computeProfileCompletion } from '@/lib/profile-completion';
import { PaymentProofSection } from '@/components/auth/PaymentProofSection';
import { PaymentMethod, PublicPaymentConfig, UserProfile } from '@/types/nsct';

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

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

function loadGoogleGsiScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();

  const existing = document.querySelector('script[data-google-gsi="1"]');
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Google Sign-In. Please check your connection.'));
    document.head.appendChild(script);
  });
}

function GoogleLogoIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.39 3.6v2.99h3.87c2.26-2.08 3.56-5.15 3.56-8.62Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-2.99c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09C3.25 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.37-2.29V6.62H1.27A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.27 6.62l4 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export function GoogleSignInSection({
  mode = 'login',
  onOnboardingChange,
}: {
  mode?: 'login' | 'signup';
  onOnboardingChange?: (active: boolean) => void;
}) {
  const router = useRouter();
  const { setSession, logout } = useAuth();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Post-Google Onboarding State (when profile is incomplete or payment is required)
  const [onboardingToken, setOnboardingToken] = useState<string | null>(null);
  const [onboardingUser, setOnboardingUser] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [semester, setSemester] = useState('');
  const [university, setUniversity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PublicPaymentConfig | null>(null);
  const [paymentStep, setPaymentStep] = useState<'none' | 'pay' | 'done'>('none');
  const [paymentSubmittedMsg, setPaymentSubmittedMsg] = useState<string | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

  const handleGoogleClick = async () => {
    setError(null);
    if (!clientId) {
      setError(
        'Google Sign-In is not configured yet (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID). Please sign in with email & password below.'
      );
      return;
    }

    setBusy(true);
    try {
      await loadGoogleGsiScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error('Google Sign-In client could not initialize.');
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse.error || !tokenResponse.access_token) {
            setBusy(false);
            if (tokenResponse.error !== 'popup_closed_by_user') {
              setError('Google Sign-In was cancelled or failed. Please try again.');
            }
            return;
          }

          try {
            const [res, payCfg] = await Promise.all([
              authGoogle({ accessToken: tokenResponse.access_token }),
              fetchPublicPaymentConfig().catch(() => null),
            ]);
            setSession(res.token, res.user);
            if (payCfg) setPaymentConfig(payCfg);
            const completion = computeProfileCompletion(res.user);
            const needsPayment =
              Boolean(payCfg?.paymentRequired) &&
              res.user.role !== 'admin' &&
              res.user.paymentStatus !== 'approved';

            if (completion.isComplete && needsPayment) {
              router.push('/payment');
              router.refresh();
              return;
            }

            if (!completion.isComplete && res.user.role !== 'admin') {
              setOnboardingToken(res.token);
              setOnboardingUser(res.user);
              setFullName(res.user.name || '');
              setSemester(res.user.semester || '');
              setUniversity(res.user.university || '');
              onOnboardingChange?.(true);
              setBusy(false);
              return;
            }

            router.push(res.user.role === 'admin' ? '/admin' : '/dashboard');
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to complete Google Sign-In.');
            setBusy(false);
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open Google Sign-In.');
      setBusy(false);
    }
  };

  const liveCompletion = computeProfileCompletion({
    name: fullName,
    email: onboardingUser?.email || '',
    semester,
    university,
  });

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardingUser || !onboardingToken) return;
    setSaveError(null);

    if (fullName.trim().length < 2) {
      setSaveError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!semester.trim()) {
      setSaveError('Please select your current semester.');
      return;
    }
    if (university.trim().length < 2) {
      setSaveError('Please enter your university name.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateMyProfile({
        name: fullName.trim(),
        email: onboardingUser.email,
        semester: semester.trim(),
        university: university.trim(),
      });
      setSession(onboardingToken, res.user);
      const needsPayment =
        Boolean(paymentConfig?.paymentRequired) &&
        res.user.role !== 'admin' &&
        res.user.paymentStatus !== 'approved';
      if (needsPayment) {
        onOnboardingChange?.(false);
        router.push('/payment');
        router.refresh();
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save profile details.');
      setSavingProfile(false);
    }
  };

  const handleGooglePaymentProof = async (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
  }) => {
    setSaveError(null);
    setSubmittingPayment(true);
    try {
      const res = await submitAuthenticatedPaymentProof({
        paymentMethod: proof.paymentMethod,
        transactionId: proof.transactionId,
        screenshotDataUrl: proof.screenshotDataUrl,
      });
      await logout();
      setPaymentSubmittedMsg(
        res.message ||
          'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive an email.'
      );
      setPaymentStep('done');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to submit payment proof.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (onboardingUser) {
    if (paymentStep === 'done') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-elevated space-y-4 text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFEDD5] text-[#EA580C]">
              <Clock className="h-6 w-6" />
            </div>
            <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
              Approval Within 2 Hours
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {paymentSubmittedMsg}
            </p>
            <button
              type="button"
              onClick={() => {
                setOnboardingUser(null);
                setPaymentStep('none');
                onOnboardingChange?.(false);
                router.push('/login');
              }}
              className="w-full rounded-full bg-[#EA580C] px-5 py-3 text-sm font-bold text-white hover:bg-[#C2410C]"
            >
              Done
            </button>
          </div>
        </div>
      );
    }

    if (paymentStep === 'pay' && paymentConfig) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-elevated space-y-4 my-6">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
                Step 2 of 2 · Registration Payment
              </span>
              <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                Pay Fee &amp; Submit Proof
              </h2>
              <p className="text-xs text-stone-600">
                Profile saved for <strong>{onboardingUser.email}</strong>. Complete payment below to unlock your dashboard within 2 hours.
              </p>
            </div>
            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}
            <PaymentProofSection
              config={paymentConfig}
              submitting={submittingPayment}
              onSubmitProof={handleGooglePaymentProof}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="w-full max-w-lg rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-elevated space-y-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFBF1] px-3 py-1 text-xs font-bold text-[#115E59]">
              <Sparkles className="h-3.5 w-3.5" />
              Google Account Connected
            </span>
            <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
              Complete Your Profile or Jump to Dashboard
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Your Gmail (<span className="font-semibold text-[#1C1917]">{onboardingUser.email}</span>) is verified. Add your semester &amp; university to reach 100% profile completion.
            </p>
          </div>

          {/* Live Profile Completion Score Bar */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#1C1917]">Profile Completion Score</span>
              <span className="font-mono text-[#EA580C]">{liveCompletion.percent}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white border border-[#E7E0D6] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all duration-300"
                style={{ width: `${liveCompletion.percent}%` }}
              />
            </div>
            <p className="text-[11px] text-[#57534E]">
              {liveCompletion.isComplete
                ? 'All required fields filled — ready for 100% profile completion!'
                : `Remaining: ${liveCompletion.missingFields.join(', ')}`}
            </p>
          </div>

          {saveError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}

          <form onSubmit={handleCompleteProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1">
                Verified Gmail Address
              </label>
              <div className="flex items-center justify-between rounded-xl border border-[#E7E0D6] bg-stone-50 px-3.5 py-2.5 text-sm text-stone-600">
                <span className="truncate">{onboardingUser.email}</span>
                <CheckCircle2 className="h-4 w-4 text-[#0D9488] shrink-0" />
              </div>
            </div>

            <div>
              <label htmlFor="google-full-name" className="block text-xs font-bold text-[#1C1917] mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  id="google-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 pl-10 pr-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="google-semester" className="block text-xs font-bold text-[#1C1917] mb-1">
                  Current Semester
                </label>
                <div className="relative">
                  <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <select
                    id="google-semester"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 pl-10 pr-3 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  >
                    <option value="">Select semester</option>
                    {SEMESTER_OPTIONS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="google-university" className="block text-xs font-bold text-[#1C1917] mb-1">
                  University
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                  <input
                    id="google-university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g. FAST, COMSATS, UET"
                    className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 pl-10 pr-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
              >
                <span>{savingProfile ? 'Saving...' : 'Complete Profile & Open Dashboard'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {!(
                paymentConfig?.paymentRequired &&
                onboardingUser.role !== 'admin' &&
                onboardingUser.paymentStatus !== 'approved'
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    router.push('/dashboard');
                    router.refresh();
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-[#E7E0D6] bg-white px-5 py-3 text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
                >
                  Go to Dashboard
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={busy}
        className="w-full inline-flex items-center justify-center gap-3 rounded-full border border-[#D6CFC4] bg-white px-5 py-3 text-sm font-bold text-[#1C1917] shadow-xs hover:bg-[#FAF6F0] hover:border-[#EA580C]/60 transition-all disabled:opacity-60 cursor-pointer"
      >
        <GoogleLogoIcon />
        <span>
          {busy
            ? 'Connecting to Google...'
            : mode === 'signup'
            ? 'Continue with Google'
            : 'Continue with Google'}
        </span>
      </button>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <span>{error}</span>
        </div>
      )}

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#E7E0D6]" />
        <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-stone-400">
          or continue with email
        </span>
        <div className="flex-grow border-t border-[#E7E0D6]" />
      </div>
    </div>
  );
}
