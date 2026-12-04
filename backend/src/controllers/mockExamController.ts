import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  auditQuestionBankCoverage,
  findProgrammeByCode,
  OFFICIAL_MOCK_DURATION_SECONDS,
  PublicExamQuestion,
  selectMockExamQuestions,
  toPublicExamQuestion,
} from '../models/nsct2027';
import { Difficulty } from '../models/nsctData';
import {
  MockCourseBreakdown,
  MockExamAttemptRecord,
  MockQuestionResult,
  MockResultAnalysis,
  MockSectionBreakdown,
  MockTopicBreakdown,
} from '../models/userStore';
import {
  createMockAttempt,
  finalizeMockAttempt,
  getMockAttemptById,
  listMcqs,
  listMockAttemptsByUser,
  updateMockAttemptProgress,
} from '../repositories/nsctRepository';

const VALID_LABELS = new Set(['A', 'B', 'C', 'D']);

function sanitizeAnswersMap(
  raw: unknown,
  validQuestionIds: Set<string>
): Record<string, 'A' | 'B' | 'C' | 'D'> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: Record<string, 'A' | 'B' | 'C' | 'D'> = {};
  for (const [qId, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!validQuestionIds.has(qId)) continue;
    const label = String(val).toUpperCase();
    if (VALID_LABELS.has(label)) {
      clean[qId] = label as 'A' | 'B' | 'C' | 'D';
    }
  }
  return clean;
}

function sanitizeMarkedIds(raw: unknown, validQuestionIds: Set<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && validQuestionIds.has(item)) {
      seen.add(item);
    }
  }
  return Array.from(seen);
}

function sanitizeActiveAttempt(record: MockExamAttemptRecord): {
  id: string;
  programmeCode: string;
  programmeName: string;
  configLabel: string;
  targetQuestions: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  status: MockExamAttemptRecord['status'];
  questions: PublicExamQuestion[];
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  markedForReview: string[];
  totalQuestions: number;
} {
  return {
    id: record.id,
    programmeCode: record.programmeCode,
    programmeName: record.programmeName,
    configLabel: record.configLabel,
    targetQuestions: record.targetQuestions,
    durationSeconds: record.durationSeconds,
    startedAt: record.startedAt,
    expiresAt: record.expiresAt,
    status: record.status,
    questions: record.questions.map(toPublicExamQuestion),
    answers: record.answers,
    markedForReview: record.markedForReview,
    totalQuestions: record.totalQuestions,
  };
}

function buildSectionBreakdown(
  section: 'section1' | 'section2',
  label: string,
  results: MockQuestionResult[]
): MockSectionBreakdown {
  const subset = results.filter((r) => r.section === section);
  const total = subset.length;
  const attempted = subset.filter((r) => r.selectedLabel !== null).length;
  const correct = subset.filter((r) => r.isCorrect).length;
  const incorrect = attempted - correct;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  return { section, label, total, attempted, correct, incorrect, percentage };
}

function gradeMockAttempt(
  attempt: MockExamAttemptRecord,
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
  submittedAtIso: string
): { score: number; percentage: number; analysis: MockResultAnalysis } {
  const questionResults: MockQuestionResult[] = attempt.questions.map((q) => {
    const selectedLabel = answers[q.id] ?? null;
    const isCorrect = selectedLabel !== null && selectedLabel === q.correctLabel;
    return {
      id: q.id,
      section: q.section,
      courseId: q.courseId,
      courseName: q.courseName,
      topic: q.topic,
      ...(q.topicId ? { topicId: q.topicId } : {}),
      difficulty: q.difficulty,
      question: q.question,
      options: q.options,
      selectedLabel,
      correctLabel: q.correctLabel,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = questionResults.length;
  const attemptedCount = questionResults.filter((r) => r.selectedLabel !== null).length;
  const correctCount = questionResults.filter((r) => r.isCorrect).length;
  const incorrectCount = attemptedCount - correctCount;
  const unansweredCount = totalQuestions - attemptedCount;
  const percentageScore =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const startedMs = Date.parse(attempt.startedAt);
  const submittedMs = Date.parse(submittedAtIso);
  const rawElapsed = Math.max(0, Math.round((submittedMs - startedMs) / 1000));
  const timeTakenSeconds = Math.min(attempt.durationSeconds, rawElapsed);

  const section1 = buildSectionBreakdown(
    'section1',
    'Section I: Computing Core (75% Weight)',
    questionResults
  );
  const section2 = buildSectionBreakdown(
    'section2',
    `Section II: BS ${attempt.programmeName} Domain Core (25% Weight)`,
    questionResults
  );

  const courseMap = new Map<string, MockCourseBreakdown>();
  const topicMap = new Map<string, MockTopicBreakdown>();

  for (const r of questionResults) {
    const cExisting = courseMap.get(r.courseId) ?? {
      courseId: r.courseId,
      courseName: r.courseName,
      section: r.section,
      total: 0,
      attempted: 0,
      correct: 0,
      percentage: 0,
    };
    cExisting.total += 1;
    if (r.selectedLabel !== null) cExisting.attempted += 1;
    if (r.isCorrect) cExisting.correct += 1;
    cExisting.percentage = Math.round((cExisting.correct / cExisting.total) * 100);
    courseMap.set(r.courseId, cExisting);

    const tKey = `${r.courseId}::${r.topic}`;
    const tExisting = topicMap.get(tKey) ?? {
      topic: r.topic,
      ...(r.topicId ? { topicId: r.topicId } : {}),
      courseId: r.courseId,
      courseName: r.courseName,
      total: 0,
      correct: 0,
      percentage: 0,
    };
    tExisting.total += 1;
    if (r.isCorrect) tExisting.correct += 1;
    tExisting.percentage = Math.round((tExisting.correct / tExisting.total) * 100);
    topicMap.set(tKey, tExisting);
  }

  const courseBreakdown = Array.from(courseMap.values()).sort(
    (a, b) => a.percentage - b.percentage
  );
  const topicBreakdown = Array.from(topicMap.values()).sort(
    (a, b) => a.percentage - b.percentage
  );
  const weakAreas = courseBreakdown.filter((c) => c.percentage < 60);

  return {
    score: correctCount,
    percentage: percentageScore,
    analysis: {
      disclaimer:
        'NSCTPreparation Practice Score — Not an Official HEC NSCT Result. No negative marking applied.',
      totalQuestions,
      attemptedCount,
      correctCount,
      incorrectCount,
      unansweredCount,
      percentageScore,
      timeTakenSeconds,
      section1,
      section2,
      courseBreakdown,
      topicBreakdown,
      weakAreas,
      questionResults,
    },
  };
}

async function autoExpireIfNeeded(
  attempt: MockExamAttemptRecord
): Promise<MockExamAttemptRecord> {
  if (attempt.status !== 'in_progress') return attempt;
  const nowMs = Date.now();
  const expiresMs = Date.parse(attempt.expiresAt);
  if (Number.isNaN(expiresMs) || nowMs <= expiresMs) return attempt;

  const submittedAt = new Date(expiresMs).toISOString();
  const graded = gradeMockAttempt(attempt, attempt.answers, submittedAt);
  const updated = await finalizeMockAttempt(attempt.id, attempt.userId, {
    status: 'expired',
    submittedAt,
    answers: attempt.answers,
    markedForReview: attempt.markedForReview,
    score: graded.score,
    percentage: graded.percentage,
    analysis: graded.analysis,
  });
  return updated ?? attempt;
}

export async function getMockExamAvailability(
  req: Request,
  res: Response
): Promise<void> {
  const programmeCode =
    typeof req.query.programme === 'string' ? req.query.programme.trim() : 'CS';
  const requestedCount = Math.min(
    70,
    Math.max(10, Number(req.query.count) || 60)
  );
  const difficulty = (
    typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : 'All'
  ) as Difficulty | 'All';
  const courseId =
    typeof req.query.courseId === 'string' ? req.query.courseId.trim() : undefined;

  const programme = findProgrammeByCode(programmeCode);
  if (!programme) {
    res.status(400).json({ error: 'Invalid BS programme code.' });
    return;
  }

  const allMcqs = await listMcqs();
  const selection = selectMockExamQuestions({
    allMcqs,
    programme,
    requestedCount,
    difficulty,
    courseId,
  });

  res.json({
    programme: selection.programme,
    requestedCount: selection.requestedCount,
    targetSection1: selection.targetSection1,
    targetSection2: selection.targetSection2,
    availableSection1: selection.availableSection1,
    availableSection2: selection.availableSection2,
    selectedSection1: selection.selectedSection1,
    selectedSection2: selection.selectedSection2,
    totalSelectable: selection.questions.length,
    insufficientWarning: selection.insufficientWarning,
  });
}

export async function getQuestionBankAudit(
  _req: Request,
  res: Response
): Promise<void> {
  const allMcqs = await listMcqs();
  res.json({ audit: auditQuestionBankCoverage(allMcqs) });
}

export async function startMockExam(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required to start a CBT mock exam.' });
    return;
  }

  const body = (req.body ?? {}) as {
    programmeCode?: string;
    questionCount?: number;
    durationMinutes?: number;
    difficulty?: Difficulty | 'All';
    courseId?: string;
    allowPartial?: boolean;
  };

  const programme = findProgrammeByCode(String(body.programmeCode || 'CS'));
  if (!programme) {
    res.status(400).json({ error: 'Please select a valid BS programme.' });
    return;
  }

  const requestedCount = Math.min(70, Math.max(10, Number(body.questionCount) || 60));
  const durationSeconds =
    body.durationMinutes && Number(body.durationMinutes) > 0
      ? Math.min(180, Math.max(10, Math.round(Number(body.durationMinutes)))) * 60
      : OFFICIAL_MOCK_DURATION_SECONDS;
  const difficulty: Difficulty | 'All' = body.difficulty || 'All';
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : undefined;

  const allMcqs = await listMcqs();
  const selection = selectMockExamQuestions({
    allMcqs,
    programme,
    requestedCount,
    difficulty,
    courseId,
  });

  if (selection.questions.length === 0) {
    res.status(400).json({
      error:
        'No mapped MCQs are currently available for this selection. Please adjust difficulty or check question bank coverage.',
    });
    return;
  }

  if (selection.insufficientWarning && !body.allowPartial) {
    res.status(409).json({
      error: 'Insufficient mapped MCQs for the requested configuration.',
      warning: selection.insufficientWarning,
      availability: {
        requestedCount: selection.requestedCount,
        targetSection1: selection.targetSection1,
        targetSection2: selection.targetSection2,
        availableSection1: selection.availableSection1,
        availableSection2: selection.availableSection2,
        totalSelectable: selection.questions.length,
      },
    });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationSeconds * 1000);
  const record: MockExamAttemptRecord = {
    id: `mock-${crypto.randomUUID().slice(0, 10)}`,
    userId: req.authUser.id,
    programmeCode: programme.code,
    programmeName: programme.name,
    configLabel: `Practice Configuration (${requestedCount} target MCQs · ${Math.round(durationSeconds / 60)} min)`,
    targetQuestions: requestedCount,
    durationSeconds,
    startedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    submittedAt: null,
    status: 'in_progress',
    questions: selection.questions,
    answers: {},
    markedForReview: [],
    score: null,
    totalQuestions: selection.questions.length,
    percentage: null,
  };

  await createMockAttempt(record);

  res.status(201).json({
    attempt: sanitizeActiveAttempt(record),
    warning: selection.insufficientWarning,
  });
}

export async function startGuestMockPreview(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as {
    programmeCode?: string;
    questionCount?: number;
    durationMinutes?: number;
    difficulty?: Difficulty | 'All';
    courseId?: string;
  };

  const programme = findProgrammeByCode(String(body.programmeCode || 'CS'));
  if (!programme) {
    res.status(400).json({ error: 'Please select a valid BS programme.' });
    return;
  }

  const requestedCount = Math.min(70, Math.max(10, Number(body.questionCount) || 60));
  const durationSeconds =
    body.durationMinutes && Number(body.durationMinutes) > 0
      ? Math.min(180, Math.max(10, Math.round(Number(body.durationMinutes)))) * 60
      : OFFICIAL_MOCK_DURATION_SECONDS;
  const difficulty: Difficulty | 'All' = body.difficulty || 'All';
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : undefined;

  const allMcqs = await listMcqs();
  const selection = selectMockExamQuestions({
    allMcqs,
    programme,
    requestedCount,
    difficulty,
    courseId,
  });

  if (selection.questions.length === 0) {
    res.status(400).json({
      error: 'No mapped MCQs are currently available for this programme/category filter.',
    });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationSeconds * 1000);
  res.json({
    attempt: {
      id: `guest-${crypto.randomUUID().slice(0, 8)}`,
      programmeCode: programme.code,
      programmeName: programme.name,
      configLabel: `Guest CBT (${selection.questions.length} MCQs · ${Math.round(durationSeconds / 60)} min)`,
      targetQuestions: requestedCount,
      durationSeconds,
      startedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: 'in_progress',
      questions: selection.questions,
      answers: {},
      markedForReview: [],
      totalQuestions: selection.questions.length,
    },
    warning: selection.insufficientWarning,
  });
}

export async function getActiveMockExam(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const attempts = await listMockAttemptsByUser(req.authUser.id);
  const inProgress = attempts.find((a) => a.status === 'in_progress');
  if (!inProgress) {
    res.json({ activeAttempt: null });
    return;
  }

  const checked = await autoExpireIfNeeded(inProgress);
  if (checked.status !== 'in_progress') {
    res.json({ activeAttempt: null, autoExpiredAttemptId: checked.id });
    return;
  }

  res.json({ activeAttempt: sanitizeActiveAttempt(checked) });
}

export async function getMyMockAttempts(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const rawAttempts = await listMockAttemptsByUser(req.authUser.id);
  const checked = await Promise.all(rawAttempts.map(autoExpireIfNeeded));

  const completed = checked.filter(
    (a) => a.status === 'submitted' || a.status === 'expired'
  );

  const scores = completed
    .map((a) => a.percentage)
    .filter((p): p is number => typeof p === 'number');

  const totalAttempts = completed.length;
  const bestScore = scores.length > 0 ? Math.max(...scores) : null;
  const latestScore = scores.length > 0 ? scores[0] : null;
  const averageScore =
    scores.length > 0
      ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
      : null;
  const improvement =
    scores.length >= 2 ? scores[0] - scores[scores.length - 1] : null;

  const weakCourseAgg = new Map<
    string,
    { courseId: string; courseName: string; total: number; correct: number }
  >();
  for (const att of completed) {
    for (const c of att.analysis?.courseBreakdown ?? []) {
      const prev = weakCourseAgg.get(c.courseId) ?? {
        courseId: c.courseId,
        courseName: c.courseName,
        total: 0,
        correct: 0,
      };
      prev.total += c.total;
      prev.correct += c.correct;
      weakCourseAgg.set(c.courseId, prev);
    }
  }

  const weakCourses = Array.from(weakCourseAgg.values())
    .map((c) => ({
      ...c,
      percentage: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
    }))
    .filter((c) => c.percentage < 60)
    .sort((a, b) => a.percentage - b.percentage);

  res.json({
    summary: {
      totalAttempts,
      bestScore,
      latestScore,
      averageScore,
      improvement,
      weakCourses,
    },
    attempts: completed.map((a) => ({
      id: a.id,
      programmeCode: a.programmeCode,
      programmeName: a.programmeName,
      configLabel: a.configLabel,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      score: a.score,
      totalQuestions: a.totalQuestions,
      percentage: a.percentage,
      timeTakenSeconds: a.analysis?.timeTakenSeconds ?? 0,
      section1Percentage: a.analysis?.section1.percentage ?? 0,
      section2Percentage: a.analysis?.section2.percentage ?? 0,
    })),
  });
}

export async function getMockAttemptByIdController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getMockAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Mock attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot access another user’s attempt.' });
    return;
  }

  const checked = await autoExpireIfNeeded(attempt);
  if (checked.status === 'in_progress') {
    res.json({ attempt: sanitizeActiveAttempt(checked) });
    return;
  }

  res.json({
    attempt: {
      id: checked.id,
      programmeCode: checked.programmeCode,
      programmeName: checked.programmeName,
      configLabel: checked.configLabel,
      status: checked.status,
      startedAt: checked.startedAt,
      submittedAt: checked.submittedAt,
      score: checked.score,
      totalQuestions: checked.totalQuestions,
      percentage: checked.percentage,
      analysis: checked.analysis,
    },
  });
}

export async function saveMockAttemptProgressController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getMockAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Mock attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot modify another user’s attempt.' });
    return;
  }

  const checked = await autoExpireIfNeeded(attempt);
  if (checked.status !== 'in_progress') {
    res.status(409).json({
      error: 'This mock attempt is already finalized.',
      autoSubmitted: checked.status === 'expired',
    });
    return;
  }

  const validIds = new Set(checked.questions.map((q) => q.id));
  const body = (req.body ?? {}) as {
    answers?: unknown;
    markedForReview?: unknown;
  };
  const answers = sanitizeAnswersMap(body.answers, validIds);
  const markedForReview = sanitizeMarkedIds(body.markedForReview, validIds);

  const updated = await updateMockAttemptProgress(
    checked.id,
    req.authUser.id,
    answers,
    markedForReview
  );
  if (!updated) {
    res.status(409).json({ error: 'Unable to update attempt progress.' });
    return;
  }

  res.json({ ok: true, savedAt: new Date().toISOString() });
}

export async function submitMockAttemptController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const id = String(req.params.id || '').trim();
  const attempt = await getMockAttemptById(id);
  if (!attempt) {
    res.status(404).json({ error: 'Mock attempt not found.' });
    return;
  }
  if (attempt.userId !== req.authUser.id) {
    res.status(403).json({ error: 'Forbidden: cannot submit another user’s attempt.' });
    return;
  }

  // Prevent duplicate submissions
  if (attempt.status !== 'in_progress') {
    res.json({
      alreadySubmitted: true,
      attempt: {
        id: attempt.id,
        programmeCode: attempt.programmeCode,
        programmeName: attempt.programmeName,
        configLabel: attempt.configLabel,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        percentage: attempt.percentage,
        analysis: attempt.analysis,
      },
    });
    return;
  }

  const validIds = new Set(attempt.questions.map((q) => q.id));
  const body = (req.body ?? {}) as {
    answers?: unknown;
    markedForReview?: unknown;
    timedOut?: boolean;
  };

  const answers =
    body.answers !== undefined
      ? sanitizeAnswersMap(body.answers, validIds)
      : attempt.answers;
  const markedForReview =
    body.markedForReview !== undefined
      ? sanitizeMarkedIds(body.markedForReview, validIds)
      : attempt.markedForReview;

  const isExpired =
    Boolean(body.timedOut) || Date.now() > Date.parse(attempt.expiresAt);
  const submittedAt = new Date().toISOString();
  const graded = gradeMockAttempt(attempt, answers, submittedAt);

  const finalized = await finalizeMockAttempt(attempt.id, req.authUser.id, {
    status: isExpired ? 'expired' : 'submitted',
    submittedAt,
    answers,
    markedForReview,
    score: graded.score,
    percentage: graded.percentage,
    analysis: graded.analysis,
  });

  if (!finalized) {
    res.status(409).json({ error: 'Attempt was already submitted.' });
    return;
  }

  res.json({
    alreadySubmitted: false,
    attempt: {
      id: finalized.id,
      programmeCode: finalized.programmeCode,
      programmeName: finalized.programmeName,
      configLabel: finalized.configLabel,
      status: finalized.status,
      startedAt: finalized.startedAt,
      submittedAt: finalized.submittedAt,
      score: finalized.score,
      totalQuestions: finalized.totalQuestions,
      percentage: finalized.percentage,
      analysis: finalized.analysis,
    },
  });
}
