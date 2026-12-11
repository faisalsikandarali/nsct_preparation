'use client';

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileImage,
  Loader2,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { extractTransactionIdFromImage } from '@/lib/payment-ocr';
import { PaymentMethod, PublicPaymentConfig } from '@/types/nsct';
import { cn } from '@/lib/cn';

interface PaymentProofSectionProps {
  config: PublicPaymentConfig;
  submitting: boolean;
  onSubmitProof: (proof: {
    paymentMethod: PaymentMethod;
    transactionId: string;
    screenshotDataUrl: string;
  }) => void;
  submitLabel?: string;
}

export function PaymentProofSection({
  config,
  submitting,
  onSubmitProof,
  submitLabel = 'Submit Registration & Payment Proof',
}: PaymentProofSectionProps) {
  const [method, setMethod] = useState<PaymentMethod>(
    config.jazzCashNumber ? 'jazzcash' : 'easypaisa'
  );
  const [showProofForm, setShowProofForm] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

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
      if (result.transactionId) {
        setTransactionId(result.transactionId);
        setOcrStatus(`Auto-detected TID: ${result.transactionId}`);
      } else {
        setOcrStatus('Could not auto-read TID from image — please type your TID manually below.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanTid = transactionId.trim().toUpperCase();
    if (!screenshotDataUrl && cleanTid.length < 5) {
      setLocalError('Please upload your payment screenshot or enter a valid Transaction ID (TID).');
      return;
    }
    onSubmitProof({
      paymentMethod: method,
      transactionId: cleanTid,
      screenshotDataUrl,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#9A3412]">
              Registration Fee
            </p>
            <p className="font-heading text-2xl font-bold text-[#1C1917]">
              Rs. {config.feeAmountPkr.toLocaleString()} PKR
            </p>
          </div>
          <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-1 text-[11px] font-bold text-[#115E59]">
            One-Time Access
          </span>
        </div>

        {config.instructions && (
          <p className="text-xs text-stone-600 leading-relaxed">{config.instructions}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {config.jazzCashNumber && (
            <button
              type="button"
              onClick={() => setMethod('jazzcash')}
              className={cn(
                'text-left rounded-xl border p-3 transition-colors space-y-1',
                method === 'jazzcash'
                  ? 'border-[#EA580C] bg-white shadow-sm'
                  : 'border-[#E7E0D6] bg-white/60 hover:border-stone-400'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#EA580C] flex items-center gap-1">
                  <Smartphone className="h-3.5 w-3.5" /> JazzCash
                </span>
                <span
                  onClick={(ev) => {
                    ev.stopPropagation();
                    handleCopy(config.jazzCashNumber, 'jc');
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
                >
                  {copiedKey === 'jc' ? <Check className="h-3 w-3 text-[#0D9488]" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'jc' ? 'Copied' : 'Copy'}
                </span>
              </div>
              <p className="font-mono text-sm font-bold text-[#1C1917]">{config.jazzCashNumber}</p>
              <p className="text-[11px] text-stone-500">{config.jazzCashTitle || 'JazzCash Account'}</p>
            </button>
          )}

          {config.easyPaisaNumber && (
            <button
              type="button"
              onClick={() => setMethod('easypaisa')}
              className={cn(
                'text-left rounded-xl border p-3 transition-colors space-y-1',
                method === 'easypaisa'
                  ? 'border-[#0D9488] bg-white shadow-sm'
                  : 'border-[#E7E0D6] bg-white/60 hover:border-stone-400'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0D9488] flex items-center gap-1">
                  <Smartphone className="h-3.5 w-3.5" /> EasyPaisa
                </span>
                <span
                  onClick={(ev) => {
                    ev.stopPropagation();
                    handleCopy(config.easyPaisaNumber, 'ep');
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
                >
                  {copiedKey === 'ep' ? <Check className="h-3 w-3 text-[#0D9488]" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'ep' ? 'Copied' : 'Copy'}
                </span>
              </div>
              <p className="font-mono text-sm font-bold text-[#1C1917]">{config.easyPaisaNumber}</p>
              <p className="text-[11px] text-stone-500">{config.easyPaisaTitle || 'EasyPaisa Account'}</p>
            </button>
          )}
        </div>
      </div>

      {!showProofForm ? (
        <button
          type="button"
          onClick={() => setShowProofForm(true)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] px-6 py-3 text-sm font-bold text-white hover:bg-teal-700 transition-colors"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Yes, I Have Paid — Submit Proof</span>
        </button>
      ) : (
        <form onSubmit={handleFinalSubmit} className="space-y-3.5 rounded-2xl border border-[#E7E0D6] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
              <span>Upload Screenshot or Enter Transaction ID (TID)</span>
            </p>
            <span className="font-mono text-[11px] font-bold uppercase text-[#EA580C]">
              {method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}
            </span>
          </div>

          {localError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
              {localError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Payment Screenshot (PNG / JPG / WebP — Auto-reads TID)
            </label>
            <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D6CFC4] bg-[#FAF6F0] px-4 py-3 text-xs font-semibold text-stone-700 hover:border-[#EA580C] cursor-pointer transition-colors">
              <Upload className="h-4 w-4 text-[#EA580C]" />
              <span>{screenshotDataUrl ? 'Change Payment Screenshot' : 'Choose Payment Screenshot'}</span>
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
            <div className="rounded-xl border border-[#E7E0D6] p-2 bg-[#FAF6F0] flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshotDataUrl}
                alt="Payment proof preview"
                className="h-16 w-16 rounded-lg object-cover border border-[#E7E0D6]"
              />
              <p className="text-[11px] text-stone-600">
                Screenshot attached. Admin will verify your payment within <strong>2 hours</strong>.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="payment-tid" className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
              Transaction ID (TID) from JazzCash / EasyPaisa History
            </label>
            <input
              id="payment-tid"
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 012345678901"
              className="w-full rounded-xl border border-[#E7E0D6] px-3.5 py-2.5 text-sm font-mono focus:border-[#EA580C] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || ocrScanning}
            className="w-full rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Submitting Payment Proof...' : submitLabel}
          </button>
        </form>
      )}
    </div>
  );
}
