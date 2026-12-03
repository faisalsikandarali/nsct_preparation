import crypto from 'crypto';
import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  findPartBScenarioById,
  PART_B_CRITERIA_2027,
  PART_B_DURATION_SECONDS,
  PART_B_SCENARIOS,
  PART_B_SUGGESTED_WORDS,
} from '../models/partB2027';
import { PartBAttemptRecord } from '../models/userStore';
import {
  createPartBAttempt,
  finalizePartBAttempt,
  getPartBAttemptById,
  listPartBAttemptsByUser,
  updatePartBDraft,
} from '../repositories/nsctRepository';
import {
  evaluatePartBResponse,
  getAiProviderStatus,
} from '../services/promptAssessmentService';

const MAX_RESPONSE_CHARS = 25000;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const partBAiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many prompt evaluation requests. Please wait a few minutes.' },
});

export function listPartBScenarios(req: Request, res: Response): void {
  const difficulty =
    typeof req.query.difficulty === 'string' ? req.query.difficulty.trim().toLowerCase() : '';
  const scenarios =
    difficulty && difficulty !== 'all'
      ? PART_B_SCENARIOS.filter((s) => s.difficulty.toLowerCase() === difficulty)
      : PART_B_SCENARIOS;

  res.json({
    rubric: PART_B_CRITERIA_2027,
    durationSeconds: PART_B_DURATION_SECONDS,
    suggestedWordGuidance: PART_B_SUGGESTED_WORDS,
    aiStatus: getAiProviderStatus(),
    scenarios,
  });
}

export async function startPartBAttempt(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required to start a writing attempt.' });
    return;
  }

  const scenarioId = String(req.body?.scenarioId || '').trim();
  const scenario = findPartBScenarioById(scenarioId);
  if (!scenario) {
    res.status(400).json({ error: 'Please select a valid Part B scenario.' });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + PART_B_DURATION_SECONDS * 1000);
  const record: PartBAttemptRecord = {
    id: `pb-${crypto.randomUUID().slice(0, 10)}`,
    userId: req.authUser.id,
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    theme: scenario.theme,
    responseText: '',
    wordCount: 0,
    startedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    submittedAt: null,
    timeTakenSeconds: 0,
    status: 'draft',
    aiStatus: 'not_requested',
    estimatedScore: null,
  };

  await createPartBAttempt(record);
  res.status(201).json({ attempt: record, scenario });
}

export async function savePartBDraft(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getPartBAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Writing attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot modify another user’s draft.' });
    return;
  }
  if (attempt.status !== 'draft') {
    res.status(409).json({ error: 'This writing attempt has already been submitted.' });
    return;
  }

  const rawText = typeof req.body?.responseText === 'string' ? req.body.responseText : '';
  const responseText = rawText.slice(0, MAX_RESPONSE_CHARS);
  const wordCount = countWords(responseText);

  const updated = await updatePartBDraft(attempt.id, req.authUser.id, responseText, wordCount);
  if (!updated) {
    res.status(409).json({ error: 'Unable to save draft.' });
    return;
  }

  res.json({ ok: true, attempt: updated, savedAt: new Date().toISOString() });
}

export async function submitPartBAttempt(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getPartBAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Writing attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot submit another user’s attempt.' });
    return;
  }

  if (attempt.status === 'submitted') {
    res.json({ alreadySubmitted: true, attempt });
    return;
  }

  const rawText =
    typeof req.body?.responseText === 'string'
      ? req.body.responseText
      : attempt.responseText;
  const responseText = rawText.slice(0, MAX_RESPONSE_CHARS);
  const wordCount = countWords(responseText);

  if (wordCount === 0) {
    res.status(400).json({ error: 'Please write a prompt response before submitting.' });
    return;
  }

  const scenario = findPartBScenarioById(attempt.scenarioId);
  if (!scenario) {
    res.status(400).json({ error: 'Scenario definition not found.' });
    return;
  }

  const nowMs = Date.now();
  const startedMs = Date.parse(attempt.startedAt);
  const timeTakenSeconds = Math.min(
    PART_B_DURATION_SECONDS,
    Math.max(0, Math.round((nowMs - startedMs) / 1000))
  );

  let aiStatus: PartBAttemptRecord['aiStatus'] = 'ai_unavailable';
  let aiMessage: string | undefined;
  let estimatedScore: number | null = null;
  let feedback = undefined;

  try {
    const outcome = await evaluatePartBResponse(scenario, responseText);
    if (outcome.aiConfigured) {
      aiStatus = 'evaluated';
      estimatedScore = outcome.feedback.totalEstimatedScore;
      feedback = outcome.feedback;
    } else {
      aiStatus = 'ai_unavailable';
      aiMessage = outcome.reason;
    }
  } catch (err) {
    aiStatus = 'ai_unavailable';
    aiMessage =
      err instanceof Error
        ? `AI evaluation failed (${err.message}). Your response was saved safely.`
        : 'AI evaluation failed. Your response was saved safely.';
  }

  const finalized = await finalizePartBAttempt(attempt.id, req.authUser.id, {
    responseText,
    wordCount,
    submittedAt: new Date(nowMs).toISOString(),
    timeTakenSeconds,
    status: 'submitted',
    aiStatus,
    ...(aiMessage ? { aiMessage } : {}),
    estimatedScore,
    ...(feedback ? { feedback } : {}),
  });

  if (!finalized) {
    res.status(409).json({ error: 'Attempt was already submitted.' });
    return;
  }

  res.json({ alreadySubmitted: false, attempt: finalized });
}

export async function getMyPartBAttempts(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const all = await listPartBAttemptsByUser(req.authUser.id);
  const submitted = all.filter((a) => a.status === 'submitted');
  const drafts = all.filter((a) => a.status === 'draft');

  const evaluatedScores = submitted
    .map((a) => a.estimatedScore)
    .filter((s): s is number => typeof s === 'number');

  const criterionAgg = new Map<
    string,
    { code: string; name: string; maxMarks: number; totalEarned: number; totalMax: number }
  >();
  for (const att of submitted) {
    for (const c of att.feedback?.criteria ?? []) {
      const prev = criterionAgg.get(c.code) ?? {
        code: c.code,
        name: c.name,
        maxMarks: c.maxMarks,
        totalEarned: 0,
        totalMax: 0,
      };
      prev.totalEarned += c.estimatedMarks;
      prev.totalMax += c.maxMarks;
      criterionAgg.set(c.code, prev);
    }
  }

  const criteriaAverages = Array.from(criterionAgg.values()).map((c) => ({
    code: c.code,
    name: c.name,
    avgPct: c.totalMax > 0 ? Math.round((c.totalEarned / c.totalMax) * 100) : 0,
  }));

  const weakCriteria = criteriaAverages.filter((c) => c.avgPct < 60);
  const strongCriteria = criteriaAverages.filter((c) => c.avgPct >= 70);

  res.json({
    summary: {
      totalAttempts: submitted.length,
      draftCount: drafts.length,
      latestEstimatedScore: evaluatedScores.length > 0 ? evaluatedScores[0] : null,
      bestEstimatedScore: evaluatedScores.length > 0 ? Math.max(...evaluatedScores) : null,
      improvement:
        evaluatedScores.length >= 2
          ? evaluatedScores[0] - evaluatedScores[evaluatedScores.length - 1]
          : null,
      strongCriteria,
      weakCriteria,
    },
    attempts: all,
  });
}

export async function getPartBAttemptByIdController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getPartBAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Writing attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot access another user’s attempt.' });
    return;
  }

  res.json({ attempt, scenario: findPartBScenarioById(attempt.scenarioId) ?? null });
}
