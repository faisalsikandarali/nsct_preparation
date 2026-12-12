import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  DEFAULT_PAYMENT_CONFIG,
  PaymentAccountItem,
  PaymentConfigDoc,
  PaymentCoupon,
  PaymentMethod,
  PaymentRequestRecord,
} from '../models/userStore';
import {
  createPaymentRequest,
  findDuplicatePaymentProof,
  findPaymentRequestById,
  findUserByEmail,
  findUserById,
  getSitePageBySlug,
  listPaymentRequests,
  updatePaymentRequestStatus,
  updateUserPaymentStatusById,
  upsertSitePage,
} from '../repositories/nsctRepository';
import { sendPaymentDecisionEmail } from '../services/emailService';
import { verifyPassword } from '../utils/security';

const PAYMENT_CONFIG_SLUG = 'payment-config';
const MAX_SCREENSHOT_DATA_CHARS = 4 * 1024 * 1024; // ~4 MB

function normalizeAccountsList(
  rawAccounts: unknown,
  legacyJcNum: string,
  legacyJcTitle: string,
  legacyEpNum: string,
  legacyEpTitle: string
): PaymentAccountItem[] {
  const list: PaymentAccountItem[] = [];
  if (Array.isArray(rawAccounts)) {
    for (const item of rawAccounts) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<PaymentAccountItem>;
      const num = typeof rec.accountNumber === 'string' ? rec.accountNumber.trim().slice(0, 40) : '';
      if (!num) continue;
      const provider: PaymentMethod =
        rec.provider === 'easypaisa'
          ? 'easypaisa'
          : rec.provider === 'bank'
          ? 'bank'
          : 'jazzcash';
      list.push({
        id:
          typeof rec.id === 'string' && rec.id.trim()
            ? rec.id.trim().slice(0, 40)
            : `acc-${crypto.randomUUID().slice(0, 8)}`,
        provider,
        bankName:
          typeof rec.bankName === 'string' ? rec.bankName.trim().slice(0, 60) : undefined,
        accountTitle:
          typeof rec.accountTitle === 'string' ? rec.accountTitle.trim().slice(0, 80) : '',
        accountNumber: num,
        iban: typeof rec.iban === 'string' ? rec.iban.trim().slice(0, 40) : undefined,
      });
    }
  }
  if (list.length === 0) {
    if (legacyJcNum) {
      list.push({
        id: 'acc-jc-default',
        provider: 'jazzcash',
        accountTitle: legacyJcTitle || 'JazzCash Account',
        accountNumber: legacyJcNum,
      });
    }
    if (legacyEpNum) {
      list.push({
        id: 'acc-ep-default',
        provider: 'easypaisa',
        accountTitle: legacyEpTitle || 'EasyPaisa Account',
        accountNumber: legacyEpNum,
      });
    }
  }
  return list;
}

function normalizeCouponsList(rawCoupons: unknown): PaymentCoupon[] {
  if (!Array.isArray(rawCoupons)) return [];
  const seen = new Set<string>();
  const list: PaymentCoupon[] = [];
  for (const item of rawCoupons) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PaymentCoupon>;
    const code =
      typeof rec.code === 'string'
        ? rec.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30)
        : '';
    const discountPkr =
      typeof rec.discountPkr === 'number' && Number.isFinite(rec.discountPkr) && rec.discountPkr > 0
        ? Math.min(100000, Math.round(rec.discountPkr))
        : 0;
    if (!code || discountPkr <= 0 || seen.has(code)) continue;
    seen.add(code);
    list.push({
      id:
        typeof rec.id === 'string' && rec.id.trim()
          ? rec.id.trim().slice(0, 40)
          : `cpn-${crypto.randomUUID().slice(0, 8)}`,
      code,
      discountPkr,
      isActive: rec.isActive !== false,
    });
  }
  return list;
}

export function resolveCouponDiscount(
  config: PaymentConfigDoc,
  rawCode: unknown
): { couponCode: string | null; discountPkr: number; finalAmountPkr: number } {
  const clean =
    typeof rawCode === 'string'
      ? rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      : '';
  if (!clean) {
    return { couponCode: null, discountPkr: 0, finalAmountPkr: config.feeAmountPkr };
  }
  const found = (config.coupons ?? []).find((c) => c.isActive && c.code === clean);
  if (!found) {
    return { couponCode: null, discountPkr: 0, finalAmountPkr: config.feeAmountPkr };
  }
  const discountPkr = Math.min(config.feeAmountPkr, found.discountPkr);
  return {
    couponCode: found.code,
    discountPkr,
    finalAmountPkr: Math.max(0, config.feeAmountPkr - discountPkr),
  };
}

export async function getStoredPaymentConfig(): Promise<PaymentConfigDoc> {
  const page = await getSitePageBySlug(PAYMENT_CONFIG_SLUG);
  if (!page) return { ...DEFAULT_PAYMENT_CONFIG, accounts: [], coupons: [] };
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return { ...DEFAULT_PAYMENT_CONFIG, accounts: [] };
    const parsed = JSON.parse(raw) as Partial<PaymentConfigDoc>;
    const jazzCashNumber =
      typeof parsed.jazzCashNumber === 'string' ? parsed.jazzCashNumber : '';
    const jazzCashTitle =
      typeof parsed.jazzCashTitle === 'string' ? parsed.jazzCashTitle : '';
    const easyPaisaNumber =
      typeof parsed.easyPaisaNumber === 'string' ? parsed.easyPaisaNumber : '';
    const easyPaisaTitle =
      typeof parsed.easyPaisaTitle === 'string' ? parsed.easyPaisaTitle : '';
    const accounts = normalizeAccountsList(
      parsed.accounts,
      jazzCashNumber,
      jazzCashTitle,
      easyPaisaNumber,
      easyPaisaTitle
    );
    return {
      paymentRequired: Boolean(parsed.paymentRequired),
      feeAmountPkr:
        typeof parsed.feeAmountPkr === 'number' && parsed.feeAmountPkr >= 0
          ? Math.round(parsed.feeAmountPkr)
          : DEFAULT_PAYMENT_CONFIG.feeAmountPkr,
      jazzCashNumber,
      jazzCashTitle,
      easyPaisaNumber,
      easyPaisaTitle,
      accounts,
      coupons: normalizeCouponsList(parsed.coupons),
      instructions:
        typeof parsed.instructions === 'string' && parsed.instructions.trim()
          ? parsed.instructions
          : DEFAULT_PAYMENT_CONFIG.instructions,
    };
  } catch {
    return { ...DEFAULT_PAYMENT_CONFIG, accounts: [] };
  }
}

export function validatePaymentProofInput(body: {
  paymentMethod?: unknown;
  transactionId?: unknown;
  screenshotDataUrl?: unknown;
}):
  | {
      ok: true;
      method: PaymentMethod;
      transactionId: string;
      screenshotDataUrl: string | null;
      screenshotHash: string | null;
    }
  | { ok: false; status: number; error: string } {
  const methodRaw = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim().toLowerCase() : '';
  const method: PaymentMethod =
    methodRaw === 'easypaisa'
      ? 'easypaisa'
      : methodRaw === 'bank'
      ? 'bank'
      : 'jazzcash';
  const transactionId =
    typeof body.transactionId === 'string'
      ? body.transactionId.trim().toUpperCase().slice(0, 60)
      : '';
  const screenshotRaw =
    typeof body.screenshotDataUrl === 'string' ? body.screenshotDataUrl.trim() : '';

  let screenshotDataUrl: string | null = null;
  let screenshotHash: string | null = null;

  if (screenshotRaw) {
    if (screenshotRaw.length > MAX_SCREENSHOT_DATA_CHARS) {
      return {
        ok: false,
        status: 413,
        error: 'Payment screenshot exceeds the 4 MB size limit.',
      };
    }
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(screenshotRaw)) {
      return {
        ok: false,
        status: 400,
        error: 'Screenshot must be a valid PNG, JPG, or WebP image.',
      };
    }
    screenshotDataUrl = screenshotRaw;
    screenshotHash = crypto.createHash('sha256').update(screenshotRaw).digest('hex');
  }

  if (!screenshotDataUrl && transactionId.length < 5) {
    return {
      ok: false,
      status: 400,
      error: 'Please upload your payment screenshot or enter a valid Transaction ID (TID).',
    };
  }

  return { ok: true, method, transactionId, screenshotDataUrl, screenshotHash };
}

export async function getPublicPaymentConfigController(
  _req: Request,
  res: Response
): Promise<void> {
  const config = await getStoredPaymentConfig();
  const { coupons: _omitCoupons, ...publicConfig } = config;
  res.json(publicConfig);
}

export async function validateCouponController(
  req: Request,
  res: Response
): Promise<void> {
  const code = (req.body as { code?: unknown } | undefined)?.code;
  const config = await getStoredPaymentConfig();
  const resolved = resolveCouponDiscount(config, code);
  if (!resolved.couponCode) {
    res.status(404).json({ error: 'Invalid or expired coupon code.' });
    return;
  }
  res.json({
    valid: true,
    code: resolved.couponCode,
    discountPkr: resolved.discountPkr,
    finalAmountPkr: resolved.finalAmountPkr,
  });
}

export async function resubmitPaymentProofController(
  req: Request,
  res: Response
): Promise<void> {
  const body = (req.body ?? {}) as {
    email?: string;
    password?: string;
    paymentMethod?: unknown;
    transactionId?: unknown;
    screenshotDataUrl?: unknown;
    couponCode?: unknown;
    detectedAmountPkr?: unknown;
  };
  const normalizedEmail = (body.email ?? '').trim().toLowerCase();
  if (!normalizedEmail || typeof body.password !== 'string' || !body.password) {
    res.status(400).json({ error: 'Email and password are required to resubmit payment proof.' });
    return;
  }

  const user = await findUserByEmail(normalizedEmail);
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.paymentStatus === 'approved') {
    res.status(400).json({ error: 'Your account is already approved. Please log in.' });
    return;
  }
  if (user.paymentStatus === 'pending') {
    res.status(409).json({
      error: 'Your payment proof is already under review (approval takes up to 2 hours).',
    });
    return;
  }

  const parsed = validatePaymentProofInput(body);
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }

  const duplicate = await findDuplicatePaymentProof(
    parsed.transactionId,
    parsed.screenshotHash,
    user.id
  );
  if (duplicate) {
    res.status(409).json({
      error: 'This Transaction ID or screenshot has already been used for another registration.',
    });
    return;
  }

  const config = await getStoredPaymentConfig();
  const record: PaymentRequestRecord = {
    id: `pay-${crypto.randomUUID().slice(0, 10)}`,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    university: user.university,
    semester: user.semester,
    method: parsed.method,
    amountPkr: config.feeAmountPkr,
    transactionId: parsed.transactionId,
    screenshotDataUrl: parsed.screenshotDataUrl,
    screenshotHash: parsed.screenshotHash,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  await createPaymentRequest(record);
  await updateUserPaymentStatusById(user.id, 'pending');

  res.status(201).json({
    ok: true,
    message:
      'New payment proof submitted! Your request has been sent to Admin and will be reviewed within 2 hours.',
  });
}

export async function submitAuthenticatedPaymentProofController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const user = await findUserById(req.authUser.id);
  if (!user) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (user.role === 'admin' || user.paymentStatus === 'approved') {
    res.json({ ok: true, alreadyApproved: true, message: 'Account is already approved.' });
    return;
  }

  const allReqs = await listPaymentRequests();
  const alreadyPending = allReqs.find(
    (r) => r.userId === user.id && r.status === 'pending'
  );
  if (alreadyPending) {
    res.status(409).json({
      error:
        'Your payment proof is already under review. Your account will be approved within 2 hours.',
    });
    return;
  }

  const body = (req.body ?? {}) as {
    paymentMethod?: unknown;
    transactionId?: unknown;
    screenshotDataUrl?: unknown;
    couponCode?: unknown;
    detectedAmountPkr?: unknown;
  };

  const parsed = validatePaymentProofInput(body);
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }

  const duplicate = await findDuplicatePaymentProof(
    parsed.transactionId,
    parsed.screenshotHash,
    user.id
  );
  if (duplicate) {
    res.status(409).json({
      error:
        'This Transaction ID or payment screenshot has already been used for another registration.',
    });
    return;
  }

  const config = await getStoredPaymentConfig();
  const coupon = resolveCouponDiscount(config, body.couponCode);
  const detectedAmt =
    typeof body.detectedAmountPkr === 'number' &&
    Number.isFinite(body.detectedAmountPkr) &&
    body.detectedAmountPkr > 0
      ? Math.round(body.detectedAmountPkr)
      : null;

  const record: PaymentRequestRecord = {
    id: `pay-${crypto.randomUUID().slice(0, 10)}`,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    university: user.university,
    semester: user.semester,
    method: parsed.method,
    amountPkr: coupon.finalAmountPkr,
    couponCode: coupon.couponCode,
    discountPkr: coupon.discountPkr,
    detectedAmountPkr: detectedAmt,
    transactionId: parsed.transactionId,
    screenshotDataUrl: parsed.screenshotDataUrl,
    screenshotHash: parsed.screenshotHash,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  await createPaymentRequest(record);
  await updateUserPaymentStatusById(user.id, 'pending');

  res.status(201).json({
    ok: true,
    message:
      'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive a confirmation email.',
  });
}

export async function getAdminPaymentsController(
  _req: Request,
  res: Response
): Promise<void> {
  const [config, requests] = await Promise.all([
    getStoredPaymentConfig(),
    listPaymentRequests(),
  ]);

  let totalEarningsPkr = 0;
  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;

  for (const r of requests) {
    if (r.status === 'approved') {
      approvedCount += 1;
      totalEarningsPkr += Number(r.amountPkr) || 0;
    } else if (r.status === 'rejected') {
      rejectedCount += 1;
    } else {
      pendingCount += 1;
    }
  }

  res.json({
    config,
    stats: {
      totalEarningsPkr,
      approvedCount,
      pendingCount,
      rejectedCount,
    },
    requests,
  });
}

export async function updateAdminPaymentConfigController(
  req: Request,
  res: Response
): Promise<void> {
  const body = (req.body ?? {}) as Partial<PaymentConfigDoc>;
  const jazzCashNumber =
    typeof body.jazzCashNumber === 'string' ? body.jazzCashNumber.trim().slice(0, 30) : '';
  const jazzCashTitle =
    typeof body.jazzCashTitle === 'string' ? body.jazzCashTitle.trim().slice(0, 80) : '';
  const easyPaisaNumber =
    typeof body.easyPaisaNumber === 'string' ? body.easyPaisaNumber.trim().slice(0, 30) : '';
  const easyPaisaTitle =
    typeof body.easyPaisaTitle === 'string' ? body.easyPaisaTitle.trim().slice(0, 80) : '';

  const accounts = normalizeAccountsList(
    body.accounts,
    jazzCashNumber,
    jazzCashTitle,
    easyPaisaNumber,
    easyPaisaTitle
  );
  const firstJc = accounts.find((a) => a.provider === 'jazzcash');
  const firstEp = accounts.find((a) => a.provider === 'easypaisa');

  const config: PaymentConfigDoc = {
    paymentRequired: Boolean(body.paymentRequired),
    feeAmountPkr:
      typeof body.feeAmountPkr === 'number' && Number.isFinite(body.feeAmountPkr) && body.feeAmountPkr >= 0
        ? Math.min(100000, Math.round(body.feeAmountPkr))
        : DEFAULT_PAYMENT_CONFIG.feeAmountPkr,
    jazzCashNumber: firstJc?.accountNumber || jazzCashNumber,
    jazzCashTitle: firstJc?.accountTitle || jazzCashTitle,
    easyPaisaNumber: firstEp?.accountNumber || easyPaisaNumber,
    easyPaisaTitle: firstEp?.accountTitle || easyPaisaTitle,
    accounts,
    coupons: normalizeCouponsList(body.coupons),
    instructions:
      typeof body.instructions === 'string' && body.instructions.trim()
        ? body.instructions.trim().slice(0, 300)
        : DEFAULT_PAYMENT_CONFIG.instructions,
  };

  if (config.paymentRequired && accounts.length === 0) {
    res.status(400).json({
      error: 'Please add at least one JazzCash, EasyPaisa, or Bank account before enabling Payment Gate.',
    });
    return;
  }

  await upsertSitePage({
    slug: PAYMENT_CONFIG_SLUG,
    title: 'Registration Payment Settings',
    subtitle: config.paymentRequired
      ? `Active: Rs. ${config.feeAmountPkr} PKR`
      : 'Payment Gate Disabled',
    sections: [{ heading: 'config', body: JSON.stringify(config) }],
    updatedAt: new Date().toISOString(),
  });

  res.json({ ok: true, config });
}

export async function approveAdminPaymentController(
  req: Request,
  res: Response
): Promise<void> {
  const id = String(req.params.id || '').trim();
  const existing = await findPaymentRequestById(id);
  if (!existing) {
    res.status(404).json({ error: 'Payment request not found.' });
    return;
  }

  const reviewer = req.authUser?.email || 'admin';
  await updatePaymentRequestStatus(id, 'approved', reviewer, null);
  await updateUserPaymentStatusById(existing.userId, 'approved');

  const emailRes = await sendPaymentDecisionEmail({
    to: existing.userEmail,
    name: existing.userName,
    status: 'approved',
    amountPkr: existing.amountPkr,
    method: existing.method,
  });

  res.json({
    ok: true,
    emailSent: emailRes.sent,
    message: emailRes.sent
      ? `Approved ${existing.userName}'s payment (Rs. ${existing.amountPkr}) and sent approval email.`
      : `Approved ${existing.userName}'s payment (Rs. ${existing.amountPkr}). Note: ${emailRes.note || 'Email not sent.'}`,
  });
}

export async function rejectAdminPaymentController(
  req: Request,
  res: Response
): Promise<void> {
  const id = String(req.params.id || '').trim();
  const existing = await findPaymentRequestById(id);
  if (!existing) {
    res.status(404).json({ error: 'Payment request not found.' });
    return;
  }

  const reasonRaw = (req.body as { reason?: string } | undefined)?.reason;
  const reason =
    typeof reasonRaw === 'string' && reasonRaw.trim()
      ? reasonRaw.trim().slice(0, 220)
      : 'Transaction ID or screenshot did not match received payment.';

  const reviewer = req.authUser?.email || 'admin';
  await updatePaymentRequestStatus(id, 'rejected', reviewer, reason);
  await updateUserPaymentStatusById(existing.userId, 'rejected');

  const emailRes = await sendPaymentDecisionEmail({
    to: existing.userEmail,
    name: existing.userName,
    status: 'rejected',
    amountPkr: existing.amountPkr,
    method: existing.method,
    reason,
  });

  res.json({
    ok: true,
    emailSent: emailRes.sent,
    message: emailRes.sent
      ? `Rejected ${existing.userName}'s payment and sent notification email.`
      : `Rejected ${existing.userName}'s payment.`,
  });
}
