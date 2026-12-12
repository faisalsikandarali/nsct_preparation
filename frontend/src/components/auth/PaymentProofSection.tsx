'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileImage,
  Loader2,
  MailCheck,
  ShieldCheck,
  Tag,
  Upload,
} from 'lucide-react';
import { validatePaymentCoupon } from '@/lib/api-client';
import { extractTransactionIdFromImage } from '@/lib/payment-ocr';
import {
  PaymentAccountItem,
  PaymentMethod,
  PublicPaymentConfig,
} from '@/types/nsct';
import { PaymentBrandIcon } from '@/components/ui/PaymentBrandIcon';
import { cn } from '@/lib/cn';

interface PaymentProofSectionProps {
  config: PublicPaymentConfig;
  submitting: boolean;
  onSubmitProof: (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
    couponCode?: string;
    detectedAmountPkr?: number | null;
  }) => void;
  submitLabel?: string;
}

export function PaymentProofSection({
  config,
  submitting,
  onSubmitProof,
  submitLabel = 'Submit Registration & Payment Proof',
}: PaymentProofSectionProps) {
  const accounts = useMemo<PaymentAccountItem[]>(() => {
    if (Array.isArray(config.accounts) && config.accounts.length > 0) {
      return config.accounts;
    }
    const fallback: PaymentAccountItem[] = [];
    if (config.jazzCashNumber) {
      fallback.push({
        id: 'acc-jc',
        provider: 'jazzcash',
        accountTitle: config.jazzCashTitle || 'JazzCash Account',
        accountNumber: config.jazzCashNumber,
      });
    }
    if (config.easyPaisaNumber) {
      fallback.push({
        id: 'acc-ep',
        provider: 'easypaisa',
        accountTitle: config.easyPaisaTitle || 'EasyPaisa Account',
        accountNumber: config.easyPaisaNumber,
      });
    }
    return fallback;
  }, [config]);

  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts[0]?.id || ''
  );
  const selectedAccount =
    accounts.find((a) => a.id === selectedAccountId) ?? accounts[0];
  const method: PaymentMethod = selectedAccount?.provider ?? 'jazzcash';

  const [showProofForm, setShowProofForm] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [detectedAmountPkr, setDetectedAmountPkr] = useState<number | null>(null);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPkr: number;
    finalAmountPkr: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const payableAmount = appliedCoupon ? appliedCoupon.finalAmountPkr : config.feeAmountPkr;

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    setCouponError(null);
    if (!clean) return;
    setCouponLoading(true);
    try {
      const res = await validatePaymentCoupon(clean);
      setAppliedCoupon({
        code: res.code,
        discountPkr: res.discountPkr,
        finalAmountPkr: res.finalAmountPkr,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setLocalError(null);
    if (!file) return;

    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setLocalError('Please upload a PNG, JPG, or WebP payment screenshot.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setLocalError('Screenshot must be 4 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setScreenshotDataUrl(dataUrl);
      setOcrScanning(true);
      setOcrStatus('Scanning screenshot to extract Transaction ID (TID)...');
      const result = await extractTransactionIdFromImage(dataUrl);
      setOcrScanning(false);
      setDetectedAmountPkr(result.detectedAmountPkr);
      if (result.transactionId && result.detectedAmountPkr) {
        setTransactionId(result.transactionId);
        setOcrStatus(
          `Auto-detected TID: ${result.transactionId} · Amount: Rs. ${result.detectedAmountPkr}`
        );
      } else if (result.transactionId) {
        setTransactionId(result.transactionId);
        setOcrStatus(`Auto-detected TID: ${result.transactionId}`);
      } else if (result.detectedAmountPkr) {
        setOcrStatus(
          `Auto-detected Amount: Rs. ${result.detectedAmountPkr} — please enter TID below.`
        );
      } else {
        setOcrStatus('Could not auto-read TID from image — please enter your TID below.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanTid = transactionId.trim().toUpperCase();
    if (!screenshotDataUrl && cleanTid.length < 5) {
      setLocalError(
        'Please upload your payment screenshot or enter a valid Transaction ID (TID).'
      );
      return;
    }
    onSubmitProof({
      paymentMethod: method,
      transactionId: cleanTid,
      screenshotDataUrl,
      couponCode: appliedCoupon?.code,
      detectedAmountPkr,
    });
  };

  return (
    <div className="space-y-4">
      {/* Crisp White Checkout Summary Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3.5">
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-stone-400">
              One-Time Registration Fee
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-heading text-3xl font-extrabold text-[#1C1917]">
                Rs. {payableAmount.toLocaleString()}
              </span>
              <span className="text-xs font-bold text-stone-500">PKR</span>
              {appliedCoupon && (
                <span className="text-xs font-mono line-through text-stone-400">
                  Rs. {config.feeAmountPkr.toLocaleString()}
                </span>
              )}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Full NSCT 2027 Access
          </span>
        </div>

        {/* Trust Micro-Badges */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-stone-600">
          <div className="flex items-center gap-1.5 rounded-xl bg-stone-50 px-2.5 py-2">
            <Clock className="h-3.5 w-3.5 text-[#EA580C] shrink-0" />
            <span>2-Hr Approval</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-stone-50 px-2.5 py-2">
            <MailCheck className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
            <span>Email Alert</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-stone-50 px-2.5 py-2">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
            <span>Verified Safe</span>
          </div>
        </div>

        {config.instructions && (
          <p className="text-xs text-stone-600 leading-relaxed">{config.instructions}</p>
        )}

        {/* Coupon Code Box */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-[#EA580C]" />
              Have a Coupon / Discount Code?
            </span>
            {appliedCoupon && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                {appliedCoupon.code} (-Rs. {appliedCoupon.discountPkr})
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter coupon code (e.g. NSCT100)"
              className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-mono uppercase focus:border-[#EA580C] focus:outline-none"
            />
            <button
              type="button"
              disabled={couponLoading || !couponInput.trim()}
              onClick={handleApplyCoupon}
              className="rounded-lg bg-[#1C1917] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50"
            >
              {couponLoading ? 'Checking...' : 'Apply'}
            </button>
          </div>
          {couponError && <p className="text-[11px] font-semibold text-[#DC2626]">{couponError}</p>}
        </div>

        {/* Dynamic Payment Accounts (JazzCash, EasyPaisa, Banks) */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Select Account &amp; Send Rs. {payableAmount.toLocaleString()}
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            {accounts.map((acc) => {
              const isSelected = selectedAccount?.id === acc.id;
              const providerLabel =
                acc.provider === 'jazzcash'
                  ? 'JazzCash'
                  : acc.provider === 'easypaisa'
                  ? 'EasyPaisa'
                  : acc.bankName || 'Bank Transfer';
              return (
                <div
                  key={acc.id}
                  onClick={() => setSelectedAccountId(acc.id)}
                  className={cn(
                    'rounded-xl border p-3.5 transition-all cursor-pointer bg-white',
                    isSelected
                      ? 'border-[#EA580C] ring-2 ring-[#EA580C]/15 shadow-xs'
                      : 'border-stone-200 hover:border-stone-300'
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PaymentBrandIcon provider={acc.provider} className="h-9 w-9 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1C1917] truncate">
                          {providerLabel}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {acc.accountTitle || 'Account Title'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleCopy(acc.accountNumber, acc.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-100 shrink-0"
                    >
                      {copiedKey === acc.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === acc.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 px-3 py-2">
                    <span className="font-mono text-sm font-bold text-[#1C1917]">
                      {acc.accountNumber}
                    </span>
                    {acc.iban && (
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleCopy(acc.iban!, `${acc.id}-iban`);
                        }}
                        className="text-[10px] font-mono font-semibold text-stone-600 hover:text-[#EA580C]"
                      >
                        IBAN: {acc.iban}{' '}
                        {copiedKey === `${acc.id}-iban` ? '✓' : '(Copy)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!showProofForm ? (
        <button
          type="button"
          onClick={() => setShowProofForm(true)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Yes, I Have Paid — Submit Proof</span>
        </button>
      ) : (
        <form
          onSubmit={handleFinalSubmit}
          className="space-y-3.5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
            <p className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
              <span>Upload Payment Proof</span>
            </p>
            <div className="inline-flex items-center gap-1.5">
              <PaymentBrandIcon provider={method} className="h-5 w-5" />
              <span className="font-mono text-[11px] font-bold uppercase text-[#1C1917]">
                {method}
              </span>
            </div>
          </div>

          {localError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {localError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Payment Screenshot (Auto-extracts TID)
            </label>
            <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-3.5 text-xs font-semibold text-stone-700 hover:border-[#EA580C] hover:bg-orange-50/30 cursor-pointer transition-colors">
              <Upload className="h-4 w-4 text-[#EA580C]" />
              <span>
                {screenshotDataUrl
                  ? 'Change Payment Screenshot'
                  : 'Upload Screenshot (PNG / JPG / WebP)'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
            {ocrScanning && (
              <p className="mt-1.5 text-[11px] text-[#EA580C] font-medium flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{ocrStatus}</span>
              </p>
            )}
            {!ocrScanning && ocrStatus && (
              <p className="mt-1.5 text-[11px] text-[#0D9488] font-semibold flex items-center gap-1.5">
                <FileImage className="h-3.5 w-3.5" />
                <span>{ocrStatus}</span>
              </p>
            )}
          </div>

          {screenshotDataUrl && (
            <div className="rounded-xl border border-stone-200 p-2.5 bg-stone-50 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshotDataUrl}
                alt="Payment proof preview"
                className="h-14 w-14 rounded-lg object-cover border border-stone-200"
              />
              <p className="text-[11px] text-stone-600">
                Screenshot attached. Admin will match your payment within{' '}
                <strong>2 hours</strong>.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="payment-tid"
              className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1"
            >
              Transaction ID (TID)
            </label>
            <input
              id="payment-tid"
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 012345678901"
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-mono focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || ocrScanning}
            className="w-full rounded-full bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#C2410C] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting Payment Proof...' : submitLabel}
          </button>
        </form>
      )}
    </div>
  );
}
