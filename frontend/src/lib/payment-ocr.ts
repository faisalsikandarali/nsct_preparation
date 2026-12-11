export interface OcrTidResult {
  transactionId: string | null;
  rawText: string;
}

const TID_PATTERNS: RegExp[] = [
  /(?:TID|TRX\s*ID|TRANSACTION\s*ID|TRAN\s*ID|REF(?:ERENCE)?\s*(?:NO|ID|#)?|ID\s*#)\s*[:#-]?\s*([A-Z0-9-]{7,20})/i,
  /\b(0[0-9]{9,13}|[1-9][0-9]{9,14})\b/,
];

export function extractTidFromOcrText(text: string): string | null {
  const normalized = text.replace(/\r/g, '\n');
  for (const regex of TID_PATTERNS) {
    const match = normalized.match(regex);
    if (match?.[1]) {
      const cleaned = match[1].replace(/[^A-Za-z0-9-]/g, '').trim();
      // Avoid matching Pakistani 11-digit mobile numbers starting with 03xx if labeled poorly
      if (/^03[0-9]{9}$/.test(cleaned) && regex === TID_PATTERNS[1]) {
        continue;
      }
      if (cleaned.length >= 7) return cleaned.toUpperCase();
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
      return { transactionId, rawText };
    } finally {
      await worker.terminate();
    }
  } catch {
    return { transactionId: null, rawText: '' };
  }
}
