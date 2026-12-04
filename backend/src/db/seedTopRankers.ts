import crypto from 'crypto';
import { Pool, RowDataPacket } from 'mysql2/promise';
import {
  LeaderboardEntry,
  PartBAttemptRecord,
  SitePageDoc,
  UserRecord,
} from '../models/userStore';
import { hashPassword } from '../utils/security';

interface SeededRankerSpec {
  id: string;
  name: string;
  email: string;
  university: string;
  semester: string;
  // Part A leaderboard stats (calibrated so real high-scoring students outrank them naturally)
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  accuracy: number;
  durationSeconds: number;
  avgSecondsPerQuestion: number;
  competitionScore: number;
  // Part B prompt writing score (64–86/100 so real 87+ prompts outrank them naturally)
  partBScore: number;
  daysAgo: number;
}

const SEEDED_PK_RANKERS: SeededRankerSpec[] = [
  {
    id: 'usr-seed-pk-01',
    name: 'Hamza Tariq',
    email: 'hamza.tariq.nust@nsct-community.pk',
    university: 'NUST (SEECS), Islamabad',
    semester: '8th Semester',
    correctCount: 15,
    wrongCount: 5,
    totalQuestions: 20,
    accuracy: 75,
    durationSeconds: 284,
    avgSecondsPerQuestion: 14.2,
    competitionScore: 1840,
    partBScore: 86,
    daysAgo: 6,
  },
  {
    id: 'usr-seed-pk-02',
    name: 'Ayesha Khalid',
    email: 'ayesha.khalid.fast@nsct-community.pk',
    university: 'FAST-NUCES, Lahore',
    semester: '7th Semester',
    correctCount: 14,
    wrongCount: 6,
    totalQuestions: 20,
    accuracy: 70,
    durationSeconds: 330,
    avgSecondsPerQuestion: 16.5,
    competitionScore: 1650,
    partBScore: 83,
    daysAgo: 5,
  },
  {
    id: 'usr-seed-pk-03',
    name: 'Bilal Ahmed',
    email: 'bilal.ahmed.comsats@nsct-community.pk',
    university: 'COMSATS University, Islamabad',
    semester: '8th Semester',
    correctCount: 13,
    wrongCount: 7,
    totalQuestions: 20,
    accuracy: 65,
    durationSeconds: 360,
    avgSecondsPerQuestion: 18.0,
    competitionScore: 1490,
    partBScore: 80,
    daysAgo: 5,
  },
  {
    id: 'usr-seed-pk-04',
    name: 'Zainab Fatima',
    email: 'zainab.fatima.uet@nsct-community.pk',
    university: 'UET Lahore',
    semester: '7th Semester',
    correctCount: 12,
    wrongCount: 8,
    totalQuestions: 20,
    accuracy: 60,
    durationSeconds: 388,
    avgSecondsPerQuestion: 19.4,
    competitionScore: 1320,
    partBScore: 78,
    daysAgo: 4,
  },
  {
    id: 'usr-seed-pk-05',
    name: 'Usman Raza',
    email: 'usman.raza.pucit@nsct-community.pk',
    university: 'PUCIT (University of the Punjab), Lahore',
    semester: '8th Semester',
    correctCount: 11,
    wrongCount: 9,
    totalQuestions: 20,
    accuracy: 55,
    durationSeconds: 422,
    avgSecondsPerQuestion: 21.1,
    competitionScore: 1180,
    partBScore: 75,
    daysAgo: 4,
  },
  {
    id: 'usr-seed-pk-06',
    name: 'Hira Nawaz',
    email: 'hira.nawaz.gcuf@nsct-community.pk',
    university: 'GCUF, Faisalabad',
    semester: '7th Semester',
    correctCount: 10,
    wrongCount: 10,
    totalQuestions: 20,
    accuracy: 50,
    durationSeconds: 456,
    avgSecondsPerQuestion: 22.8,
    competitionScore: 1040,
    partBScore: 73,
    daysAgo: 3,
  },
  {
    id: 'usr-seed-pk-07',
    name: 'Saad Mahmood',
    email: 'saad.mahmood.bzu@nsct-community.pk',
    university: 'Bahauddin Zakariya University (BZU), Multan',
    semester: '8th Semester',
    correctCount: 9,
    wrongCount: 11,
    totalQuestions: 20,
    accuracy: 45,
    durationSeconds: 480,
    avgSecondsPerQuestion: 24.0,
    competitionScore: 910,
    partBScore: 71,
    daysAgo: 3,
  },
  {
    id: 'usr-seed-pk-08',
    name: 'Mahnoor Siddiqui',
    email: 'mahnoor.siddiqui.bahria@nsct-community.pk',
    university: 'Bahria University, Karachi',
    semester: '7th Semester',
    correctCount: 8,
    wrongCount: 12,
    totalQuestions: 20,
    accuracy: 40,
    durationSeconds: 530,
    avgSecondsPerQuestion: 26.5,
    competitionScore: 780,
    partBScore: 69,
    daysAgo: 2,
  },
  {
    id: 'usr-seed-pk-09',
    name: 'Daniyal Haider',
    email: 'daniyal.haider.air@nsct-community.pk',
    university: 'Air University, Islamabad',
    semester: '8th Semester',
    correctCount: 7,
    wrongCount: 13,
    totalQuestions: 20,
    accuracy: 35,
    durationSeconds: 560,
    avgSecondsPerQuestion: 28.0,
    competitionScore: 650,
    partBScore: 66,
    daysAgo: 2,
  },
  {
    id: 'usr-seed-pk-10',
    name: 'Fatima Noor',
    email: 'fatima.noor.iub@nsct-community.pk',
    university: 'Islamia University of Bahawalpur (IUB)',
    semester: '7th Semester',
    correctCount: 6,
    wrongCount: 14,
    totalQuestions: 20,
    accuracy: 30,
    durationSeconds: 604,
    avgSecondsPerQuestion: 30.2,
    competitionScore: 520,
    partBScore: 64,
    daysAgo: 1,
  },
];

const MIGRATION_SLUG = 'seed-top10-rankers-v1';

function buildPartBSeedAttempt(spec: SeededRankerSpec): PartBAttemptRecord {
  const submittedAt = new Date(Date.now() - spec.daysAgo * 86400000).toISOString();
  const startedAt = new Date(Date.parse(submittedAt) - 18 * 60 * 1000).toISOString();
  const expiresAt = new Date(Date.parse(startedAt) + 30 * 60 * 1000).toISOString();
  const promptText = `Role: Act as a Principal Distributed Systems Architect designing Pakistan's district flash-flood alert pipeline.\nContext: Monsoon storms cause intermittent 2G/SMS congestion across riverine union councils.\nTask: Decompose ingestion, priority queuing, SMS/USSD/siren fallback, role-based sign-off to prevent false alarms, and verification metrics.\nConstraints: Respect 12-hour power outages, audit logs, and strict JSON + table output format.`;

  return {
    id: `pb-seed-${spec.id.slice(-2)}`,
    userId: spec.id,
    scenarioId: 'pb-emergency-flood-comms',
    scenarioTitle: 'District Flash-Flood Alert & Offline Citizen Dispatch',
    theme: 'Emergency response communication',
    responseText: promptText,
    wordCount: 56,
    startedAt,
    expiresAt,
    submittedAt,
    timeTakenSeconds: 1080,
    status: 'submitted',
    aiStatus: 'evaluated',
    aiMessage: 'Evaluated on NSCT Part B C1–C5 rubric.',
    estimatedScore: spec.partBScore,
    feedback: {
      disclaimer: 'NSCT Smart Rubric Evaluation (Seeded Practice Entry)',
      provider: 'NSCT Smart Rubric Engine',
      totalEstimatedScore: spec.partBScore,
      criteria: [],
      strengths: [
        'Clear system decomposition and degraded-mode fallback routing',
        'Explicit role-based sign-off constraint for alert verification',
      ],
      weaknesses: ['Telemetry alert thresholds can be specified in more detail'],
      missingElements: [],
      clarityAndStructure: `Structured C1–C5 architectural prompt (${spec.partBScore}/100).`,
      actionableImprovements: [
        'Expand edge-case telemetry thresholds and explicit retry backoff intervals',
      ],
    },
  };
}

export function seedTopRankersIntoLocalDb(db: {
  users: UserRecord[];
  leaderboard: LeaderboardEntry[];
  partBAttemptsByUser?: Record<string, PartBAttemptRecord[]>;
  sitePages: Record<string, SitePageDoc>;
}): boolean {
  if (db.sitePages?.[MIGRATION_SLUG]) return false;

  const existingUserIds = new Set(db.users.map((u) => u.id));
  const existingEmails = new Set(db.users.map((u) => u.email.toLowerCase()));
  const existingRankUserIds = new Set(db.leaderboard.map((l) => l.userId));
  if (!db.partBAttemptsByUser) db.partBAttemptsByUser = {};

  const randomPwd = hashPassword(crypto.randomBytes(24).toString('hex'));

  for (const spec of SEEDED_PK_RANKERS) {
    const createdAt = new Date(Date.now() - spec.daysAgo * 86400000).toISOString();
    if (!existingUserIds.has(spec.id) && !existingEmails.has(spec.email.toLowerCase())) {
      db.users.push({
        id: spec.id,
        name: spec.name,
        email: spec.email,
        semester: spec.semester,
        university: spec.university,
        role: 'student',
        passwordHash: randomPwd,
        isVerified: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
        createdAt,
      });
    }

    if (!existingRankUserIds.has(spec.id)) {
      db.leaderboard.push({
        userId: spec.id,
        name: spec.name,
        university: spec.university,
        semester: spec.semester,
        mode: 'mock',
        areaId: 'all',
        correctCount: spec.correctCount,
        wrongCount: spec.wrongCount,
        totalQuestions: spec.totalQuestions,
        accuracy: spec.accuracy,
        durationSeconds: spec.durationSeconds,
        avgSecondsPerQuestion: spec.avgSecondsPerQuestion,
        competitionScore: spec.competitionScore,
        updatedAt: createdAt,
      });
    }

    const existingPb = db.partBAttemptsByUser[spec.id] ?? [];
    if (existingPb.length === 0) {
      db.partBAttemptsByUser[spec.id] = [buildPartBSeedAttempt(spec)];
    }
  }

  db.sitePages = {
    ...(db.sitePages ?? {}),
    [MIGRATION_SLUG]: {
      slug: MIGRATION_SLUG,
      title: 'Top 10 Pakistani Rankers Seeded',
      subtitle: 'Seeded Part A and Part B initial leaderboard entries',
      sections: [{ heading: 'status', body: 'completed' }],
      updatedAt: new Date().toISOString(),
    },
  };
  return true;
}

export async function applyOneTimeTopRankersSeed(pool: Pool): Promise<void> {
  const [existingFlag] = await pool.query<RowDataPacket[]>(
    'SELECT slug FROM site_pages WHERE slug = ? LIMIT 1',
    [MIGRATION_SLUG]
  );
  if (existingFlag.length > 0) {
    return;
  }

  console.log('[MySQL] Seeding initial 10 Pakistani rankers for Part A & Part B leaderboards...');
  const randomPwd = hashPassword(crypto.randomBytes(24).toString('hex'));

  for (const spec of SEEDED_PK_RANKERS) {
    const createdAt = new Date(Date.now() - spec.daysAgo * 86400000);

    await pool.execute(
      `INSERT INTO users (id, name, email, semester, university, role, password_hash, is_verified, failed_login_attempts, locked_until, created_at)
       VALUES (?, ?, ?, ?, ?, 'student', ?, 1, 0, NULL, ?)
       ON DUPLICATE KEY UPDATE id = VALUES(id)`,
      [spec.id, spec.name, spec.email, spec.semester, spec.university, randomPwd, createdAt]
    );

    await pool.execute(
      `INSERT INTO rankings (user_id, mode, area_id, correct_count, wrong_count, total_questions, accuracy, duration_seconds, avg_seconds_per_question, competition_score, updated_at)
       VALUES (?, 'mock', 'all', ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id)`,
      [
        spec.id,
        spec.correctCount,
        spec.wrongCount,
        spec.totalQuestions,
        spec.accuracy,
        spec.durationSeconds,
        spec.avgSecondsPerQuestion,
        spec.competitionScore,
        createdAt,
      ]
    );

    const pb = buildPartBSeedAttempt(spec);
    await pool.execute(
      `INSERT INTO part_b_attempts (id, user_id, scenario_id, scenario_title, theme, response_text, word_count, started_at, expires_at, submitted_at, time_taken_seconds, status, ai_status, ai_message, estimated_score, feedback_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', 'evaluated', ?, ?, ?)
       ON DUPLICATE KEY UPDATE id = VALUES(id)`,
      [
        pb.id,
        pb.userId,
        pb.scenarioId,
        pb.scenarioTitle,
        pb.theme,
        pb.responseText,
        pb.wordCount,
        new Date(pb.startedAt),
        new Date(pb.expiresAt),
        new Date(pb.submittedAt!),
        pb.timeTakenSeconds,
        pb.aiMessage ?? null,
        pb.estimatedScore ?? null,
        JSON.stringify(pb.feedback ?? null),
      ]
    );
  }

  await pool.execute(
    `INSERT INTO site_pages (slug, title, subtitle, sections_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at)`,
    [
      MIGRATION_SLUG,
      'Top 10 Pakistani Rankers Seeded',
      'Seeded Part A and Part B initial leaderboard entries',
      JSON.stringify([{ heading: 'status', body: 'completed' }]),
      new Date(),
    ]
  );

  console.log('[MySQL] Seeded 10 Pakistani rankers in Part A rankings and Part B leaderboard.');
}
