import { Request, Response } from 'express';
import crypto from 'crypto';
import {
  AdItem,
  AdPlacement,
  AdTheme,
  Difficulty,
  MCQItem,
  SubjectArea,
} from '../models/nsctData';
import { BS_PROGRAMMES_2027 } from '../models/nsct2027';
import {
  AttemptRecord,
  BlogPost,
  ContactSubmission,
  PaymentRequestRecord,
  PolicySection,
  SitePageDoc,
  buildDefaultPrivacyPage,
  calculateCompetitionScore,
  toPublicUser,
} from '../models/userStore';
import {
  getStoredPaymentConfig,
  validatePaymentProofInput,
} from './paymentController';
import {
  countMcqs,
  createPaymentRequest,
  createUser,
  deleteAdById,
  deleteBlogById,
  deleteCategoryById,
  deleteContactById,
  deleteMcqById,
  deleteRankingByUserId,
  deleteUserById,
  findBlogBySlug,
  findCategoryByIdOrSlug,
  findDuplicatePaymentProof,
  findMcqsByIds,
  findUserByEmail,
  findUserById,
  getLearningProgressByUserId,
  getSitePageBySlug,
  getStudyPlannerByUserId,
  getUnlockedAchievementsMap,
  getUserAreaProgressMap,
  getUserSeenMcqIds,
  insertAd,
  insertBlog,
  insertCategory,
  insertContact,
  insertMcqsBulk,
  listAds,
  listAllUsers,
  listBlogs,
  listCategories,
  listContacts,
  listMcqs,
  listPaymentRequests,
  listMockAttemptsByUser,
  listPartBAttemptsByUser,
  listRankings,
  listUserAttempts,
  markUserVerifiedById,
  recordAttemptAndProgress,
  unlockAchievementsForUser,
  updateAdById,
  updateBlogById,
  updateCategoryRecord,
  updateUserLoginFailure,
  updateUserOtpById,
  updateUserPasswordById,
  updateUserProfileById,
  updateUserRoleById,
  upsertLearningProgressByUserId,
  upsertRankingRecord,
  upsertSitePage,
  upsertStudyPlannerByUserId,
} from '../repositories/nsctRepository';
import {
  isSmtpConfigured,
  listEmailLogs,
  sendOtpEmail,
  validateEmailForOtp,
} from '../services/emailService';
import { runStudyAndInactivityReminders } from '../services/studyReminderService';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  hashPassword,
  isValidEmail,
  revokeToken,
  signAccessToken,
  validatePasswordStrength,
  verifyPassword,
} from '../utils/security';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

export async function getSiteData(_req: Request, res: Response): Promise<void> {
  const [categories, totalMcqs] = await Promise.all([
    listCategories(false),
    countMcqs(),
  ]);

  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.json({
    brand: 'nsctpreparation',
    domain: 'nsctpreparation.com',
    database: 'mysql',
    status: 'online',
    routes: [
      '/syllabus',
      '/practice',
      '/rankings',
      '/dashboard',
      '/exam-guide',
      '/contact',
      '/login',
      '/signup',
      '/admin',
      '/privacy',
    ],
    stats: {
      totalMcqs,
      subjectAreas: categories.length,
      officialTopics: categories.reduce((acc, a) => acc + a.topicCount, 0),
    },
  });
}

export async function getSyllabus(req: Request, res: Response): Promise<void> {
  const areaFilter = typeof req.query.area === 'string' ? req.query.area.trim().toLowerCase() : '';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const allAreas = await listCategories(false);
  const filtered = allAreas.filter((area) => {
    if (areaFilter && area.id !== areaFilter && area.slug !== areaFilter) {
      return false;
    }
    if (!query) return true;
    return (
      area.name.toLowerCase().includes(query) ||
      area.description.toLowerCase().includes(query) ||
      area.topics.some((t) => t.toLowerCase().includes(query))
    );
  });

  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.json({
    totalAreas: allAreas.length,
    totalTopics: allAreas.reduce((sum, a) => sum + a.topicCount, 0),
    totalMcqs: allAreas.reduce((sum, a) => sum + a.mcqCount, 0),
    areas: filtered,
  });
}

function sampleWeightedQuestions(
  pool: MCQItem[],
  categories: SubjectArea[],
  limit: number
): MCQItem[] {
  if (pool.length <= limit) return pool;
  const selected: MCQItem[] = [];
  const usedIds = new Set<string>();

  for (const area of categories) {
    const quota = Math.max(1, Math.round((area.weight / 100) * limit));
    const areaItems = pool.filter((q) => q.areaId === area.id && !usedIds.has(q.id));
    for (const item of areaItems.slice(0, quota)) {
      if (selected.length < limit) {
        selected.push(item);
        usedIds.add(item.id);
      }
    }
  }

  for (const item of pool) {
    if (selected.length >= limit) break;
    if (!usedIds.has(item.id)) {
      selected.push(item);
      usedIds.add(item.id);
    }
  }

  return shuffleArray(selected);
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function getQuestions(req: Request, res: Response): Promise<void> {
  const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
  const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';
  const courseId = typeof req.query.courseId === 'string' ? req.query.courseId.trim() : '';
  const topicId = typeof req.query.topicId === 'string' ? req.query.topicId.trim() : '';
  const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : 'practice';
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const includeSeen = req.query.includeSeen === 'true';

  const [pool, categories, seenIds, userProgress] = await Promise.all([
    listMcqs({ area, difficulty, courseId, topicId }),
    listCategories(false),
    req.authUser && !includeSeen ? getUserSeenMcqIds(req.authUser.id) : Promise.resolve(new Set<string>()),
    req.authUser
      ? getUserAreaProgressMap(req.authUser.id)
      : Promise.resolve({} as Awaited<ReturnType<typeof getUserAreaProgressMap>>),
  ]);

  const TARGET_MCQS_PER_CATEGORY = 100;
  const isSpecificArea = Boolean(area && area !== 'all');
  const relevantCategories = isSpecificArea
    ? categories.filter((c) => c.id === area)
    : categories;
  const targetMcqs = Math.max(
    TARGET_MCQS_PER_CATEGORY,
    relevantCategories.length * TARGET_MCQS_PER_CATEGORY
  );

  let statsAttempted = 0;
  let statsCorrect = 0;
  if (req.authUser) {
    if (isSpecificArea) {
      const areaStats = userProgress[area];
      statsAttempted = areaStats?.answered ?? 0;
      statsCorrect = areaStats?.correct ?? 0;
    } else {
      for (const s of Object.values(userProgress)) {
        statsAttempted += s.answered;
        statsCorrect += s.correct;
      }
    }
  }
  const statsWrong = Math.max(0, statsAttempted - statsCorrect);

  const totalAvailable = pool.length;
  const unseenPool =
    req.authUser && !includeSeen ? pool.filter((q) => !seenIds.has(q.id)) : pool;
  const shuffled = shuffleArray(unseenPool);

  const questions =
    mode === 'mock'
      ? sampleWeightedQuestions(shuffled, categories, limit)
      : shuffled.slice(0, limit);

  const unseenRemaining = Math.max(0, unseenPool.length - questions.length);
  const seenCount = totalAvailable - unseenPool.length;
  const hasMore = unseenRemaining > 0;
  const allCompleted = totalAvailable > 0 && unseenPool.length === 0 && !includeSeen;

  res.json({
    mode,
    count: questions.length,
    totalAvailable,
    seenCount,
    unseenRemaining,
    allCompleted,
    userStats: {
      targetMcqs,
      attempted: statsAttempted,
      correct: statsCorrect,
      wrong: statsWrong,
    },
    offset: 0,
    limit,
    hasMore,
    questions,
  });
}

export async function getActiveAds(req: Request, res: Response): Promise<void> {
  const adConfig = await loadAdsterraConfig();
  if (!adConfig.adsEnabled) {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ads: [], adsEnabled: false });
    return;
  }
  const placement = typeof req.query.placement === 'string' ? req.query.placement.trim() : undefined;
  const ads = await listAds(true, placement || undefined);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ads, adsEnabled: true });
}

export async function submitAttempt(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = req.body as {
    mode?: 'practice' | 'mock';
    areaId?: string;
    answers?: unknown;
    durationSeconds?: number;
    isRepeat?: boolean;
  };

  if (
    !body.answers ||
    typeof body.answers !== 'object' ||
    Array.isArray(body.answers)
  ) {
    res.status(400).json({ error: 'Answers map is required.' });
    return;
  }

  const answers = body.answers as Record<string, string>;
  const mode = body.mode === 'mock' ? 'mock' : 'practice';
  const areaId = typeof body.areaId === 'string' && body.areaId.trim() ? body.areaId.trim() : 'all';
  const durationSeconds = Math.max(0, Math.min(86400, Number(body.durationSeconds) || 0));

  const questionIds = Object.keys(answers);
  const matchedMcqs = await findMcqsByIds(questionIds);
  const mcqMap = new Map(matchedMcqs.map((q) => [q.id, q]));

  const areaDeltas: Record<string, { answered: number; correct: number }> = {};

  const evaluated = questionIds
    .map((id) => {
      const q = mcqMap.get(id);
      if (!q) return null;
      const chosen = String(answers[id]);
      const isCorrect = chosen === q.correctLabel;

      if (!areaDeltas[q.areaId]) {
        areaDeltas[q.areaId] = { answered: 0, correct: 0 };
      }
      areaDeltas[q.areaId].answered += 1;
      if (isCorrect) {
        areaDeltas[q.areaId].correct += 1;
      }

      return {
        id: q.id,
        areaId: q.areaId,
        chosen,
        correctLabel: q.correctLabel,
        isCorrect,
        explanation: q.explanation,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const total = evaluated.length;
  const score = evaluated.filter((e) => e.isCorrect).length;
  const wrongCount = total - score;
  const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;
  const { avgSecondsPerQuestion, competitionScore } = calculateCompetitionScore(
    score,
    wrongCount,
    durationSeconds
  );

  const nowIso = new Date().toISOString();
  const record: AttemptRecord = {
    id: `att-${crypto.randomUUID().slice(0, 8)}`,
    userId: req.authUser.id,
    mode,
    areaId,
    score,
    wrongCount,
    total,
    accuracy,
    durationSeconds,
    avgSecondsPerQuestion,
    competitionScore,
    createdAt: nowIso,
  };

  const seenIds = await getUserSeenMcqIds(req.authUser.id);
  const isRepeatAttempt =
    mode === 'mock'
      ? Boolean(body.isRepeat)
      : Boolean(body.isRepeat) ||
        (evaluated.length > 0 && evaluated.every((e) => seenIds.has(e.id)));

  await recordAttemptAndProgress(
    record,
    areaDeltas,
    evaluated.map((e) => e.id)
  );

  let ranking: { rank: number | null; totalCompetitors: number } = {
    rank: null,
    totalCompetitors: 0,
  };
  const countedForRanking = total > 0 && !isRepeatAttempt;
  if (countedForRanking) {
    ranking = await upsertRankingRecord({
      userId: req.authUser.id,
      name: req.authUser.name,
      university: req.authUser.university,
      semester: req.authUser.semester,
      mode,
      areaId,
      correctCount: score,
      wrongCount,
      totalQuestions: total,
      accuracy,
      durationSeconds,
      avgSecondsPerQuestion,
      competitionScore,
      updatedAt: nowIso,
    });
  } else {
    const allRankings = await listRankings({});
    const existingIdx = allRankings.findIndex((r) => r.userId === req.authUser?.id);
    ranking = {
      rank: existingIdx >= 0 ? existingIdx + 1 : null,
      totalCompetitors: allRankings.length,
    };
  }

  res.status(201).json({
    attempt: record,
    results: evaluated,
    rank: ranking.rank,
    totalCompetitors: ranking.totalCompetitors,
    countedForRanking,
  });
}

export async function getRankings(req: Request, res: Response): Promise<void> {
  const modeFilter = typeof req.query.mode === 'string' ? req.query.mode.trim() : 'all';
  const areaFilter = typeof req.query.area === 'string' ? req.query.area.trim() : 'all';

  const sorted = await listRankings({ mode: modeFilter, area: areaFilter });
  const top10 = sorted.slice(0, 10);

  let myRank: number | null = null;
  let myEntry: (typeof top10)[number] | null = null;

  if (req.authUser) {
    const found = sorted.find((e) => e.userId === req.authUser?.id);
    if (found) {
      myRank = found.rank;
      myEntry = found;
    }
  }

  res.json({
    scoringRule: '+100/correct + speed bonus (up to +45/correct) - 35/wrong',
    totalCompetitors: sorted.length,
    toppers: top10,
    myRank,
    myEntry,
  });
}

export async function getDashboard(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const [categories, userProgress, attempts, rankings] = await Promise.all([
    listCategories(true),
    getUserAreaProgressMap(req.authUser.id),
    listUserAttempts(req.authUser.id),
    listRankings({}),
  ]);

  const TARGET_MCQS_PER_CATEGORY = 100;

  const areas = categories.map((area) => {
    const stats = userProgress[area.id] ?? { answered: 0, correct: 0, topicsMastered: 0 };
    const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
    const liveMcqCount = (area as SubjectArea & { liveMcqCount?: number }).liveMcqCount ?? 0;
    const targetMcqs = Math.max(TARGET_MCQS_PER_CATEGORY, liveMcqCount);
    const progressPercent =
      targetMcqs > 0 ? Math.min(100, Math.round((stats.answered / targetMcqs) * 100)) : 0;
    return {
      id: area.id,
      name: area.name,
      shortName: area.shortName,
      weight: area.weight,
      topicCount: area.topicCount,
      topicsMastered: Math.min(area.topicCount, stats.topicsMastered),
      mcqCount: area.mcqCount,
      targetMcqs,
      availableMcqs: liveMcqCount,
      answered: stats.answered,
      correct: stats.correct,
      accuracy,
      progressPercent,
    };
  });

  const totalAnswered = areas.reduce((s, a) => s + a.answered, 0);
  const totalCorrect = areas.reduce((s, a) => s + a.correct, 0);
  const totalTopicsMastered = areas.reduce((s, a) => s + a.topicsMastered, 0);
  const myRanking = rankings.find((r) => r.userId === req.authUser?.id) ?? null;

  res.json({
    user: req.authUser,
    myRank: myRanking?.rank ?? null,
    myBestScore: myRanking?.competitionScore ?? null,
    summary: {
      totalMcqs: areas.reduce((s, a) => s + a.targetMcqs, 0),
      totalTopics: categories.reduce((s, a) => s + a.topicCount, 0),
      totalAnswered,
      totalCorrect,
      overallAccuracy: totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
      topicsMastered: totalTopicsMastered,
      streakDays: attempts.length > 0 ? Math.min(30, attempts.length + 1) : 0,
    },
    areas,
    recentAttempts: attempts.slice(0, 10),
  });
}

export async function submitContact(req: Request, res: Response): Promise<void> {
  const { name, email, subject, message } = req.body as Partial<ContactSubmission>;
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    res.status(400).json({ error: 'Name, email, and message are required.' });
    return;
  }
  if (!isValidEmail(email.trim())) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  const entry: ContactSubmission = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    name: name.trim().slice(0, 100),
    email: email.trim().toLowerCase(),
    subject: (subject ?? 'General Inquiry').trim().slice(0, 120),
    message: message.trim().slice(0, 2000),
    createdAt: new Date().toISOString(),
  };
  await insertContact(entry);

  res.status(201).json({
    ok: true,
    id: entry.id,
    message: 'Thanks for reaching out. We received your note.',
  });
}

export async function signup(req: Request, res: Response): Promise<void> {
  const { name, email, password, semester, university } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    semester?: string;
    university?: string;
  };

  if (!name?.trim() || name.trim().length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }

  const normalizedEmail = (email ?? '').trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  const emailCheck = await validateEmailForOtp(normalizedEmail);
  if (!emailCheck.ok) {
    res.status(400).json({ error: emailCheck.error });
    return;
  }

  const normalizedSemester = (semester ?? '').trim();
  if (!normalizedSemester || normalizedSemester.length > 40) {
    res.status(400).json({ error: 'Please select your current semester.' });
    return;
  }

  const normalizedUniversity = (university ?? '').trim();
  if (normalizedUniversity.length < 2 || normalizedUniversity.length > 120) {
    res.status(400).json({ error: 'Please enter your university name (at least 2 characters).' });
    return;
  }

  if (typeof password !== 'string') {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }
  const pwError = validatePasswordStrength(password);
  if (pwError) {
    res.status(400).json({ error: pwError });
    return;
  }

  const paymentConfig = await getStoredPaymentConfig();
  if (paymentConfig.paymentRequired) {
    const existingPaidCheck = await findUserByEmail(normalizedEmail);
    if (existingPaidCheck) {
      if (existingPaidCheck.paymentStatus === 'pending') {
        res.status(409).json({
          error:
            'Your registration and payment proof are already under review (approval takes up to 2 hours).',
        });
        return;
      }
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    const rawBody = (req.body ?? {}) as {
      paymentMethod?: unknown;
      transactionId?: unknown;
      screenshotDataUrl?: unknown;
    };
    const hasProof =
      (typeof rawBody.transactionId === 'string' && rawBody.transactionId.trim().length > 0) ||
      (typeof rawBody.screenshotDataUrl === 'string' && rawBody.screenshotDataUrl.trim().length > 0);

    if (!hasProof) {
      const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
      const nowIso = new Date().toISOString();
      const publicUser = await createUser({
        id: userId,
        name: name.trim().slice(0, 80),
        email: normalizedEmail,
        semester: normalizedSemester,
        university: normalizedUniversity,
        role: 'student',
        passwordHash: hashPassword(password),
        isVerified: true,
        paymentStatus: 'pending',
        otpCode: null,
        otpExpiresAt: null,
        otpSendCount: 0,
        failedLoginAttempts: 0,
        lockedUntil: null,
        createdAt: nowIso,
      });
      const { token } = signAccessToken(publicUser);
      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
      res.status(201).json({
        ok: true,
        needsPayment: true,
        token,
        user: publicUser,
      });
      return;
    }

    const proof = validatePaymentProofInput(rawBody);
    if (!proof.ok) {
      res.status(proof.status).json({ error: proof.error });
      return;
    }

    const duplicate = await findDuplicatePaymentProof(
      proof.transactionId,
      proof.screenshotHash
    );
    if (duplicate) {
      res.status(409).json({
        error:
          'This Transaction ID or payment screenshot has already been used. Please submit your own original payment.',
      });
      return;
    }

    const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const nowIso = new Date().toISOString();
    await createUser({
      id: userId,
      name: name.trim().slice(0, 80),
      email: normalizedEmail,
      semester: normalizedSemester,
      university: normalizedUniversity,
      role: 'student',
      passwordHash: hashPassword(password),
      isVerified: true,
      paymentStatus: 'pending',
      otpCode: null,
      otpExpiresAt: null,
      otpSendCount: 0,
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: nowIso,
    });

    const payReq: PaymentRequestRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 10)}`,
      userId,
      userName: name.trim().slice(0, 80),
      userEmail: normalizedEmail,
      university: normalizedUniversity,
      semester: normalizedSemester,
      method: proof.method,
      amountPkr: paymentConfig.feeAmountPkr,
      transactionId: proof.transactionId,
      screenshotDataUrl: proof.screenshotDataUrl,
      screenshotHash: proof.screenshotHash,
      status: 'pending',
      createdAt: nowIso,
    };
    await createPaymentRequest(payReq);

    res.status(201).json({
      ok: true,
      paymentPending: true,
      email: normalizedEmail,
      message:
        'Your payment proof has been submitted to Admin. Your account will be approved within 2 hours and you will receive a confirmation email.',
    });
    return;
  }

  if (!isSmtpConfigured()) {
    res.status(503).json({
      error:
        'Email OTP verification is not configured on this server yet (SMTP_USER / SMTP_PASS missing). Please use Continue with Google.',
    });
    return;
  }

  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    if (existing.isVerified === false) {
      const sentCount = existing.otpSendCount ?? 0;
      if (sentCount >= 2) {
        res.status(429).json({
          error:
            'Maximum 2 OTP codes can be sent per email address. Please enter the code sent to your inbox/spam or use Continue with Google.',
          maxOtpReached: true,
        });
        return;
      }
      const nextSentCount = sentCount + 1;
      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpExpiresAt = Date.now() + 2 * 60 * 1000;
      await updateUserOtpById(existing.id, otp, otpExpiresAt, nextSentCount);
      try {
        await sendOtpEmail({ to: normalizedEmail, name: existing.name, otp });
      } catch {
        res.status(502).json({
          error: 'Unable to deliver verification email. Please verify your email address and try again.',
        });
        return;
      }
      res.status(200).json({
        ok: true,
        needsVerification: true,
        email: normalizedEmail,
        otpExpiresInSeconds: 120,
        otpSendCount: nextSentCount,
        maxOtpSends: 2,
        message: `Verification code ${nextSentCount} of 2 sent to your email (valid for 2 minutes).`,
      });
      return;
    }
    res.status(409).json({ error: 'An account with that email already exists.' });
    return;
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpExpiresAt = Date.now() + 2 * 60 * 1000;

  try {
    await sendOtpEmail({ to: normalizedEmail, name: name.trim().slice(0, 80), otp });
  } catch {
    res.status(502).json({
      error: 'Unable to deliver verification email to this address. Please check your email and try again.',
    });
    return;
  }

  await createUser({
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: name.trim().slice(0, 80),
    email: normalizedEmail,
    semester: normalizedSemester,
    university: normalizedUniversity,
    role: 'student',
    passwordHash: hashPassword(password),
    isVerified: false,
    otpCode: otp,
    otpExpiresAt,
    otpSendCount: 1,
    failedLoginAttempts: 0,
    lockedUntil: null,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({
    ok: true,
    needsVerification: true,
    email: normalizedEmail,
    otpExpiresInSeconds: 120,
    otpSendCount: 1,
    maxOtpSends: 2,
    message: 'Verification code 1 of 2 sent to your email (valid for 2 minutes).',
  });
}

export async function verifyEmailOtp(req: Request, res: Response): Promise<void> {
  const { email, otp } = (req.body ?? {}) as { email?: string; otp?: string };
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const cleanOtp = (otp ?? '').trim();

  if (!isValidEmail(normalizedEmail) || !/^\d{6}$/.test(cleanOtp)) {
    res.status(400).json({ error: 'Valid email and 6-digit OTP code are required.' });
    return;
  }

  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    res.status(404).json({ error: 'No account found for this email address.' });
    return;
  }

  if (user.isVerified !== false) {
    const publicUser = toPublicUser(user);
    const { token } = signAccessToken(publicUser);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    res.json({ token, user: publicUser });
    return;
  }

  if (!user.otpCode || !user.otpExpiresAt || user.otpExpiresAt < Date.now()) {
    res.status(400).json({ error: 'OTP code has expired. Please request a new code.' });
    return;
  }

  if (user.otpCode !== cleanOtp) {
    res.status(400).json({ error: 'Invalid 6-digit OTP code. Please check your email and try again.' });
    return;
  }

  const verified = await markUserVerifiedById(user.id);
  const publicUser = toPublicUser(verified ?? { ...user, isVerified: true });
  const { token } = signAccessToken(publicUser);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.json({ token, user: publicUser });
}

export async function resendEmailOtp(req: Request, res: Response): Promise<void> {
  const { email } = (req.body ?? {}) as { email?: string };
  const normalizedEmail = (email ?? '').trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  if (!isSmtpConfigured()) {
    res.status(503).json({
      error: 'Email OTP service is not configured on this server yet.',
    });
    return;
  }

  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    res.status(404).json({ error: 'No account found for this email address.' });
    return;
  }

  if (user.isVerified !== false) {
    res.status(400).json({ error: 'This email is already verified. Please sign in.' });
    return;
  }

  const sentCount = user.otpSendCount ?? 0;
  if (sentCount >= 2) {
    res.status(429).json({
      error:
        'Maximum 2 OTP codes can be sent per email address. Please check your inbox/spam or use Continue with Google.',
      maxOtpReached: true,
    });
    return;
  }

  const nextSentCount = sentCount + 1;
  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpExpiresAt = Date.now() + 2 * 60 * 1000;
  await updateUserOtpById(user.id, otp, otpExpiresAt, nextSentCount);

  try {
    await sendOtpEmail({ to: normalizedEmail, name: user.name, otp });
  } catch {
    res.status(502).json({ error: 'Failed to send verification email. Please try again.' });
    return;
  }

  res.json({
    ok: true,
    otpExpiresInSeconds: 120,
    otpSendCount: nextSentCount,
    maxOtpSends: 2,
    message: `Final verification code (${nextSentCount} of 2) sent to your email (valid for 2 minutes).`,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email?: string; password?: string };
  const normalizedEmail = (email ?? '').trim().toLowerCase();

  if (!isValidEmail(normalizedEmail) || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const user = await findUserByEmail(normalizedEmail);
  if (!user) {
    hashPassword('timing-balance-dummy');
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.lockedUntil && user.lockedUntil > Date.now()) {
    const secondsLeft = Math.ceil((user.lockedUntil - Date.now()) / 1000);
    res.status(429).json({
      error: `Account temporarily locked due to failed attempts. Try again in ${secondsLeft}s.`,
    });
    return;
  }

  const passwordValid = verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    const nextFailed = user.failedLoginAttempts + 1;
    if (nextFailed >= MAX_FAILED_LOGINS) {
      await updateUserLoginFailure(user.id, 0, Date.now() + LOCKOUT_MS);
      res.status(429).json({
        error: 'Account temporarily locked for 5 minutes due to 5 failed login attempts.',
      });
      return;
    }
    await updateUserLoginFailure(user.id, nextFailed, null);
    const remaining = MAX_FAILED_LOGINS - nextFailed;
    res.status(401).json({
      error: `Invalid email or password. (${remaining} attempt${remaining === 1 ? '' : 's'} remaining before 5-minute lockout.)`,
    });
    return;
  }

  if (user.failedLoginAttempts > 0 || user.lockedUntil !== null) {
    await updateUserLoginFailure(user.id, 0, null);
  }

  if (user.isVerified === false) {
    res.status(403).json({
      error: 'Please verify your email first using the 6-digit OTP sent to your inbox.',
      needsVerification: true,
      email: user.email,
    });
    return;
  }

  if (user.role !== 'admin' && user.paymentStatus === 'pending') {
    res.status(403).json({
      error:
        'Your payment proof is under review. Your account will be opened within 2 hours after admin verifies your payment.',
    });
    return;
  }

  if (user.role !== 'admin' && user.paymentStatus === 'rejected') {
    res.status(403).json({
      error:
        'Your payment proof was rejected by admin. Please upload a clear screenshot or valid Transaction ID (TID) below.',
    });
    return;
  }

  const publicUser = toPublicUser(user);
  const { token } = signAccessToken(publicUser);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.json({ token, user: publicUser });
}

interface GoogleTokenInfo {
  aud?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
}

export async function googleAuth(req: Request, res: Response): Promise<void> {
  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) {
    res.status(503).json({
      error: 'Google Sign-In is not configured on the server yet. Please set GOOGLE_CLIENT_ID.',
    });
    return;
  }

  const { accessToken, credential } = (req.body ?? {}) as {
    accessToken?: unknown;
    credential?: unknown;
  };

  let verifiedEmail = '';
  let verifiedName = '';

  try {
    if (typeof accessToken === 'string' && accessToken.trim()) {
      const tokenInfoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken.trim())}`
      );
      if (!tokenInfoRes.ok) {
        res.status(401).json({ error: 'Invalid or expired Google access token.' });
        return;
      }
      const tokenInfo = (await tokenInfoRes.json()) as GoogleTokenInfo;
      if (tokenInfo.aud !== clientId) {
        res.status(401).json({ error: 'Google token audience mismatch.' });
        return;
      }

      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken.trim()}` },
      });
      if (!userInfoRes.ok) {
        res.status(401).json({ error: 'Unable to fetch Google profile.' });
        return;
      }
      const profile = (await userInfoRes.json()) as GoogleTokenInfo;
      const isVerified = profile.email_verified === true || profile.email_verified === 'true';
      if (!isVerified || !profile.email) {
        res.status(401).json({ error: 'Google account email is not verified.' });
        return;
      }
      verifiedEmail = profile.email.trim().toLowerCase();
      verifiedName = (profile.name || verifiedEmail.split('@')[0] || 'Student').trim();
    } else if (typeof credential === 'string' && credential.trim()) {
      const idRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential.trim())}`
      );
      if (!idRes.ok) {
        res.status(401).json({ error: 'Invalid or expired Google credential.' });
        return;
      }
      const idInfo = (await idRes.json()) as GoogleTokenInfo;
      const isVerified = idInfo.email_verified === true || idInfo.email_verified === 'true';
      if (idInfo.aud !== clientId || !isVerified || !idInfo.email) {
        res.status(401).json({ error: 'Google credential could not be verified.' });
        return;
      }
      verifiedEmail = idInfo.email.trim().toLowerCase();
      verifiedName = (idInfo.name || verifiedEmail.split('@')[0] || 'Student').trim();
    } else {
      res.status(400).json({ error: 'Google token is required.' });
      return;
    }
  } catch {
    res.status(502).json({ error: 'Failed to verify Google Sign-In with Google servers.' });
    return;
  }

  if (!isValidEmail(verifiedEmail)) {
    res.status(400).json({ error: 'Invalid email returned by Google.' });
    return;
  }

  const paymentConfig = await getStoredPaymentConfig();
  const existing = await findUserByEmail(verifiedEmail);
  if (existing) {
    if (existing.role !== 'admin' && existing.paymentStatus === 'pending') {
      const reqs = await listPaymentRequests();
      const hasPendingProof = reqs.some(
        (r) => r.userId === existing.id && r.status === 'pending'
      );
      if (hasPendingProof) {
        res.status(403).json({
          error:
            'Your payment proof is under review. Your account will be opened within 2 hours after admin verifies your payment.',
        });
        return;
      }
    }
    if (existing.failedLoginAttempts > 0 || existing.lockedUntil !== null) {
      await updateUserLoginFailure(existing.id, 0, null);
    }
    const verifiedExisting =
      existing.isVerified === false ? await markUserVerifiedById(existing.id) : existing;
    const publicUser = toPublicUser(verifiedExisting ?? existing);
    const { token } = signAccessToken(publicUser);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    res.json({ token, user: publicUser, isNewUser: false });
    return;
  }

  const cleanName = verifiedName.replace(/[<>]/g, '').slice(0, 80) || 'Student';
  const publicUser = await createUser({
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: cleanName,
    email: verifiedEmail,
    semester: '',
    university: '',
    role: 'student',
    passwordHash: hashPassword(crypto.randomBytes(32).toString('hex')),
    isVerified: true,
    paymentStatus: paymentConfig.paymentRequired ? 'pending' : 'approved',
    otpCode: null,
    otpExpiresAt: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
    createdAt: new Date().toISOString(),
  });

  const { token } = signAccessToken(publicUser);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.status(201).json({ token, user: publicUser, isNewUser: true });
}

export function logout(req: Request, res: Response): void {
  if (req.tokenPayload?.jti) {
    revokeToken(req.tokenPayload.jti, req.tokenPayload.exp);
  }
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  res.json({ ok: true, message: 'Logged out successfully.' });
}

export function getMe(req: Request, res: Response): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  res.json({ user: req.authUser });
}

function hasScriptOrHtmlInjection(value: string): boolean {
  return (
    /[<>]/.test(value) ||
    /javascript\s*:/i.test(value) ||
    /data\s*:\s*text\/html/i.test(value) ||
    /\bon\w+\s*=/i.test(value)
  );
}

export async function updateMyProfile(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = (req.body ?? {}) as {
    name?: unknown;
    email?: unknown;
    university?: unknown;
    semester?: unknown;
    currentPassword?: unknown;
  };

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const university = typeof body.university === 'string' ? body.university.trim() : '';
  const semester = typeof body.semester === 'string' ? body.semester.trim() : '';

  if (
    hasScriptOrHtmlInjection(name) ||
    hasScriptOrHtmlInjection(email) ||
    hasScriptOrHtmlInjection(university) ||
    hasScriptOrHtmlInjection(semester)
  ) {
    res.status(400).json({ error: 'Invalid characters or HTML/script tags are not allowed.' });
    return;
  }

  if (name.length < 2 || name.length > 100) {
    res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (university.length < 2 || university.length > 120) {
    res.status(400).json({ error: 'University must be between 2 and 120 characters.' });
    return;
  }
  if (semester.length < 1 || semester.length > 40) {
    res.status(400).json({ error: 'Semester must be between 1 and 40 characters.' });
    return;
  }

  const currentUser = await findUserById(req.authUser.id);
  if (!currentUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (email !== currentUser.email.toLowerCase()) {
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    if (!currentPassword || !verifyPassword(currentPassword, currentUser.passwordHash)) {
      res.status(401).json({ error: 'Current password is required to change your email.' });
      return;
    }
    const existing = await findUserByEmail(email);
    if (existing && existing.id !== currentUser.id) {
      res.status(409).json({ error: 'This email address is already in use.' });
      return;
    }
  }

  const updated = await updateUserProfileById(currentUser.id, {
    name,
    email,
    university,
    semester,
  });
  if (!updated) {
    res.status(404).json({ error: 'Unable to update profile.' });
    return;
  }

  const { token } = signAccessToken(updated);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.json({ token, user: updated });
}

export async function changeMyPassword(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = (req.body ?? {}) as {
    currentPassword?: unknown;
    newPassword?: unknown;
  };
  const currentPassword =
    typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!currentPassword) {
    res.status(400).json({ error: 'Current password is required.' });
    return;
  }

  const pwError = validatePasswordStrength(newPassword);
  if (pwError) {
    res.status(400).json({ error: pwError });
    return;
  }

  const currentUser = await findUserById(req.authUser.id);
  if (!currentUser) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (!verifyPassword(currentPassword, currentUser.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  await updateUserPasswordById(currentUser.id, hashPassword(newPassword));
  res.json({ ok: true, message: 'Password updated successfully.' });
}

export async function getMyBookmarks(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const progress = await getLearningProgressByUserId(req.authUser.id);
  res.json({ bookmarkedLessons: progress.bookmarkedLessons });
}

export async function toggleMyBookmark(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const lessonKey =
    typeof req.body?.lessonKey === 'string' ? req.body.lessonKey.trim() : '';
  if (!lessonKey || lessonKey.length > 160 || hasScriptOrHtmlInjection(lessonKey)) {
    res.status(400).json({ error: 'Valid lessonKey is required.' });
    return;
  }

  const current = await getLearningProgressByUserId(req.authUser.id);
  const exists = current.bookmarkedLessons.includes(lessonKey);
  const bookmarkedLessons = exists
    ? current.bookmarkedLessons.filter((k) => k !== lessonKey)
    : [...current.bookmarkedLessons, lessonKey];

  const saved = await upsertLearningProgressByUserId(req.authUser.id, {
    ...current,
    bookmarkedLessons,
    updatedAt: new Date().toISOString(),
  });
  res.json({ bookmarkedLessons: saved.bookmarkedLessons });
}

function sanitizeLessonKeys(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 160) continue;
    seen.add(trimmed);
    if (seen.size >= 500) break;
  }
  return Array.from(seen);
}

export async function getLearningProgress(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const progress = await getLearningProgressByUserId(req.authUser.id);
  res.json({ progress });
}

export async function saveLearningProgress(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = (req.body ?? {}) as {
    completedLessons?: unknown;
    inProgressLessons?: unknown;
    bookmarkedLessons?: unknown;
    lastVisited?: unknown;
  };

  const completedLessons = sanitizeLessonKeys(body.completedLessons);
  const completedSet = new Set(completedLessons);
  const inProgressLessons = sanitizeLessonKeys(body.inProgressLessons).filter(
    (k) => !completedSet.has(k)
  );
  const bookmarkedLessons = sanitizeLessonKeys(body.bookmarkedLessons);

  let lastVisited:
    | {
        courseId: string;
        courseName: string;
        topicSlug: string;
        topicTitle: string;
        visitedAt: string;
      }
    | undefined;

  if (body.lastVisited && typeof body.lastVisited === 'object' && !Array.isArray(body.lastVisited)) {
    const lv = body.lastVisited as Record<string, unknown>;
    if (
      typeof lv.courseId === 'string' &&
      typeof lv.courseName === 'string' &&
      typeof lv.topicSlug === 'string' &&
      typeof lv.topicTitle === 'string'
    ) {
      lastVisited = {
        courseId: lv.courseId.trim().slice(0, 100),
        courseName: lv.courseName.trim().slice(0, 140),
        topicSlug: lv.topicSlug.trim().slice(0, 120),
        topicTitle: lv.topicTitle.trim().slice(0, 180),
        visitedAt:
          typeof lv.visitedAt === 'string' && !Number.isNaN(Date.parse(lv.visitedAt))
            ? lv.visitedAt
            : new Date().toISOString(),
      };
    }
  }

  const saved = await upsertLearningProgressByUserId(req.authUser.id, {
    completedLessons,
    inProgressLessons,
    bookmarkedLessons,
    ...(lastVisited ? { lastVisited } : {}),
    updatedAt: new Date().toISOString(),
  });

  res.json({ progress: saved });
}

const VALID_PLANNER_CATEGORIES = new Set(['learning', 'mock', 'part-b', 'revision']);

export async function getStudyPlanner(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const planner = await getStudyPlannerByUserId(req.authUser.id);
  res.json({ planner });
}

export async function saveStudyPlanner(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = (req.body ?? {}) as {
    dailyGoalMinutes?: unknown;
    weeklyLessonTarget?: unknown;
    weeklyMockTarget?: unknown;
    tasks?: unknown;
  };

  const dailyGoalMinutes = Math.min(480, Math.max(15, Math.round(Number(body.dailyGoalMinutes) || 60)));
  const weeklyLessonTarget = Math.min(30, Math.max(1, Math.round(Number(body.weeklyLessonTarget) || 5)));
  const weeklyMockTarget = Math.min(14, Math.max(1, Math.round(Number(body.weeklyMockTarget) || 2)));

  const rawTasks = Array.isArray(body.tasks) ? body.tasks : [];
  const tasks = rawTasks
    .slice(0, 60)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const t = item as Record<string, unknown>;
      const title = typeof t.title === 'string' ? t.title.trim().slice(0, 140) : '';
      if (!title) return null;
      const category =
        typeof t.category === 'string' && VALID_PLANNER_CATEGORIES.has(t.category)
          ? (t.category as 'learning' | 'mock' | 'part-b' | 'revision')
          : 'learning';
      const dueDate =
        typeof t.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)
          ? t.dueDate
          : new Date().toISOString().slice(0, 10);
      return {
        id:
          typeof t.id === 'string' && t.id.trim()
            ? t.id.trim().slice(0, 48)
            : `task-${crypto.randomUUID().slice(0, 8)}`,
        title,
        category,
        dueDate,
        completed: Boolean(t.completed),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const saved = await upsertStudyPlannerByUserId(req.authUser.id, {
    dailyGoalMinutes,
    weeklyLessonTarget,
    weeklyMockTarget,
    tasks,
    updatedAt: new Date().toISOString(),
  });

  res.json({ planner: saved });
}

export async function getDashboardAchievements(req: Request, res: Response): Promise<void> {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const userId = req.authUser.id;
  const [learnProg, mockAttempts, partBAttempts, practiceAttempts, areaProgress, planner, existingMap] =
    await Promise.all([
      getLearningProgressByUserId(userId),
      listMockAttemptsByUser(userId),
      listPartBAttemptsByUser(userId),
      listUserAttempts(userId),
      getUserAreaProgressMap(userId),
      getStudyPlannerByUserId(userId),
      getUnlockedAchievementsMap(userId),
    ]);

  const completedLessons = learnProg.completedLessons.length;
  const submittedMocks = mockAttempts.filter(
    (a) => a.status === 'submitted' || a.status === 'expired'
  ).length;
  const submittedPartB = partBAttempts.filter((a) => a.status === 'submitted').length;
  const completedPlannerTasks = planner.tasks.filter((t) => t.completed).length;
  const totalAnsweredMcqs = Object.values(areaProgress).reduce(
    (sum, a) => sum + a.answered,
    0
  );
  const streakDays = practiceAttempts.length > 0 ? Math.min(30, practiceAttempts.length + 1) : 0;

  const specs = [
    {
      id: 'first-lesson',
      title: 'First Lesson Completed',
      description: 'Complete your first Computing Core lesson in the Learning Center.',
      category: 'learning' as const,
      progressCurrent: Math.min(1, completedLessons),
      progressTarget: 1,
    },
    {
      id: 'core-explorer-5',
      title: 'Core Explorer (5 Lessons)',
      description: 'Complete 5 lessons across the NSCT 2027 Computing Core.',
      category: 'learning' as const,
      progressCurrent: Math.min(5, completedLessons),
      progressTarget: 5,
    },
    {
      id: 'first-part-a-mock',
      title: 'Part A CBT Challenger',
      description: 'Complete your first NSCT 2027 Part A CBT Mock Test.',
      category: 'part-a' as const,
      progressCurrent: Math.min(1, submittedMocks),
      progressTarget: 1,
    },
    {
      id: 'first-part-b-prompt',
      title: 'Part B Prompt Author',
      description: 'Submit your first Part B scenario prompt response.',
      category: 'part-b' as const,
      progressCurrent: Math.min(1, submittedPartB),
      progressTarget: 1,
    },
    {
      id: 'planner-starter',
      title: 'Organized Planner (3 Tasks)',
      description: 'Complete 3 tasks in your Study Planner.',
      category: 'planner' as const,
      progressCurrent: Math.min(3, completedPlannerTasks),
      progressTarget: 3,
    },
    {
      id: 'streak-3-days',
      title: 'Consistent Learner (3+ Day Streak)',
      description: 'Maintain an active practice streak of 3 or more days.',
      category: 'consistency' as const,
      progressCurrent: Math.min(3, streakDays),
      progressTarget: 3,
    },
    {
      id: 'mcq-century',
      title: 'MCQ Practice Century (100+)',
      description: 'Answer 100 or more practice MCQs across any subjects.',
      category: 'part-a' as const,
      progressCurrent: Math.min(100, totalAnsweredMcqs),
      progressTarget: 100,
    },
  ];

  const newlyUnlockedIds = specs
    .filter((s) => s.progressCurrent >= s.progressTarget && !existingMap[s.id])
    .map((s) => s.id);

  const mergedMap =
    newlyUnlockedIds.length > 0
      ? await unlockAchievementsForUser(userId, newlyUnlockedIds)
      : existingMap;

  const achievements = specs.map((s) => {
    const unlockedAt = mergedMap[s.id] ?? null;
    const unlocked = Boolean(unlockedAt) || s.progressCurrent >= s.progressTarget;
    return {
      ...s,
      unlocked,
      unlockedAt,
    };
  });

  res.json({
    unlockedCount: achievements.filter((a) => a.unlocked).length,
    totalCount: achievements.length,
    achievements,
  });
}

// ==========================================
// ADMIN CONTROLLERS (RBAC: role === 'admin')
// ==========================================

export async function getAdminOverview(_req: Request, res: Response): Promise<void> {
  const [users, categories, mcqs, ads, contacts, rankings, blogs, existingPrivacy] =
    await Promise.all([
      listAllUsers(),
      listCategories(true),
      listMcqs(),
      listAds(false),
      listContacts(),
      listRankings({}),
      listBlogs(false),
      getSitePageBySlug('privacy'),
    ]);

  const privacyPage = existingPrivacy ?? buildDefaultPrivacyPage();

  const rankByUser = new Map(rankings.map((r) => [r.userId, r]));
  const enrichedUsers = users.map((u) => {
    const r = rankByUser.get(u.id);
    return {
      ...u,
      rank: r?.rank ?? null,
      bestScore: r?.competitionScore ?? null,
    };
  });

  res.json({
    totalUsers: enrichedUsers.length,
    users: enrichedUsers,
    totalCategories: categories.length,
    categories,
    totalMcqs: mcqs.length,
    mcqs,
    totalAds: ads.length,
    ads,
    totalContacts: contacts.length,
    contacts,
    totalRanked: rankings.length,
    rankings,
    totalBlogs: blogs.length,
    blogs,
    privacyPage,
  });
}

interface RawBulkMcqInput {
  id?: string | number;
  areaId?: string;
  topic?: string;
  difficulty?: string;
  question?: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  options?: Array<string | { label?: string; text?: string }>;
  correctLabel?: string;
  answer?: string;
  explanation?: string;
}

function normalizeQuestionText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function bulkUploadMcqs(req: Request, res: Response): Promise<void> {
  const {
    items: rawItems,
    questions: rawQuestions,
    targetAreaId,
    targetCourseId,
    targetTopicId,
    targetTopic,
    defaultDifficulty,
  } = req.body as {
    items?: (RawBulkMcqInput & { courseId?: string; topicId?: string })[];
    questions?: (RawBulkMcqInput & { courseId?: string; topicId?: string })[];
    targetAreaId?: string;
    targetCourseId?: string;
    targetTopicId?: string;
    targetTopic?: string;
    defaultDifficulty?: Difficulty;
  };
  const items = Array.isArray(rawItems) ? rawItems : rawQuestions;
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Provide a non-empty questions/items array of MCQs to upload.' });
    return;
  }
  if (items.length > 200) {
    res.status(400).json({ error: 'Maximum 200 MCQs per bulk upload batch.' });
    return;
  }

  const [categories, existingMcqs] = await Promise.all([
    listCategories(false),
    listMcqs({}),
  ]);
  const existingKeys = new Set(
    existingMcqs.map((m) => `${m.areaId}::${normalizeQuestionText(m.question)}`)
  );

  const inserted: MCQItem[] = [];
  const errors: string[] = [];
  let duplicateCount = 0;

  const allDomainCourses = BS_PROGRAMMES_2027.flatMap((p) =>
    p.courses.map((c) => ({ ...c, programmeCode: p.code }))
  );

  items.forEach((raw, idx) => {
    const rowNum = idx + 1;
    const areaId = (targetAreaId || raw.areaId || '').trim();
    const matchedArea = categories.find((a) => a.id === areaId || a.slug === areaId);
    const resolvedCourseId = (raw.courseId || targetCourseId || '').trim();
    const matchedDomain = allDomainCourses.find(
      (d) => d.id === resolvedCourseId || d.id === areaId
    );
    const area =
      matchedArea ??
      (matchedDomain
        ? {
            id: matchedDomain.id,
            name: matchedDomain.name,
            topics: [targetTopic || matchedDomain.name],
          }
        : undefined);
    if (!area) {
      errors.push(`Row ${rowNum}: Unknown category/areaId "${areaId}".`);
      return;
    }

    const question = (raw.question ?? '').trim();
    if (question.length < 5) {
      errors.push(`Row ${rowNum}: Question text is too short.`);
      return;
    }

    const dedupeKey = `${area.id}::${normalizeQuestionText(question)}`;
    if (existingKeys.has(dedupeKey)) {
      duplicateCount += 1;
      return;
    }

    let options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
    if (Array.isArray(raw.options) && raw.options.length === 4) {
      const labels: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      options = labels.map((lbl, i) => {
        const entry = raw.options?.[i];
        const text = typeof entry === 'string' ? entry.trim() : String(entry?.text ?? '').trim();
        return { label: lbl, text };
      });
    } else {
      options = [
        { label: 'A', text: (raw.optionA ?? '').trim() },
        { label: 'B', text: (raw.optionB ?? '').trim() },
        { label: 'C', text: (raw.optionC ?? '').trim() },
        { label: 'D', text: (raw.optionD ?? '').trim() },
      ];
    }

    if (options.some((o) => !o.text)) {
      errors.push(`Row ${rowNum}: All four options (A, B, C, D) are required.`);
      return;
    }

    let correctUpper = (raw.correctLabel ?? '').trim().toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(correctUpper) && typeof raw.answer === 'string') {
      const ans = raw.answer.trim();
      const exactMatch = options.find((o) => o.text === ans);
      const ciMatch = exactMatch ?? options.find((o) => o.text.toLowerCase() === ans.toLowerCase());
      if (ciMatch) {
        correctUpper = ciMatch.label;
      } else if (['A', 'B', 'C', 'D'].includes(ans.toUpperCase())) {
        correctUpper = ans.toUpperCase();
      }
    }
    if (!['A', 'B', 'C', 'D'].includes(correctUpper)) {
      errors.push(
        `Row ${rowNum}: Answer "${raw.answer ?? raw.correctLabel ?? ''}" must match one of the 4 options or be A/B/C/D.`
      );
      return;
    }

    const diffRaw = (raw.difficulty ?? defaultDifficulty ?? 'Moderate').trim().toLowerCase();
    const difficulty: Difficulty =
      diffRaw === 'easy' ? 'Easy' : diffRaw === 'difficult' ? 'Difficult' : 'Moderate';

    const resolvedTopic = (
      (raw.topic ?? '').trim() ||
      (targetTopic ?? '').trim() ||
      area.topics[0] ||
      'General'
    ).slice(0, 120);
    const resolvedTopicId = (raw.topicId || targetTopicId || '').trim() || undefined;

    const finalCourseId = matchedDomain?.id || resolvedCourseId || undefined;
    existingKeys.add(dedupeKey);
    inserted.push({
      id: `mcq-${area.id.slice(0, 4)}-${crypto.randomUUID().slice(0, 6)}`,
      areaId: area.id,
      areaName: area.name,
      topic: resolvedTopic,
      ...(finalCourseId ? { courseId: finalCourseId } : {}),
      ...(resolvedTopicId ? { topicId: resolvedTopicId } : {}),
      difficulty,
      question,
      options,
      correctLabel: correctUpper as 'A' | 'B' | 'C' | 'D',
      explanation:
        (raw.explanation ?? '').trim() ||
        `Option ${correctUpper} is the verified correct answer for ${area.name}.`,
    });
  });

  if (errors.length > 0) {
    res.status(400).json({ error: errors[0], errors });
    return;
  }

  if (inserted.length > 0) {
    await insertMcqsBulk(inserted);
  }
  const totalMcqs = await countMcqs();

  res.status(201).json({
    ok: true,
    insertedCount: inserted.length,
    duplicateCount,
    totalMcqs,
    items: inserted,
  });
}

export async function deduplicateMcqs(req: Request, res: Response): Promise<void> {
  const { areaId } = (req.body ?? {}) as { areaId?: string };
  const mcqs = await listMcqs({
    area: areaId && areaId !== 'all' ? areaId : undefined,
  });

  const seen = new Set<string>();
  const duplicateIds: string[] = [];
  for (const m of mcqs) {
    const key = `${m.areaId}::${normalizeQuestionText(m.question)}`;
    if (seen.has(key)) {
      duplicateIds.push(m.id);
    } else {
      seen.add(key);
    }
  }

  for (const id of duplicateIds) {
    await deleteMcqById(id);
  }

  const totalMcqs = await countMcqs();
  res.json({
    ok: true,
    removedCount: duplicateIds.length,
    totalMcqs,
  });
}

export async function clearMcqs(req: Request, res: Response): Promise<void> {
  const { areaId } = (req.body ?? {}) as { areaId?: string };
  const mcqs = await listMcqs({
    area: areaId && areaId !== 'all' ? areaId : undefined,
  });

  for (const m of mcqs) {
    await deleteMcqById(m.id);
  }

  const totalMcqs = await countMcqs();
  res.json({
    ok: true,
    removedCount: mcqs.length,
    totalMcqs,
  });
}

export async function trimMcqsPerCategory(req: Request, res: Response): Promise<void> {
  const rawMax = Number(req.body?.maxPerCategory ?? 100);
  const maxPerCategory = Math.max(10, Math.min(500, Number.isFinite(rawMax) ? Math.floor(rawMax) : 100));

  const [categories, allMcqs] = await Promise.all([listCategories(false), listMcqs({})]);
  const toDeleteIds: string[] = [];
  const summaryByCategory: Record<string, { before: number; after: number }> = {};

  for (const cat of categories) {
    const catMcqs = allMcqs.filter((m) => m.areaId === cat.id);
    if (catMcqs.length <= maxPerCategory) {
      summaryByCategory[cat.id] = { before: catMcqs.length, after: catMcqs.length };
      continue;
    }

    // Keep a balanced split across Easy, Moderate, Difficult
    const easy = catMcqs.filter((m) => m.difficulty === 'Easy');
    const moderate = catMcqs.filter((m) => m.difficulty === 'Moderate');
    const difficult = catMcqs.filter((m) => m.difficulty === 'Difficult');

    const keepIds = new Set<string>();
    const targetEach = Math.floor(maxPerCategory / 3);
    for (const q of easy.slice(0, targetEach)) keepIds.add(q.id);
    for (const q of moderate.slice(0, targetEach)) keepIds.add(q.id);
    for (const q of difficult.slice(0, targetEach)) keepIds.add(q.id);

    for (const q of catMcqs) {
      if (keepIds.size >= maxPerCategory) break;
      keepIds.add(q.id);
    }

    for (const q of catMcqs) {
      if (!keepIds.has(q.id)) toDeleteIds.push(q.id);
    }
    summaryByCategory[cat.id] = { before: catMcqs.length, after: keepIds.size };
  }

  for (const id of toDeleteIds) {
    await deleteMcqById(id);
  }

  const totalMcqs = await countMcqs();
  res.json({
    ok: true,
    maxPerCategory,
    removedCount: toDeleteIds.length,
    totalMcqs,
    summaryByCategory,
  });
}

export async function deleteMcq(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const removed = await deleteMcqById(id);
  if (!removed) {
    res.status(404).json({ error: 'MCQ not found.' });
    return;
  }
  const totalMcqs = await countMcqs();
  res.json({ ok: true, id, totalMcqs });
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const { name, shortName, weight, description, topics } = req.body as {
    name?: string;
    shortName?: string;
    weight?: number;
    description?: string;
    topics?: string[] | string;
  };

  if (!name?.trim() || name.trim().length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }

  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  if (!slug || (await findCategoryByIdOrSlug(slug))) {
    res.status(409).json({ error: 'A category with a similar name already exists.' });
    return;
  }

  const topicList = Array.isArray(topics)
    ? topics.map((t) => String(t).trim()).filter(Boolean)
    : typeof topics === 'string'
      ? topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      : ['Core Concepts'];

  const newArea: SubjectArea = {
    id: slug,
    slug,
    name: name.trim(),
    shortName: (shortName ?? name).trim().slice(0, 24),
    weight: Math.min(100, Math.max(1, Number(weight) || 5)),
    topicCount: Math.max(1, topicList.length),
    mcqCount: 50,
    description:
      (description ?? '').trim() || `Practice questions and key concepts for ${name.trim()}.`,
    topics: topicList.length > 0 ? topicList : ['Core Concepts'],
  };

  await insertCategory(newArea);
  res.status(201).json({ ok: true, category: newArea });
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { name, shortName, weight, description } = req.body as {
    name?: string;
    shortName?: string;
    weight?: number;
    description?: string;
  };

  const updated = await updateCategoryRecord(id, {
    name: name?.trim() || undefined,
    shortName: shortName?.trim() || undefined,
    weight: typeof weight === 'number' && !Number.isNaN(weight)
      ? Math.min(100, Math.max(1, weight))
      : undefined,
    description: typeof description === 'string' && description.trim() ? description.trim() : undefined,
  });

  if (!updated) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }

  res.json({ ok: true, category: updated });
}

function sanitizeSafeTargetUrl(rawUrl: string | undefined, fallback = '/practice'): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // invalid URL
  }
  return fallback;
}

export async function createAd(req: Request, res: Response): Promise<void> {
  const {
    title,
    description,
    ctaText,
    targetUrl,
    badge,
    placement,
    theme,
    isActive,
  } = req.body as Partial<AdItem>;

  if (!title?.trim() || !description?.trim()) {
    res.status(400).json({ error: 'Ad title and description are required.' });
    return;
  }

  const validPlacements: AdPlacement[] = [
    'top-banner',
    'practice-inline',
    'footer-spotlight',
    'popup-interstitial',
  ];
  const validThemes: AdTheme[] = ['lime', 'dark', 'cream'];

  const newAd: AdItem = {
    id: `ad-${crypto.randomUUID().slice(0, 8)}`,
    title: title.trim().slice(0, 100),
    description: description.trim().slice(0, 260),
    ctaText: (ctaText ?? 'Learn More').trim().slice(0, 40),
    targetUrl: sanitizeSafeTargetUrl(targetUrl, '/practice'),
    badge: (badge ?? 'Sponsored').trim().slice(0, 24),
    placement: validPlacements.includes(placement as AdPlacement)
      ? (placement as AdPlacement)
      : 'top-banner',
    theme: validThemes.includes(theme as AdTheme) ? (theme as AdTheme) : 'lime',
    isActive: isActive !== false,
    createdAt: new Date().toISOString(),
  };

  await insertAd(newAd);
  res.status(201).json({ ok: true, ad: newAd });
}

export async function updateAd(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { isActive, title, description, ctaText, targetUrl, badge, placement, theme } =
    req.body as Partial<AdItem>;

  const updated = await updateAdById(id, {
    ...(typeof isActive === 'boolean' ? { isActive } : {}),
    ...(title?.trim() ? { title: title.trim().slice(0, 100) } : {}),
    ...(description?.trim() ? { description: description.trim().slice(0, 260) } : {}),
    ...(ctaText?.trim() ? { ctaText: ctaText.trim().slice(0, 40) } : {}),
    ...(targetUrl?.trim() ? { targetUrl: sanitizeSafeTargetUrl(targetUrl, '/practice') } : {}),
    ...(badge?.trim() ? { badge: badge.trim().slice(0, 24) } : {}),
    ...(placement &&
      ['top-banner', 'practice-inline', 'footer-spotlight', 'popup-interstitial'].includes(placement)
      ? { placement }
      : {}),
    ...(theme && ['lime', 'dark', 'cream'].includes(theme) ? { theme } : {}),
  });

  if (!updated) {
    res.status(404).json({ error: 'Ad not found.' });
    return;
  }

  res.json({ ok: true, ad: updated });
}

export async function deleteAd(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const removed = await deleteAdById(id);
  if (!removed) {
    res.status(404).json({ error: 'Ad not found.' });
    return;
  }
  res.json({ ok: true, id });
}

export async function deleteAdminRanking(req: Request, res: Response): Promise<void> {
  const userId = String(req.params.userId);
  const removed = await deleteRankingByUserId(userId);
  if (!removed) {
    res.status(404).json({ error: 'Ranking entry not found.' });
    return;
  }
  res.json({ ok: true, userId });
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const removed = await deleteCategoryById(id);
  if (!removed) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  res.json({ ok: true, id });
}

export async function updateAdminUserRole(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'student' ? 'student' : null;
  if (!role) {
    res.status(400).json({ error: 'Role must be "student" or "admin".' });
    return;
  }
  if (req.authUser?.id === id && role !== 'admin') {
    res.status(400).json({ error: 'You cannot demote your own active admin account.' });
    return;
  }
  const updated = await updateUserRoleById(id, role);
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ ok: true, user: updated });
}

export async function updateAdminUserPassword(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  const pwError = validatePasswordStrength(newPassword);
  if (pwError) {
    res.status(400).json({ error: pwError });
    return;
  }

  const updated = await updateUserPasswordById(id, hashPassword(newPassword));
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ ok: true, user: updated });
}

export async function deleteAdminUser(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  if (req.authUser?.id === id) {
    res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    return;
  }
  const removed = await deleteUserById(id);
  if (!removed) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ ok: true, id });
}

export async function deleteContact(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const removed = await deleteContactById(id);
  if (!removed) {
    res.status(404).json({ error: 'Contact message not found.' });
    return;
  }
  res.json({ ok: true, id });
}

// ==========================================
// BLOG & SITE PAGES CONTROLLERS
// ==========================================

function slugifyText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}

export async function getPublicBlogs(_req: Request, res: Response): Promise<void> {
  const blogs = await listBlogs(true);
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.json({ blogs });
}

export async function getPublicBlogBySlug(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug);
  const blog = await findBlogBySlug(slug, true);
  if (!blog) {
    res.status(404).json({ error: 'Blog post not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.json({ blog });
}

export async function createBlog(req: Request, res: Response): Promise<void> {
  const { title, slug, excerpt, category, readTime, content, author, isPublished } =
    req.body as Partial<BlogPost>;

  if (!title?.trim() || !excerpt?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Title, excerpt, and content are required.' });
    return;
  }

  let finalSlug = slugifyText(slug?.trim() ? slug : title);
  if (!finalSlug) finalSlug = `post-${crypto.randomUUID().slice(0, 6)}`;

  const duplicate = await findBlogBySlug(finalSlug, false);
  if (duplicate) {
    finalSlug = `${finalSlug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  const words = content.trim().split(/\s+/).length;
  const computedReadTime = `${Math.max(1, Math.ceil(words / 180))} min read`;

  const blog: BlogPost = {
    id: `blog-${crypto.randomUUID().slice(0, 8)}`,
    slug: finalSlug,
    title: title.trim().slice(0, 180),
    excerpt: excerpt.trim().slice(0, 320),
    category: (category ?? 'Exam Strategy').trim().slice(0, 80) || 'Exam Strategy',
    readTime: (readTime ?? computedReadTime).trim().slice(0, 32),
    content: content.trim(),
    author: (author ?? req.authUser?.name ?? 'nsctpreparation Editorial').trim().slice(0, 100),
    isPublished: isPublished !== false,
    createdAt: new Date().toISOString(),
  };

  await insertBlog(blog);
  res.status(201).json({ ok: true, blog });
}

export async function updateBlog(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { title, slug, excerpt, category, readTime, content, author, isPublished } =
    req.body as Partial<BlogPost>;

  const patch: Partial<BlogPost> = {};
  if (title?.trim()) patch.title = title.trim().slice(0, 180);
  if (slug?.trim()) patch.slug = slugifyText(slug);
  if (excerpt?.trim()) patch.excerpt = excerpt.trim().slice(0, 320);
  if (category?.trim()) patch.category = category.trim().slice(0, 80);
  if (readTime?.trim()) patch.readTime = readTime.trim().slice(0, 32);
  if (content?.trim()) patch.content = content.trim();
  if (author?.trim()) patch.author = author.trim().slice(0, 100);
  if (typeof isPublished === 'boolean') patch.isPublished = isPublished;

  const updated = await updateBlogById(id, patch);
  if (!updated) {
    res.status(404).json({ error: 'Blog post not found.' });
    return;
  }
  res.json({ ok: true, blog: updated });
}

export async function deleteBlog(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const removed = await deleteBlogById(id);
  if (!removed) {
    res.status(404).json({ error: 'Blog post not found.' });
    return;
  }
  res.json({ ok: true, id });
}

export async function getPublicSitePage(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug).toLowerCase();
  const page = await getSitePageBySlug(slug);
  if (!page) {
    if (slug === 'privacy') {
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json({ page: buildDefaultPrivacyPage() });
      return;
    }
    res.status(404).json({ error: 'Page not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.json({ page });
}

export async function upsertAdminSitePage(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug).toLowerCase();
  if (!['privacy'].includes(slug)) {
    res.status(400).json({ error: 'Unsupported editable page slug.' });
    return;
  }

  const { title, subtitle, sections } = req.body as Partial<SitePageDoc>;
  if (!title?.trim()) {
    res.status(400).json({ error: 'Page title is required.' });
    return;
  }

  const cleanedSections: PolicySection[] = Array.isArray(sections)
    ? sections
      .filter((s) => s && typeof s.heading === 'string' && typeof s.body === 'string')
      .map((s) => ({
        heading: s.heading.trim().slice(0, 160),
        body: s.body.trim().slice(0, 4000),
      }))
      .filter((s) => s.heading.length > 0 && s.body.length > 0)
    : [];

  if (cleanedSections.length === 0) {
    res.status(400).json({ error: 'Add at least one section with heading and body.' });
    return;
  }

  const doc: SitePageDoc = {
    slug,
    title: title.trim().slice(0, 160),
    subtitle: (subtitle ?? `Last updated: ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`)
      .trim()
      .slice(0, 200),
    sections: cleanedSections,
    updatedAt: new Date().toISOString(),
  };

  const saved = await upsertSitePage(doc);
  res.json({ ok: true, page: saved });
}

export interface HomePosterDoc {
  enabled: boolean;
  imageUrl: string;
  title: string;
  targetUrl: string;
  updatedAt: string;
}

const DEFAULT_HOME_POSTER: HomePosterDoc = {
  enabled: true,
  imageUrl: '/nsct-poster.png',
  title: 'NSCT 2027 Preparation Platform',
  targetUrl: '/learn',
  updatedAt: new Date(0).toISOString(),
};

function parsePosterFromPage(page: SitePageDoc | null): HomePosterDoc {
  if (!page || !Array.isArray(page.sections) || page.sections.length === 0) {
    return DEFAULT_HOME_POSTER;
  }
  try {
    const parsed = JSON.parse(page.sections[0].body) as Partial<HomePosterDoc>;
    const enabled = typeof parsed.enabled === 'boolean' ? parsed.enabled : true;
    const rawImg = typeof parsed.imageUrl === 'string' ? parsed.imageUrl.trim() : '';
    return {
      enabled,
      imageUrl: rawImg || (enabled ? DEFAULT_HOME_POSTER.imageUrl : ''),
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : page.title || DEFAULT_HOME_POSTER.title,
      targetUrl: typeof parsed.targetUrl === 'string' ? parsed.targetUrl.trim() : '',
      updatedAt: page.updatedAt || new Date().toISOString(),
    };
  } catch {
    return DEFAULT_HOME_POSTER;
  }
}

export async function getPublicHomePoster(_req: Request, res: Response): Promise<void> {
  const page = await getSitePageBySlug('home-poster');
  const poster = parsePosterFromPage(page);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ poster });
}

export async function updateAdminHomePoster(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Partial<HomePosterDoc>;
  const enabled = body.enabled !== false;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const title =
    typeof body.title === 'string' && body.title.trim()
      ? body.title.trim().slice(0, 140)
      : DEFAULT_HOME_POSTER.title;
  const targetUrl = typeof body.targetUrl === 'string' ? body.targetUrl.trim().slice(0, 240) : '';
  if (targetUrl && !targetUrl.startsWith('/') && !/^https?:\/\//i.test(targetUrl)) {
    res.status(400).json({ error: 'Target URL must be a relative path or http(s) URL.' });
    return;
  }

  const MAX_POSTER_DATA_CHARS = 4 * 1024 * 1024;
  if (imageUrl.startsWith('data:') && imageUrl.length > MAX_POSTER_DATA_CHARS) {
    res.status(413).json({ error: 'Uploaded poster image exceeds the 4 MB size limit.' });
    return;
  }

  const validImage =
    imageUrl.startsWith('/') ||
    /^https?:\/\//i.test(imageUrl) ||
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(imageUrl);

  if (!validImage) {
    res.status(400).json({
      error: 'Please provide a valid image path, HTTPS URL, or PNG/JPG/WebP image upload.',
    });
    return;
  }

  const poster: HomePosterDoc = {
    enabled,
    imageUrl,
    title,
    targetUrl,
    updatedAt: new Date().toISOString(),
  };

  await upsertSitePage({
    slug: 'home-poster',
    title,
    subtitle: enabled ? 'Active Homepage Poster' : 'Hidden',
    sections: [{ heading: 'config', body: JSON.stringify(poster) }],
    updatedAt: poster.updatedAt,
  });

  res.json({ ok: true, poster });
}

export async function deleteAdminHomePoster(_req: Request, res: Response): Promise<void> {
  const poster: HomePosterDoc = {
    enabled: false,
    imageUrl: '',
    title: 'No Poster',
    targetUrl: '',
    updatedAt: new Date().toISOString(),
  };

  await upsertSitePage({
    slug: 'home-poster',
    title: 'No Poster',
    subtitle: 'Deleted',
    sections: [{ heading: 'config', body: JSON.stringify(poster) }],
    updatedAt: poster.updatedAt,
  });

  res.json({ ok: true, poster });
}

export type AdsterraPlacement =
  | 'home-banner'
  | 'practice-interstitial'
  | 'footer-native'
  | 'top-banner'
  | 'practice-inline'
  | 'global-head';

export type AdsterraFormat = 'iframe-banner' | 'native-banner' | 'script-tag';

export interface AdsterraAdUnit {
  id: string;
  name: string;
  placement: AdsterraPlacement;
  format: AdsterraFormat;
  scriptSrc: string;
  adKey?: string;
  width?: number;
  height?: number;
  containerId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdsterraConfigDoc {
  adsEnabled: boolean;
  ads: AdsterraAdUnit[];
  updatedAt: string;
}

const VALID_ADSTERRA_PLACEMENTS: AdsterraPlacement[] = [
  'home-banner',
  'practice-interstitial',
  'footer-native',
  'top-banner',
  'practice-inline',
  'global-head',
];

const VALID_ADSTERRA_FORMATS: AdsterraFormat[] = [
  'iframe-banner',
  'native-banner',
  'script-tag',
];

const DEFAULT_ADSTERRA_CONFIG: AdsterraConfigDoc = {
  adsEnabled: true,
  ads: [],
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function parseAdsterraConfigFromPage(
  page: Awaited<ReturnType<typeof getSitePageBySlug>>
): AdsterraConfigDoc {
  if (!page) return DEFAULT_ADSTERRA_CONFIG;
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return DEFAULT_ADSTERRA_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdsterraConfigDoc>;
    return {
      adsEnabled: parsed.adsEnabled !== false,
      ads: Array.isArray(parsed.ads) ? parsed.ads : DEFAULT_ADSTERRA_CONFIG.ads,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : page.updatedAt,
    };
  } catch {
    return DEFAULT_ADSTERRA_CONFIG;
  }
}

async function loadAdsterraConfig(): Promise<AdsterraConfigDoc> {
  const page = await getSitePageBySlug('adsterra-config');
  return parseAdsterraConfigFromPage(page);
}

async function saveAdsterraConfig(config: AdsterraConfigDoc): Promise<void> {
  await upsertSitePage({
    slug: 'adsterra-config',
    title: 'Adsterra & Website Ads Configuration',
    subtitle: config.adsEnabled ? 'Ads Enabled' : 'Ads Paused Globally',
    sections: [{ heading: 'config', body: JSON.stringify(config) }],
    updatedAt: config.updatedAt,
  });
}

function normalizeScriptSrc(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

export async function getPublicAdsterraAds(req: Request, res: Response): Promise<void> {
  const config = await loadAdsterraConfig();
  const placement = typeof req.query.placement === 'string' ? req.query.placement.trim() : undefined;

  res.setHeader('Cache-Control', 'no-store');
  if (!config.adsEnabled) {
    res.json({ adsEnabled: false, ads: [] });
    return;
  }

  const activeAds = config.ads.filter(
    (ad) => ad.isActive && (!placement || ad.placement === placement)
  );
  res.json({ adsEnabled: true, ads: activeAds });
}

export async function getAdminAdsterraConfig(_req: Request, res: Response): Promise<void> {
  const config = await loadAdsterraConfig();
  res.setHeader('Cache-Control', 'no-store');
  res.json(config);
}

export async function updateAdminAdsterraGlobalToggle(req: Request, res: Response): Promise<void> {
  const { adsEnabled } = (req.body ?? {}) as { adsEnabled?: boolean };
  const current = await loadAdsterraConfig();
  const updated: AdsterraConfigDoc = {
    ...current,
    adsEnabled: Boolean(adsEnabled),
    updatedAt: new Date().toISOString(),
  };
  await saveAdsterraConfig(updated);
  res.json({ ok: true, ...updated });
}

export async function createAdminAdsterraAd(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Partial<AdsterraAdUnit>;
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const scriptSrc = normalizeScriptSrc(body.scriptSrc);
  const format: AdsterraFormat = VALID_ADSTERRA_FORMATS.includes(body.format as AdsterraFormat)
    ? (body.format as AdsterraFormat)
    : 'iframe-banner';
  const placement: AdsterraPlacement = VALID_ADSTERRA_PLACEMENTS.includes(
    body.placement as AdsterraPlacement
  )
    ? (body.placement as AdsterraPlacement)
    : 'home-banner';

  if (!name) {
    res.status(400).json({ error: 'Ad name is required.' });
    return;
  }
  if (!scriptSrc) {
    res.status(400).json({ error: 'A valid Adsterra HTTPS script URL is required.' });
    return;
  }

  const adKey =
    typeof body.adKey === 'string' && body.adKey.trim()
      ? body.adKey.trim().slice(0, 80)
      : undefined;
  const containerId =
    typeof body.containerId === 'string' && body.containerId.trim()
      ? body.containerId.trim().slice(0, 120)
      : undefined;

  if (format === 'iframe-banner' && !adKey) {
    res.status(400).json({ error: 'Adsterra Banner Key (atOptions.key) is required for iframe banners.' });
    return;
  }
  if (format === 'native-banner' && !containerId) {
    res.status(400).json({ error: 'Container ID (e.g. container-...) is required for native banners.' });
    return;
  }

  const newUnit: AdsterraAdUnit = {
    id: `adst-${crypto.randomUUID().slice(0, 8)}`,
    name,
    placement,
    format,
    scriptSrc: scriptSrc.slice(0, 500),
    ...(adKey ? { adKey } : {}),
    ...(format === 'iframe-banner'
      ? {
          width: Math.max(120, Math.min(1200, Number(body.width) || 320)),
          height: Math.max(40, Math.min(900, Number(body.height) || 50)),
        }
      : {}),
    ...(containerId ? { containerId } : {}),
    isActive: body.isActive !== false,
    createdAt: new Date().toISOString(),
  };

  const current = await loadAdsterraConfig();
  const updated: AdsterraConfigDoc = {
    ...current,
    ads: [newUnit, ...current.ads],
    updatedAt: new Date().toISOString(),
  };
  await saveAdsterraConfig(updated);
  res.status(201).json({ ok: true, ad: newUnit, config: updated });
}

export async function updateAdminAdsterraAd(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const body = (req.body ?? {}) as Partial<AdsterraAdUnit>;
  const current = await loadAdsterraConfig();
  const idx = current.ads.findIndex((a) => a.id === id);

  if (idx === -1) {
    res.status(404).json({ error: 'Adsterra ad unit not found.' });
    return;
  }

  const existing = current.ads[idx];
  const nextScript = body.scriptSrc !== undefined ? normalizeScriptSrc(body.scriptSrc) : existing.scriptSrc;
  if (body.scriptSrc !== undefined && !nextScript) {
    res.status(400).json({ error: 'A valid HTTPS script URL is required.' });
    return;
  }

  const updatedUnit: AdsterraAdUnit = {
    ...existing,
    ...(typeof body.name === 'string' && body.name.trim()
      ? { name: body.name.trim().slice(0, 120) }
      : {}),
    ...(body.placement && VALID_ADSTERRA_PLACEMENTS.includes(body.placement)
      ? { placement: body.placement }
      : {}),
    ...(body.format && VALID_ADSTERRA_FORMATS.includes(body.format)
      ? { format: body.format }
      : {}),
    scriptSrc: nextScript,
    ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
  };

  const nextAds = [...current.ads];
  nextAds[idx] = updatedUnit;

  const updatedConfig: AdsterraConfigDoc = {
    ...current,
    ads: nextAds,
    updatedAt: new Date().toISOString(),
  };
  await saveAdsterraConfig(updatedConfig);
  res.json({ ok: true, ad: updatedUnit, config: updatedConfig });
}

export async function deleteAdminAdsterraAd(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id);
  const current = await loadAdsterraConfig();
  const nextAds = current.ads.filter((a) => a.id !== id);
  if (nextAds.length === current.ads.length) {
    res.status(404).json({ error: 'Adsterra ad unit not found.' });
    return;
  }

  const updatedConfig: AdsterraConfigDoc = {
    ...current,
    ads: nextAds,
    updatedAt: new Date().toISOString(),
  };
  await saveAdsterraConfig(updatedConfig);
  res.json({ ok: true, id, config: updatedConfig });
}

export async function getAdminEmailLogs(_req: Request, res: Response): Promise<void> {
  const logs = await listEmailLogs();
  const stats = {
    total: logs.length,
    sent: logs.filter((l) => l.status === 'sent').length,
    failed: logs.filter((l) => l.status === 'failed').length,
    promptScenario: logs.filter((l) => l.category === 'prompt-scenario').length,
    studyReminder: logs.filter((l) => l.category === 'study-reminder').length,
    inactivityReminder: logs.filter((l) => l.category === 'inactivity-reminder').length,
    otp: logs.filter((l) => l.category === 'otp').length,
  };
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    smtpConfigured: isSmtpConfigured(),
    stats,
    logs,
  });
}

export async function triggerAdminStudyReminders(_req: Request, res: Response): Promise<void> {
  const result = await runStudyAndInactivityReminders();
  res.json(result);
}
