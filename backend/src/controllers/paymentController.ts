import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  DEFAULT_PAYMENT_CONFIG,
  PaymentConfigDoc,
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

export async function getStoredPaymentConfig(): Promise<PaymentConfigDoc> {
  const page = await getSitePageBySlug(PAYMENT_CONFIG_SLUG);
  if (!page) return { ...DEFAULT_PAYMENT_CONFIG };
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return { ...DEFAULT_PAYMENT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<PaymentConfigDoc>;
    return {
      paymentRequired: Boolean(parsed.paymentRequired),
      feeAmountPkr:
        typeof parsed.feeAmountPkr === 'number' && parsed.feeAmountPkr >= 0
          ? Math.round(parsed.feeAmountPkr)
          : DEFAULT_PAYMENT_CONFIG.feeAmountPkr,
      jazzCashNumber: typeof parsed.jazzCashNumber === 'string' ? parsed.jazzCashNumber : '',
      jazzCashTitle: typeof parsed.jazzCashTitle === 'string' ? parsed.jazzCashTitle : '',
      easyPaisaNumber: typeof parsed.easyPaisaNumber === 'string' ? parsed.easyPaisaNumber : '',
      easyPaisaTitle: typeof parsed.easyPaisaTitle === 'string' ? parsed.easyPaisaTitle : '',
      instructions:
        typeof parsed.instructions === 'string' && parsed.instructions.trim()
          ? parsed.instructions
          : DEFAULT_PAYMENT_CONFIG.instructions,
    };
  } catch {
    return { ...DEFAULT_PAYMENT_CONFIG };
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
  const method: PaymentMethod = methodRaw === 'easypaisa' ? 'easypaisa' : 'jazzcash';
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
  res.json(config);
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

  const parsed = validatePaymentProofInput(
    (req.body ?? {}) as {
      paymentMethod?: unknown;
      transactionId?: unknown;
      screenshotDataUrl?: unknown;
    }
  );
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
  const config: PaymentConfigDoc = {
    paymentRequired: Boolean(body.paymentRequired),
    feeAmountPkr:
      typeof body.feeAmountPkr === 'number' && Number.isFinite(body.feeAmountPkr) && body.feeAmountPkr >= 0
        ? Math.min(100000, Math.round(body.feeAmountPkr))
        : DEFAULT_PAYMENT_CONFIG.feeAmountPkr,
    jazzCashNumber:
      typeof body.jazzCashNumber === 'string' ? body.jazzCashNumber.trim().slice(0, 30) : '',
    jazzCashTitle:
      typeof body.jazzCashTitle === 'string' ? body.jazzCashTitle.trim().slice(0, 80) : '',
    easyPaisaNumber:
      typeof body.easyPaisaNumber === 'string' ? body.easyPaisaNumber.trim().slice(0, 30) : '',
    easyPaisaTitle:
      typeof body.easyPaisaTitle === 'string' ? body.easyPaisaTitle.trim().slice(0, 80) : '',
    instructions:
      typeof body.instructions === 'string' && body.instructions.trim()
        ? body.instructions.trim().slice(0, 300)
        : DEFAULT_PAYMENT_CONFIG.instructions,
  };

  if (config.paymentRequired && !config.jazzCashNumber && !config.easyPaisaNumber) {
    res.status(400).json({
      error: 'Please enter at least one JazzCash or EasyPaisa account number before enabling Payment Gate.',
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
