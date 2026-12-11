import crypto from 'crypto';
import dns from 'dns/promises';
import nodemailer from 'nodemailer';
import { getSitePageBySlug, upsertSitePage } from '../repositories/nsctRepository';

export type EmailLogCategory =
  | 'prompt-scenario'
  | 'study-reminder'
  | 'inactivity-reminder'
  | 'otp'
  | 'payment';

export interface EmailLogEntry {
  id: string;
  category: EmailLogCategory;
  recipient: string;
  recipientCount: number;
  subject: string;
  status: 'sent' | 'failed';
  error?: string;
  sentAt: string;
}

const EMAIL_LOGS_SLUG = 'email-logs';

export async function listEmailLogs(): Promise<EmailLogEntry[]> {
  const page = await getSitePageBySlug(EMAIL_LOGS_SLUG);
  if (!page) return [];
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EmailLogEntry[]) : [];
  } catch {
    return [];
  }
}

export async function recordEmailLog(
  entry: Omit<EmailLogEntry, 'id' | 'sentAt'>
): Promise<void> {
  try {
    const existing = await listEmailLogs();
    const nextEntry: EmailLogEntry = {
      id: `em-${crypto.randomUUID().slice(0, 8)}`,
      ...entry,
      sentAt: new Date().toISOString(),
    };
    const updated = [nextEntry, ...existing].slice(0, 250);
    await upsertSitePage({
      slug: EMAIL_LOGS_SLUG,
      title: 'System Email Activity Logs',
      subtitle: `${updated.length} recent email events`,
      sections: [{ heading: 'logs', body: JSON.stringify(updated) }],
      updatedAt: nextEntry.sentAt,
    });
  } catch {
    // Never fail an email operation if logging fails
  }
}

const TYPO_DOMAIN_SUGGESTIONS: Record<string, string> = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
};

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'fakeinbox.com',
  'maildrop.cc',
]);

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
}

export async function validateEmailForOtp(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parts = email.split('@');
  if (parts.length !== 2) {
    return { ok: false, error: 'Wrong email address format. Please enter a valid email.' };
  }
  const local = parts[0].trim();
  const domain = parts[1].trim().toLowerCase();

  if (!local || local.length < 2 || !domain || !domain.includes('.')) {
    return { ok: false, error: 'Wrong email address. Please enter a valid email.' };
  }

  const suggested = TYPO_DOMAIN_SUGGESTIONS[domain];
  if (suggested) {
    return {
      ok: false,
      error: `Wrong email address (@${domain}). Did you mean ${local}@${suggested}?`,
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      ok: false,
      error: 'Temporary or disposable email addresses are not allowed. Please use your real Gmail or university email.',
    };
  }

  const hasMx = await verifyEmailDomainHasMx(email);
  if (!hasMx) {
    return {
      ok: false,
      error: 'Wrong email address — this email domain does not exist or cannot receive emails.',
    };
  }

  return { ok: true };
}

export async function verifyEmailDomainHasMx(email: string): Promise<boolean> {
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const domain = parts[1].trim().toLowerCase();
  if (!domain || !domain.includes('.')) return false;

  try {
    const mx = await dns.resolveMx(domain);
    if (Array.isArray(mx) && mx.length > 0) return true;
  } catch {
    // Fallback to A record check if MX lookup fails or domain uses implicit MX
  }

  try {
    const aRecords = await dns.resolve4(domain);
    return Array.isArray(aRecords) && aRecords.length > 0;
  } catch {
    return false;
  }
}

export async function sendOtpEmail({
  to,
  name,
  otp,
}: {
  to: string;
  name: string;
  otp: string;
}): Promise<void> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured.');
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = port === 465;
  const fromAddress = process.env.SMTP_FROM?.trim() || `"NSCT Preparation" <${smtpUser}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const safeName = name.replace(/[<>]/g, '').trim() || 'Student';
  const subject = `${otp} is your NSCT Preparation verification code`;

  try {
    await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text: `Assalam-o-Alaikum ${safeName},\n\nYour 6-digit verification code for NSCT Preparation (nsctpreparation.com) is:\n\n${otp}\n\nThis code will expire in 2 minutes. If you did not request this, please ignore this email.\n\n— NSCT Preparation Team`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #FAF6F0; padding: 28px; border-radius: 16px; border: 1px solid #E7E0D6;">
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #EA580C;">NSCT Preparation · Email Verification</p>
          <h1 style="margin: 0 0 12px; font-size: 22px; color: #1C1917;">Verify your email address</h1>
          <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #57534E;">
            Assalam-o-Alaikum <strong>${safeName}</strong>,<br/>
            Use the 6-digit OTP code below to verify your account on <strong>nsctpreparation.com</strong>:
          </p>
          <div style="background: #1C1917; color: #FFFFFF; font-family: monospace; font-size: 30px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; border-radius: 12px; margin-bottom: 20px;">
            ${otp}
          </div>
          <p style="margin: 0; font-size: 12px; color: #57534E;">
            This code expires in <strong>2 minutes</strong>. Never share this code with anyone.
          </p>
        </div>
      `,
    });
    await recordEmailLog({
      category: 'otp',
      recipient: to,
      recipientCount: 1,
      subject,
      status: 'sent',
    });
  } catch (err) {
    await recordEmailLog({
      category: 'otp',
      recipient: to,
      recipientCount: 1,
      subject,
      status: 'failed',
      error: err instanceof Error ? err.message : 'SMTP error',
    });
    throw err;
  }
}

export async function sendNewPromptScenarioEmail({
  recipients,
  scenario,
}: {
  recipients: Array<{ email: string; name?: string }>;
  scenario: {
    id: string;
    title: string;
    theme: string;
    difficulty: string;
    scenarioDescription: string;
    writingTask: string;
  };
}): Promise<{ sent: number; failed: number }> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured on the server.');
  }

  const uniqueEmails = Array.from(
    new Set(
      recipients
        .map((r) => r.email.trim().toLowerCase())
        .filter((e) => e.includes('@'))
    )
  );
  if (uniqueEmails.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = port === 465;
  const fromAddress = process.env.SMTP_FROM?.trim() || `"NSCT Preparation" <${smtpUser}>`;
  const siteUrl = (process.env.FRONTEND_URL?.trim() || 'https://nsctpreparation.com').replace(/\/+$/, '');
  const practiceUrl = `${siteUrl}/prompt-practice`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const escapeHtml = (val: string) =>
    val
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const safeTitle = escapeHtml(scenario.title);
  const safeTheme = escapeHtml(scenario.theme);
  const safeDiff = escapeHtml(scenario.difficulty);
  const safeDesc = escapeHtml(scenario.scenarioDescription);
  const safeTask = escapeHtml(scenario.writingTask);

  const subject = `New Daily Prompt Scenario: ${scenario.title} | NSCT Part B`;
  const textBody = [
    `Assalam-o-Alaikum NSCT Candidate,`,
    ``,
    `A new Prompt Engineering practice scenario is now live on NSCT Preparation!`,
    ``,
    `Title: ${scenario.title}`,
    `Theme: ${scenario.theme} (${scenario.difficulty})`,
    ``,
    `Scenario:`,
    `${scenario.scenarioDescription}`,
    ``,
    `Your Task:`,
    `${scenario.writingTask}`,
    ``,
    `Write your prompt now to get instant C1-C5 scoring, detailed mistake analysis, and the 100% Reference Solution:`,
    `${practiceUrl}`,
    ``,
    `— NSCT Preparation Team (${siteUrl})`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FAF6F0; padding: 28px; border-radius: 18px; border: 1px solid #E7E0D6; color: #1C1917;">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; background: #FFEDD5; color: #9A3412; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
          NSCT Part B · Daily Prompt Challenge
        </span>
      </div>
      <h1 style="margin: 0 0 10px; font-size: 22px; line-height: 1.3; color: #1C1917;">
        ${safeTitle}
      </h1>
      <p style="margin: 0 0 18px; font-size: 13px; color: #57534E;">
        <strong>Theme:</strong> ${safeTheme} &nbsp;·&nbsp; <strong>Level:</strong> ${safeDiff}
      </p>

      <div style="background: #FFFFFF; border: 1px solid #E7E0D6; border-radius: 14px; padding: 18px; margin-bottom: 18px;">
        <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #EA580C;">
          Today's Scenario
        </p>
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #44403C;">
          ${safeDesc}
        </p>
        <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #0D9488;">
          Your Writing Task
        </p>
        <p style="margin: 0; font-size: 14px; font-weight: 600; line-height: 1.55; color: #1C1917;">
          ${safeTask}
        </p>
      </div>

      <div style="text-align: center; margin: 24px 0;">
        <a href="${practiceUrl}" style="display: inline-block; background: #EA580C; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 28px; border-radius: 999px;">
          Write Your Prompt &amp; Get Instant Score →
        </a>
      </div>

      <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #57534E; text-align: center;">
        Includes instant C1–C5 scoring, mistake detection, and the 100% Reference Solution after submission.
      </p>
    </div>
  `;

  // Send in BCC batches of 40 so student email addresses remain private
  const batchSize = 40;
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < uniqueEmails.length; i += batchSize) {
    const batch = uniqueEmails.slice(i, i + batchSize);
    try {
      await transporter.sendMail({
        from: fromAddress,
        to: smtpUser,
        bcc: batch,
        subject,
        text: textBody,
        html: htmlBody,
      });
      sent += batch.length;
    } catch {
      failed += batch.length;
    }
  }

  await recordEmailLog({
    category: 'prompt-scenario',
    recipient: `${uniqueEmails.length} student(s)`,
    recipientCount: sent > 0 ? sent : uniqueEmails.length,
    subject,
    status: sent > 0 ? 'sent' : 'failed',
    ...(failed > 0 && sent === 0 ? { error: 'Batch SMTP delivery failed' } : {}),
  });

  return { sent, failed };
}

export async function sendAutomatedStudyReminderEmail({
  to,
  name,
  mode,
  pendingTasksCount,
  dailyGoalMinutes,
}: {
  to: string;
  name: string;
  mode: 'study-plan' | 'inactivity';
  pendingTasksCount: number;
  dailyGoalMinutes: number;
}): Promise<void> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured.');
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = port === 465;
  const fromAddress = process.env.SMTP_FROM?.trim() || `"NSCT Preparation" <${smtpUser}>`;
  const siteUrl = (process.env.FRONTEND_URL?.trim() || 'https://nsctpreparation.com').replace(/\/+$/, '');
  const targetUrl =
    mode === 'study-plan'
      ? `${siteUrl}/dashboard?tab=planner`
      : `${siteUrl}/dashboard`;
  const safeName = name.replace(/[<>]/g, '').trim() || 'Candidate';

  const templates =
    mode === 'study-plan'
      ? [
          {
            subject: `Your NSCT 2027 Study Goal Needs You — ${pendingTasksCount} Task(s) Pending`,
            badge: 'Study Plan · 3-Day Check-In',
            heading: `Stay on track to clear HEC NSCT 2027, ${safeName}`,
            body: `You set a ${dailyGoalMinutes}-minute daily study goal, and you currently have <strong>${pendingTasksCount} pending task(s)</strong> in your Study Planner. Just 25 minutes today will keep your momentum alive.`,
            tip: 'Pro Tip: Complete 1 Computing Core lesson + 20 timed MCQs today to boost your readiness score.',
            cta: 'Complete Today’s Study Goal →',
          },
          {
            subject: `Don't Break Your NSCT Prep Momentum (${pendingTasksCount} Goal Tasks Left)`,
            badge: 'Goal Reminder · HEC NSCT 2027',
            heading: `Small daily sessions beat last-minute cramming`,
            body: `Assalam-o-Alaikum <strong>${safeName}</strong>, your Study Planner has <strong>${pendingTasksCount} unfinished goal(s)</strong>. Candidates who practice consistently across all 10 Core courses score significantly higher in Part A & Part B.`,
            tip: 'Focus on your weakest Computing Core topic first, then run a 20-MCQ drill.',
            cta: 'Open My Study Planner →',
          },
        ]
      : [
          {
            subject: `We Miss Your Progress on NSCT Preparation — Quick 15-Min Practice?`,
            badge: 'Weekly Study Check-In',
            heading: `Ready to jump back into HEC NSCT 2027 prep, ${safeName}?`,
            body: `It has been a few days since your last session on <strong>nsctpreparation.com</strong>. Remember: HEC NSCT 2027 is mandatory for 7th & 8th semester BS computing students — consistent practice now guarantees confidence on exam day.`,
            tip: 'Try today’s Part B Prompt Writing challenge or a 20-MCQ Computing Core sprint.',
            cta: 'Resume My NSCT Prep →',
          },
          {
            subject: `Keep Your HEC NSCT 2027 Readiness Sharp — New Practice Waiting`,
            badge: 'Readiness Reminder',
            heading: `15 minutes today keeps you ahead of 100,000+ candidates`,
            body: `Assalam-o-Alaikum <strong>${safeName}</strong>, haven’t seen you in the Dashboard recently! Log in today to test your speed in Part A CBT Mock Exams and sharpen your C1–C5 Prompt Writing skills.`,
            tip: 'Even 1 short mock session this week keeps your concepts fresh.',
            cta: 'Go to Student Dashboard →',
          },
        ];

  const picked = templates[Math.floor(Math.random() * templates.length)];
  const category: EmailLogCategory =
    mode === 'study-plan' ? 'study-reminder' : 'inactivity-reminder';

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #FAF6F0; padding: 28px; border-radius: 18px; border: 1px solid #E7E0D6; color: #1C1917;">
      <p style="margin: 0 0 10px;">
        <span style="display: inline-block; background: #FFEDD5; color: #9A3412; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px;">
          ${picked.badge}
        </span>
      </p>
      <h1 style="margin: 0 0 12px; font-size: 21px; line-height: 1.3; color: #1C1917;">
        ${picked.heading}
      </h1>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #44403C;">
        ${picked.body}
      </p>
      <div style="background: #FFFFFF; border: 1px solid #E7E0D6; border-left: 4px solid #0D9488; border-radius: 12px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px; color: #115E59;">
        ${picked.tip}
      </div>
      <div style="text-align: center; margin: 20px 0;">
        <a href="${targetUrl}" style="display: inline-block; background: #EA580C; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 26px; border-radius: 999px;">
          ${picked.cta}
        </a>
      </div>
      <p style="margin: 0; font-size: 11px; color: #78716C; text-align: center;">
        NSCT Preparation · Structured Prep for HEC NSCT 2027 (${siteUrl})
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: fromAddress,
      to,
      subject: picked.subject,
      text: `${picked.heading}\n\n${picked.tip}\n\nOpen: ${targetUrl}`,
      html: htmlBody,
    });
    await recordEmailLog({
      category,
      recipient: to,
      recipientCount: 1,
      subject: picked.subject,
      status: 'sent',
    });
  } catch (err) {
    await recordEmailLog({
      category,
      recipient: to,
      recipientCount: 1,
      subject: picked.subject,
      status: 'failed',
      error: err instanceof Error ? err.message : 'SMTP error',
    });
    throw err;
  }
}

export async function sendPaymentDecisionEmail(params: {
  to: string;
  name: string;
  status: 'approved' | 'rejected';
  amountPkr: number;
  method: string;
  reason?: string;
}): Promise<{ sent: boolean; note?: string }> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const siteUrl = (process.env.FRONTEND_URL?.trim() || 'https://nsctpreparation.com').replace(
    /\/+$/,
    ''
  );

  const isApproved = params.status === 'approved';
  const subject = isApproved
    ? 'Account Approved — NSCT Preparation Payment Verified!'
    : 'Payment Proof Review Update — NSCT Preparation';

  if (!smtpUser || !smtpPass) {
    await recordEmailLog({
      category: 'payment',
      recipient: params.to,
      recipientCount: 1,
      subject,
      status: 'failed',
      error: 'SMTP not configured',
    });
    return { sent: false, note: 'SMTP not configured on server' };
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = port === 465;
  const fromAddress = process.env.SMTP_FROM?.trim() || `"NSCT Preparation" <${smtpUser}>`;
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const safeName = (params.name || 'Student').replace(/[<>&"']/g, '');
  const safeReason = (
    params.reason || 'Transaction ID or screenshot did not match received payment.'
  ).replace(/[<>&"']/g, '');
  const heading = isApproved
    ? `Welcome to NSCT Preparation, ${safeName}!`
    : `Payment Verification Update, ${safeName}`;
  const bodyCopy = isApproved
    ? `Your ${params.method.toUpperCase()} payment of <strong>Rs. ${params.amountPkr} PKR</strong> has been verified by the admin. Your account is now active — sign in to access your dashboard, timed CBT mock exams, and Part B Prompt Writing Studio.`
    : `We could not match your ${params.method.toUpperCase()} payment proof (Rs. ${params.amountPkr} PKR).<br/><strong>Reason:</strong> ${safeReason}<br/>Please visit the Login page to resubmit a clear screenshot or valid Transaction ID (TID).`;
  const ctaUrl = `${siteUrl}/login`;
  const ctaLabel = isApproved ? 'Sign In & Start Studying' : 'Resubmit Payment Proof';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E7E0D6; border-radius: 16px; background: #FAF6F0; color: #1C1917;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: ${isApproved ? '#0D9488' : '#DC2626'};">
        HEC NSCT 2027 · Account Status
      </p>
      <h2 style="margin: 0 0 12px; font-size: 20px;">${heading}</h2>
      <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #44403C;">
        ${bodyCopy}
      </p>
      <div style="margin: 20px 0; text-align: center;">
        <a href="${ctaUrl}" style="display: inline-block; padding: 12px 24px; border-radius: 999px; background: #EA580C; color: #FFFFFF; font-weight: bold; font-size: 14px; text-decoration: none;">
          ${ctaLabel}
        </a>
      </div>
      <p style="margin: 0; font-size: 11px; color: #78716C; text-align: center;">
        NSCT Preparation (${siteUrl})
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: params.to,
      subject,
      text: `${heading}\n\n${isApproved ? 'Your payment is verified and your account is now open.' : `Reason: ${params.reason || ''}`}\n\nOpen: ${ctaUrl}`,
      html,
    });
    await recordEmailLog({
      category: 'payment',
      recipient: params.to,
      recipientCount: 1,
      subject,
      status: 'sent',
    });
    return { sent: true };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'SMTP error';
    await recordEmailLog({
      category: 'payment',
      recipient: params.to,
      recipientCount: 1,
      subject,
      status: 'failed',
      error: errMsg,
    });
    return { sent: false, note: errMsg };
  }
}
