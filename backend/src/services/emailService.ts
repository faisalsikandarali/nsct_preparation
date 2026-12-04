import dns from 'dns/promises';
import nodemailer from 'nodemailer';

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

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject: `${otp} is your NSCT Preparation verification code`,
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

  return { sent, failed };
}
