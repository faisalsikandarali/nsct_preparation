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
    text: `Assalam-o-Alaikum ${safeName},\n\nYour 6-digit verification code for NSCT Preparation (nsctpreparation.com) is:\n\n${otp}\n\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.\n\n— NSCT Preparation Team`,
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
          This code expires in <strong>10 minutes</strong>. Never share this code with anyone.
        </p>
      </div>
    `,
  });
}
