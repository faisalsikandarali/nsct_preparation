'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  fetchPublicPaymentConfig,
  submitAuthenticatedPaymentProof,
} from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { PaymentProofSection } from '@/components/auth/PaymentProofSection';
import { PaymentMethod, PublicPaymentConfig } from '@/types/nsct';

export default function PaymentPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [config, setConfig] = useState<PublicPaymentConfig | null>(null);
  const [loadingCfg, setLoadingCfg] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicPaymentConfig()
      .then((cfg) => setConfig(cfg))
      .catch(() => setError('Unable to load payment configuration.'))
      .finally(() => setLoadingCfg(false));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user && (user.role === 'admin' || user.paymentStatus === 'approved')) {
      router.replace(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [authLoading, user, router]);

  const handleSubmitProof = async (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
    couponCode?: string;
    detectedAmountPkr?: number | null;
  }) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitAuthenticatedPaymentProof({
        paymentMethod: proof.paymentMethod,
        transactionId: proof.transactionId,
        screenshotDataUrl: proof.screenshotDataUrl,
        couponCode: proof.couponCode,
        detectedAmountPkr: proof.detectedAmountPkr,
      });
      await logout();
      setSubmittedMsg(
        res.message ||
          'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive an email confirmation.'
      );
      window.setTimeout(() => {
        router.push('/');
      }, 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMsg) {
    return (
      <div className="min-h-[80vh] bg-white flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 sm:p-10 text-center shadow-sm space-y-5">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">
              Payment Proof Submitted
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Approval Within 2 Hours
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">{submittedMsg}</p>
          </div>
          <p className="text-xs text-stone-400">Redirecting you to the home page...</p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#EA580C] px-7 py-3 text-sm font-bold text-white hover:bg-[#C2410C]"
          >
            Go to Home Page Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-8 sm:py-12 px-4 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#EA580C]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
            Secure Registration Checkout
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
            Complete Your Registration Payment
          </h1>
          <p className="text-sm text-stone-600">
            {user
              ? `Account: ${user.email} — Send the fee to any account below, then submit your screenshot or Transaction ID (TID).`
              : 'Please sign in or register first to link your payment proof to your account.'}
          </p>
        </div>

        {!authLoading && !user ? (
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 text-center space-y-4">
            <Clock className="h-8 w-8 text-[#EA580C] mx-auto" />
            <p className="text-sm font-semibold text-[#1C1917]">
              Sign up or log in first to submit your payment proof.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                href="/signup"
                className="rounded-full bg-[#EA580C] px-6 py-2.5 text-sm font-bold text-white"
              >
                Create Account
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-stone-300 bg-white px-6 py-2.5 text-sm font-bold text-[#1C1917]"
              >
                Sign In
              </Link>
            </div>
          </div>
        ) : loadingCfg || !config ? (
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-10 text-center text-sm text-stone-500">
            Loading payment accounts...
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-[#DC2626]">
                {error}
              </div>
            )}
            <PaymentProofSection
              config={config}
              submitting={submitting}
              onSubmitProof={handleSubmitProof}
            />
          </div>
        )}
      </div>
    </div>
  );
}
