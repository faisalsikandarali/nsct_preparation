'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveAdminPayment,
  fetchAdminPayments,
  rejectAdminPayment,
  updateAdminPaymentConfig,
} from '@/lib/api-client';
import {
  AdminPaymentsOverview,
  PaymentAccountItem,
  PaymentCoupon,
  PaymentMethod,
  PublicPaymentConfig,
} from '@/types/nsct';
import { PaymentBrandIcon } from '@/components/ui/PaymentBrandIcon';
import { cn } from '@/lib/cn';

export function PaymentManager() {
  const [data, setData] = useState<AdminPaymentsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [config, setConfig] = useState<PublicPaymentConfig>({
    paymentRequired: false,
    feeAmountPkr: 500,
    jazzCashNumber: '',
    jazzCashTitle: '',
    easyPaisaNumber: '',
    easyPaisaTitle: '',
    accounts: [],
    coupons: [],
    instructions:
      'Send registration fee to any account below and upload your screenshot or Transaction ID (TID).',
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminPayments();
      setData(res);
      setConfig({
        ...res.config,
        accounts: res.config.accounts ?? [],
        coupons: res.config.coupons ?? [],
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load payments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addAccount = (provider: PaymentMethod) => {
    const next: PaymentAccountItem = {
      id: `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      provider,
      bankName: provider === 'bank' ? 'Meezan Bank' : undefined,
      accountTitle: '',
      accountNumber: '',
      iban: provider === 'bank' ? '' : undefined,
    };
    setConfig((c) => ({
      ...c,
      accounts: [...(c.accounts ?? []), next],
    }));
  };

  const updateAccount = (id: string, patch: Partial<PaymentAccountItem>) => {
    setConfig((c) => ({
      ...c,
      accounts: (c.accounts ?? []).map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const removeAccount = (id: string) => {
    setConfig((c) => ({
      ...c,
      accounts: (c.accounts ?? []).filter((a) => a.id !== id),
    }));
  };

  const addCoupon = () => {
    const next: PaymentCoupon = {
      id: `cpn-${Date.now().toString(36)}`,
      code: 'NSCT100',
      discountPkr: 100,
      isActive: true,
    };
    setConfig((c) => ({
      ...c,
      coupons: [...(c.coupons ?? []), next],
    }));
  };

  const updateCoupon = (id: string, patch: Partial<PaymentCoupon>) => {
    setConfig((c) => ({
      ...c,
      coupons: (c.coupons ?? []).map((cp) => (cp.id === id ? { ...cp, ...patch } : cp)),
    }));
  };

  const removeCoupon = (id: string) => {
    setConfig((c) => ({
      ...c,
      coupons: (c.coupons ?? []).filter((cp) => cp.id !== id),
    }));
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await updateAdminPaymentConfig(config);
      setConfig({
        ...res.config,
        accounts: res.config.accounts ?? [],
        coupons: res.config.coupons ?? [],
      });
      setStatusMsg(
        res.config.paymentRequired
          ? 'Payment settings saved & Payment Gate is ON for new registrations.'
          : 'Payment settings saved (Payment Gate is currently OFF).'
      );
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save payment settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleApprove = async (id: string) => {
    setBusyId(id);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await approveAdminPayment(id);
      setStatusMsg(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to approve payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt(
      'Optional rejection reason (shown to student):',
      'Transaction ID or screenshot did not match received payment.'
    );
    if (reason === null) return;
    setBusyId(id);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await rejectAdminPayment(id, reason);
      setStatusMsg(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reject payment.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 flex items-center justify-center gap-2 text-sm text-stone-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#EA580C]" />
        <span>Loading payment requests &amp; earnings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-[#0D9488]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-[#DC2626]">
          {errorMsg}
        </div>
      )}

      {/* Earnings & Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Total Earnings</span>
            <DollarSign className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-bold text-[#1C1917]">
            Rs. {(data?.stats.totalEarningsPkr ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-[#EA580C]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-bold text-[#EA580C]">
            {data?.stats.pendingCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Approved</span>
            <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-bold text-[#0D9488]">
            {data?.stats.approvedCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Rejected</span>
            <XCircle className="h-4 w-4 text-[#DC2626]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-bold text-[#DC2626]">
            {data?.stats.rejectedCount ?? 0}
          </p>
        </div>
      </div>

      {/* Payment Settings & Unlimited Accounts Form */}
      <form
        onSubmit={handleSaveConfig}
        className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#EA580C]" />
              <span>Payment Accounts &amp; Fee Settings</span>
            </h2>
            <p className="text-xs text-stone-500">
              Add as many JazzCash, EasyPaisa, or Bank accounts as you want — all active accounts appear on Signup.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-1.5 text-xs font-bold text-[#1C1917]">
            <input
              type="checkbox"
              checked={config.paymentRequired}
              onChange={(e) => setConfig((c) => ({ ...c, paymentRequired: e.target.checked }))}
              className="accent-[#EA580C] h-4 w-4"
            />
            <span>{config.paymentRequired ? 'Payment Gate ON' : 'Payment Gate OFF'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">
              Registration Fee (PKR)
            </label>
            <input
              type="number"
              min={0}
              value={config.feeAmountPkr}
              onChange={(e) =>
                setConfig((c) => ({ ...c, feeAmountPkr: Number(e.target.value) || 0 }))
              }
              className="w-full rounded-xl border border-[#E7E0D6] px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-stone-600 mb-1">
              Instructions for Students
            </label>
            <input
              type="text"
              value={config.instructions}
              onChange={(e) => setConfig((c) => ({ ...c, instructions: e.target.value }))}
              className="w-full rounded-xl border border-[#E7E0D6] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Dynamic Accounts List */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Receiving Accounts ({config.accounts?.length ?? 0})
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => addAccount('jazzcash')}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add JazzCash
              </button>
              <button
                type="button"
                onClick={() => addAccount('easypaisa')}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add EasyPaisa
              </button>
              <button
                type="button"
                onClick={() => addAccount('bank')}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add Bank Account
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {(config.accounts ?? []).map((acc) => (
              <div
                key={acc.id}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-2 flex items-center gap-2">
                  <PaymentBrandIcon provider={acc.provider} className="h-8 w-8 shrink-0" />
                  <span className="text-xs font-bold uppercase text-[#1C1917]">
                    {acc.provider}
                  </span>
                </div>
                {acc.provider === 'bank' && (
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={acc.bankName || ''}
                      onChange={(e) => updateAccount(acc.id, { bankName: e.target.value })}
                      placeholder="Meezan / HBL"
                      className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
                <div className={acc.provider === 'bank' ? 'sm:col-span-2' : 'sm:col-span-4'}>
                  <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                    Account Title
                  </label>
                  <input
                    type="text"
                    value={acc.accountTitle}
                    onChange={(e) => updateAccount(acc.id, { accountTitle: e.target.value })}
                    placeholder="Account Holder Name"
                    className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className={acc.provider === 'bank' ? 'sm:col-span-3' : 'sm:col-span-4'}>
                  <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={acc.accountNumber}
                    onChange={(e) => updateAccount(acc.id, { accountNumber: e.target.value })}
                    placeholder="03001234567"
                    className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                {acc.provider === 'bank' && (
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                      IBAN (Optional)
                    </label>
                    <input
                      type="text"
                      value={acc.iban || ''}
                      onChange={(e) => updateAccount(acc.id, { iban: e.target.value })}
                      placeholder="PK..."
                      className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                )}
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeAccount(acc.id)}
                    className="rounded-lg border border-red-200 bg-red-50 p-2 text-[#DC2626] hover:bg-red-100"
                    title="Remove account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Coupon / Discount Codes */}
        <div className="space-y-3 border-t border-[#F3ECE1] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Promo / Coupon Codes ({config.coupons?.length ?? 0})
            </p>
            <button
              type="button"
              onClick={addCoupon}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#9A3412] hover:bg-orange-100"
            >
              <Plus className="h-3.5 w-3.5" /> Add Coupon Code
            </button>
          </div>
          <div className="space-y-2">
            {(config.coupons ?? []).map((cp) => (
              <div
                key={cp.id}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    value={cp.code}
                    onChange={(e) =>
                      updateCoupon(cp.id, {
                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                      })
                    }
                    placeholder="NSCT100"
                    className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                    Discount (PKR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={cp.discountPkr}
                    onChange={(e) =>
                      updateCoupon(cp.id, { discountPkr: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#E7E0D6] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-3 flex items-center gap-2 pb-1">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cp.isActive}
                      onChange={(e) => updateCoupon(cp.id, { isActive: e.target.checked })}
                      className="accent-[#0D9488] h-4 w-4"
                    />
                    Active
                  </label>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeCoupon(cp.id)}
                    className="rounded-lg border border-red-200 bg-red-50 p-2 text-[#DC2626] hover:bg-red-100"
                    title="Remove coupon"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={savingConfig}
          className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{savingConfig ? 'Saving Settings...' : 'Save Payment Settings'}</span>
        </button>
      </form>

      {/* Requests Table */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="font-heading text-lg font-bold text-[#1C1917]">
          Student Payment Requests ({data?.requests.length ?? 0})
        </h3>
        {!data || data.requests.length === 0 ? (
          <p className="text-sm text-stone-500">No payment requests submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E7E0D6] text-[11px] uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="py-2.5 pr-3">Student</th>
                  <th className="py-2.5 pr-3">Method &amp; Fee</th>
                  <th className="py-2.5 pr-3">TID</th>
                  <th className="py-2.5 pr-3">Proof</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {data.requests.map((req) => (
                  <tr key={req.id} className="align-middle">
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#1C1917]">{req.userName}</p>
                      <p className="text-xs text-stone-500">{req.userEmail}</p>
                      <p className="text-[11px] text-stone-400">
                        {req.university} · {req.semester}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <PaymentBrandIcon provider={req.method} className="h-5 w-5" />
                        <span className="font-bold uppercase text-xs text-[#1C1917]">
                          {req.method}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-[#0D9488] font-bold mt-0.5">
                        Rs. {req.amountPkr}
                      </p>
                      {req.couponCode && (
                        <p className="text-[10px] font-mono text-[#EA580C]">
                          Coupon: {req.couponCode} (-Rs. {req.discountPkr ?? 0})
                        </p>
                      )}
                      {typeof req.detectedAmountPkr === 'number' && (
                        <p className="text-[10px] font-mono text-stone-500">
                          OCR Amount: Rs. {req.detectedAmountPkr}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-[#1C1917]">
                      {req.transactionId || '—'}
                    </td>
                    <td className="py-3 pr-3">
                      {req.screenshotDataUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImg(req.screenshotDataUrl!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-1 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">TID only</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={cn(
                          'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase',
                          req.status === 'approved'
                            ? 'bg-teal-100 text-[#0D9488]'
                            : req.status === 'rejected'
                            ? 'bg-red-100 text-[#DC2626]'
                            : 'bg-orange-100 text-[#9A3412]'
                        )}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleApprove(req.id)}
                            className="rounded-full bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
                          >
                            Approve &amp; Email
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleReject(req.id)}
                            className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Screenshot Preview Modal */}
      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl bg-white p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="absolute right-3 top-3 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImg}
              alt="Student payment screenshot"
              className="w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
