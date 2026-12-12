export interface OcrTidResult {
  transactionId: string | null;
  detectedAmountPkr: number | null;
  rawText: string;
}

const TID_PATTERNS: RegExp[] = [
  /(?:TID|TRX\s*ID|TRANSACTION\s*ID|TRAN\s*ID|REF(?:ERENCE)?\s*(?:NO|ID|#)?|ID\s*#)\s*[:#-]?\s*([A-Z0-9-]{7,20})/i,
  /\b(0[0-9]{9,13}|[1-9][0-9]{9,14})\b/,
];

const AMOUNT_PATTERNS: RegExp[] = [
  /(?:RS\.?|PKR|AMOUNT|TOTAL|PAID)\s*[:.]?\s*([0-9]{2,6}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/i,
  /\b([0-9]{3,5}\.[0-9]{2})\b/,
];

export function extractTidFromOcrText(text: string): string | null {
  const normalized = text.replace(/\r/g, '\n');
  for (const regex of TID_PATTERNS) {
    const match = normalized.match(regex);
    if (match?.[1]) {
      const cleaned = match[1].replace(/[^A-Za-z0-9-]/g, '').trim();
      if (/^03[0-9]{9}$/.test(cleaned) && regex === TID_PATTERNS[1]) {
        continue;
      }
      if (cleaned.length >= 7) return cleaned.toUpperCase();
    }
  }
  return null;
}

export function extractAmountFromOcrText(text: string): number | null {
  const normalized = text.replace(/\r/g, '\n');
  for (const regex of AMOUNT_PATTERNS) {
    const match = normalized.match(regex);
    if (match?.[1]) {
      const num = Math.round(Number(match[1].replace(/,/g, '')));
      if (Number.isFinite(num) && num >= 50 && num <= 100000) {
        return num;
      }
    }
  }
  return null;
}

export async function extractTransactionIdFromImage(
  imageDataUrl: string
): Promise<OcrTidResult> {
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    try {
      const {
        data: { text },
      } = await worker.recognize(imageDataUrl);
      const rawText = (text || '').trim();
      const transactionId = extractTidFromOcrText(rawText);
      const detectedAmountPkr = extractAmountFromOcrText(rawText);
      return { transactionId, detectedAmountPkr, rawText };
    } finally {
      await worker.terminate();
    }
  } catch {
    return { transactionId: null, detectedAmountPkr: null, rawText: '' };
  }
}
