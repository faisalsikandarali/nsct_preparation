import crypto from 'crypto';
import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  PART_B_CRITERIA_2027,
  PART_B_DURATION_SECONDS,
  PART_B_SCENARIOS,
  PART_B_SUGGESTED_WORDS,
  PartBScenario,
  ScenarioDifficulty,
} from '../models/partB2027';
import { PartBAttemptRecord } from '../models/userStore';
import {
  createPartBAttempt,
  deletePartBAttemptById,
  finalizePartBAttempt,
  getPartBAttemptById,
  getSitePageBySlug,
  listAllSubmittedPartBAttempts,
  listAllUsers,
  listPartBAttemptsByUser,
  updatePartBDraft,
  upsertSitePage,
} from '../repositories/nsctRepository';
import {
  isSmtpConfigured,
  sendNewPromptScenarioEmail,
} from '../services/emailService';
import {
  evaluatePartBResponse,
  getAiProviderStatus,
} from '../services/promptAssessmentService';

const CUSTOM_SCENARIOS_SLUG = 'part-b-scenarios';

interface ScenarioStoreDoc {
  custom: PartBScenario[];
  hiddenBuiltInIds: string[];
}

async function loadScenarioStore(): Promise<ScenarioStoreDoc> {
  const page = await getSitePageBySlug(CUSTOM_SCENARIOS_SLUG);
  if (!page) return { custom: [], hiddenBuiltInIds: [] };
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return { custom: [], hiddenBuiltInIds: [] };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { custom: parsed as PartBScenario[], hiddenBuiltInIds: [] };
    }
    if (parsed && typeof parsed === 'object') {
      return {
        custom: Array.isArray(parsed.custom) ? (parsed.custom as PartBScenario[]) : [],
        hiddenBuiltInIds: Array.isArray(parsed.hiddenBuiltInIds)
          ? (parsed.hiddenBuiltInIds as string[])
          : [],
      };
    }
    return { custom: [], hiddenBuiltInIds: [] };
  } catch {
    return { custom: [], hiddenBuiltInIds: [] };
  }
}

async function saveScenarioStore(store: ScenarioStoreDoc): Promise<void> {
  const now = new Date().toISOString();
  await upsertSitePage({
    slug: CUSTOM_SCENARIOS_SLUG,
    title: 'Admin Prompt Engineering Scenarios',
    subtitle: `${store.custom.length} custom scenarios`,
    sections: [{ heading: 'scenarios', body: JSON.stringify(store) }],
    updatedAt: now,
  });
}

async function getAllPartBScenarios(): Promise<PartBScenario[]> {
  const store = await loadScenarioStore();
  const hidden = new Set(store.hiddenBuiltInIds);
  const visibleBuiltIn = PART_B_SCENARIOS.filter((s) => !hidden.has(s.id));
  return [...store.custom, ...visibleBuiltIn];
}

function toPktDateKey(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const pkt = new Date(ms + 5 * 60 * 60 * 1000);
  return pkt.toISOString().slice(0, 10);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function computePromptStreak(attempts: PartBAttemptRecord[]): {
  currentDays: number;
  longestDays: number;
  todayCompleted: boolean;
} {
  const daySet = new Set<string>();
  for (const att of attempts) {
    if (att.status !== 'submitted') continue;
    const key = toPktDateKey(att.submittedAt || att.startedAt);
    if (key) daySet.add(key);
  }
  if (daySet.size === 0) {
    return { currentDays: 0, longestDays: 0, todayCompleted: false };
  }

  const todayKey = toPktDateKey(new Date().toISOString());
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const todayCompleted = daySet.has(todayKey);

  let currentDays = 0;
  let cursor = todayCompleted ? todayKey : daySet.has(yesterdayKey) ? yesterdayKey : '';
  while (cursor && daySet.has(cursor)) {
    currentDays += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  const sortedDays = Array.from(daySet).sort();
  let longestDays = 0;
  let run = 0;
  let prev = '';
  for (const day of sortedDays) {
    if (prev && shiftDateKey(prev, 1) === day) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestDays) longestDays = run;
    prev = day;
  }

  return { currentDays, longestDays, todayCompleted };
}

async function findPartBScenarioAsync(id: string): Promise<PartBScenario | undefined> {
  const all = await getAllPartBScenarios();
  return all.find((s) => s.id === id);
}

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

export async function listPartBScenarios(req: Request, res: Response): Promise<void> {
  const difficulty =
    typeof req.query.difficulty === 'string' ? req.query.difficulty.trim().toLowerCase() : '';
  const all = await getAllPartBScenarios();
  const scenarios =
    difficulty && difficulty !== 'all'
      ? all.filter((s) => s.difficulty.toLowerCase() === difficulty)
      : all;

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
  const scenario = await findPartBScenarioAsync(scenarioId);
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

  const scenario = await findPartBScenarioAsync(attempt.scenarioId);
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
  const streak = computePromptStreak(submitted);

  const allScenarios = await getAllPartBScenarios();
  const latestScenario = allScenarios[0] ?? null;
  const completedIds = new Set(submitted.map((a) => a.scenarioId));
  const latestPromptNotification = latestScenario
    ? {
        scenarioId: latestScenario.id,
        title: latestScenario.title,
        theme: latestScenario.theme,
        difficulty: latestScenario.difficulty,
        isAdminCreated: Boolean(latestScenario.isAdminCreated),
        createdAt: latestScenario.createdAt || null,
        alreadyAttempted: completedIds.has(latestScenario.id),
      }
    : null;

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
      streak,
    },
    latestPromptNotification,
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

  res.json({ attempt, scenario: (await findPartBScenarioAsync(attempt.scenarioId)) ?? null });
}

export async function getAdminPartBScenarios(_req: Request, res: Response): Promise<void> {
  const scenarios = await getAllPartBScenarios();
  const users = await listAllUsers();
  const studentCount = users.filter((u) => u.role === 'student').length;
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    scenarios,
    studentCount,
    smtpConfigured: isSmtpConfigured(),
  });
}

export async function createAdminPartBScenario(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as {
    title?: string;
    theme?: string;
    difficulty?: ScenarioDifficulty;
    scenarioDescription?: string;
    writingTask?: string;
    expectedDeliverable?: string;
    constraints?: string[] | string;
    referenceSolution?: string;
    notifyStudents?: boolean;
  };

  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
  const theme = typeof body.theme === 'string' ? body.theme.trim().slice(0, 80) : 'Prompt Engineering';
  const difficulty: ScenarioDifficulty =
    body.difficulty === 'Beginner' || body.difficulty === 'Advanced'
      ? body.difficulty
      : 'Intermediate';
  const scenarioDescription =
    typeof body.scenarioDescription === 'string' ? body.scenarioDescription.trim().slice(0, 2000) : '';
  const writingTask =
    typeof body.writingTask === 'string' ? body.writingTask.trim().slice(0, 1000) : '';
  const expectedDeliverable =
    typeof body.expectedDeliverable === 'string'
      ? body.expectedDeliverable.trim().slice(0, 1000)
      : 'A structured C1–C5 prompt with role, decomposition, constraints, tool limits, and output format.';
  const referenceSolution =
    typeof body.referenceSolution === 'string' ? body.referenceSolution.trim().slice(0, 8000) : '';

  const rawConstraints = Array.isArray(body.constraints)
    ? body.constraints
    : typeof body.constraints === 'string'
    ? body.constraints.split(/\r?\n/)
    : [];
  const constraints = rawConstraints
    .map((c) => String(c).trim())
    .filter(Boolean)
    .slice(0, 10);

  if (!title || !scenarioDescription || !writingTask) {
    res.status(400).json({
      error: 'Title, Scenario Description, and Writing Task are required.',
    });
    return;
  }

  const newScenario: PartBScenario = {
    id: `pb-admin-${crypto.randomUUID().slice(0, 8)}`,
    title,
    theme: theme || 'Prompt Engineering',
    difficulty,
    isOfficial: false,
    sourceLabel: 'Daily NSCTPreparation Prompt Challenge (Admin Published)',
    scenarioDescription,
    writingTask,
    expectedDeliverable,
    constraints:
      constraints.length > 0
        ? constraints
        : ['Include explicit role, constraints, edge cases, and verifiable output format.'],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
    ...(referenceSolution ? { referenceSolution } : {}),
    isAdminCreated: true,
    createdAt: new Date().toISOString(),
  };

  const store = await loadScenarioStore();
  await saveScenarioStore({
    ...store,
    custom: [newScenario, ...store.custom],
  });

  let emailResult: { attempted: boolean; sent: number; failed: number; note?: string } = {
    attempted: false,
    sent: 0,
    failed: 0,
  };

  if (body.notifyStudents) {
    if (!isSmtpConfigured()) {
      emailResult = {
        attempted: true,
        sent: 0,
        failed: 0,
        note: 'Scenario saved, but SMTP_USER / SMTP_PASS are not configured on the server so emails were not sent.',
      };
    } else {
      const users = await listAllUsers();
      const students = users.filter((u) => u.role === 'student' && u.email);
      const stats = await sendNewPromptScenarioEmail({
        recipients: students.map((s) => ({ email: s.email, name: s.name })),
        scenario: newScenario,
      });
      emailResult = {
        attempted: true,
        sent: stats.sent,
        failed: stats.failed,
      };
    }
  }

  res.status(201).json({
    ok: true,
    scenario: newScenario,
    emailResult,
  });
}

export async function deleteAdminPartBScenario(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '').trim();
  const store = await loadScenarioStore();

  const nextCustom = store.custom.filter((s) => s.id !== id);
  if (nextCustom.length !== store.custom.length) {
    await saveScenarioStore({ ...store, custom: nextCustom });
    res.json({ ok: true, id });
    return;
  }

  const isBuiltIn = PART_B_SCENARIOS.some((s) => s.id === id);
  if (isBuiltIn && !store.hiddenBuiltInIds.includes(id)) {
    await saveScenarioStore({
      ...store,
      hiddenBuiltInIds: [...store.hiddenBuiltInIds, id],
    });
    res.json({ ok: true, id });
    return;
  }

  res.status(404).json({ error: 'Scenario not found.' });
}

export async function getPartBLeaderboard(req: Request, res: Response): Promise<void> {
  const [attempts, users] = await Promise.all([
    listAllSubmittedPartBAttempts(),
    listAllUsers(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const byUser = new Map<string, PartBAttemptRecord[]>();
  for (const att of attempts) {
    const arr = byUser.get(att.userId) ?? [];
    arr.push(att);
    byUser.set(att.userId, arr);
  }

  const rows = Array.from(byUser.entries())
    .map(([userId, userAttempts]) => {
      const user = userMap.get(userId);
      const scores = userAttempts
        .map((a) => a.estimatedScore)
        .filter((s): s is number => typeof s === 'number');
      const bestScore = scores.length > 0 ? Math.max(...scores) : 0;
      const avgScore =
        scores.length > 0
          ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
          : 0;
      const streak = computePromptStreak(userAttempts);
      const latestAt =
        userAttempts[0]?.submittedAt || userAttempts[0]?.startedAt || new Date(0).toISOString();

      return {
        userId,
        name: user?.name || 'NSCT Student',
        university: user?.university || 'Pakistan',
        semester: user?.semester || '',
        bestScore,
        avgScore,
        totalSubmissions: userAttempts.length,
        currentStreak: streak.currentDays,
        longestStreak: streak.longestDays,
        latestAt,
      };
    })
    .sort((a, b) => {
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
      if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
      return b.totalSubmissions - a.totalSubmissions;
    });

  const ranked = rows.map((r, idx) => ({ rank: idx + 1, ...r }));
  const myEntry = req.authUser
    ? ranked.find((r) => r.userId === req.authUser!.id) ?? null
    : null;

  res.json({
    totalCompetitors: ranked.length,
    toppers: ranked.slice(0, 15),
    myRank: myEntry?.rank ?? null,
    myEntry,
  });
}

export async function getAdminPartBSubmissions(_req: Request, res: Response): Promise<void> {
  const [attempts, users] = await Promise.all([
    listAllSubmittedPartBAttempts(),
    listAllUsers(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const submissions = attempts
    .map((att) => {
      const u = userMap.get(att.userId);
      return {
        id: att.id,
        userId: att.userId,
        studentName: u?.name || 'Unknown Student',
        studentEmail: u?.email || '',
        university: u?.university || '',
        scenarioId: att.scenarioId,
        scenarioTitle: att.scenarioTitle,
        theme: att.theme,
        estimatedScore: att.estimatedScore ?? 0,
        wordCount: att.wordCount,
        timeTakenSeconds: att.timeTakenSeconds,
        submittedAt: att.submittedAt || att.startedAt,
        responseText: att.responseText,
        strengths: att.feedback?.strengths ?? [],
        weaknesses: att.feedback?.weaknesses ?? [],
      };
    })
    .sort((a, b) => {
      if (b.estimatedScore !== a.estimatedScore) return b.estimatedScore - a.estimatedScore;
      return b.submittedAt.localeCompare(a.submittedAt);
    });

  res.setHeader('Cache-Control', 'no-store');
  res.json({ submissions });
}

export async function deleteAdminPartBSubmission(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '').trim();
  const deleted = await deletePartBAttemptById(id);
  if (!deleted) {
    res.status(404).json({ error: 'Submission not found.' });
    return;
  }
  res.json({ ok: true, id });
}

export async function notifyStudentsPartBScenario(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '').trim();
  const scenario = await findPartBScenarioAsync(id);
  if (!scenario) {
    res.status(404).json({ error: 'Scenario not found.' });
    return;
  }
  if (!isSmtpConfigured()) {
    res.status(400).json({
      error: 'SMTP_USER and SMTP_PASS are not configured on the server.',
    });
    return;
  }

  const users = await listAllUsers();
  const students = users.filter((u) => u.role === 'student' && u.email);
  const stats = await sendNewPromptScenarioEmail({
    recipients: students.map((s) => ({ email: s.email, name: s.name })),
    scenario,
  });

  res.json({ ok: true, sent: stats.sent, failed: stats.failed });
}
