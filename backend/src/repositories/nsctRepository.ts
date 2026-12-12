import { RowDataPacket } from 'mysql2/promise';
import { getDbStatus, getPool } from '../db/mysql';
import { localStore } from './localStore';
import { PartBAIFeedback } from '../services/promptAssessmentService';
import { SnapshotQuestion } from '../models/nsct2027';
import { enrichMcqWithMapping } from '../models/mcqMapping';
import {
  AdItem,
  AdPlacement,
  AdTheme,
  Difficulty,
  MCQItem,
  SubjectArea,
} from '../models/nsctData';
import {
  AreaStats,
  AttemptRecord,
  BlogPost,
  ContactSubmission,
  LeaderboardEntry,
  LearningLastVisited,
  LearningProgressRecord,
  MockAttemptStatus,
  MockExamAttemptRecord,
  MockResultAnalysis,
  PartBAttemptRecord,
  PartBAttemptStatus,
  PaymentMethod,
  PaymentRequestRecord,
  PaymentStatus,
  PolicySection,
  PublicUser,
  SitePageDoc,
  StudyPlannerRecord,
  StudyPlannerTask,
  UserRecord,
  toPublicUser,
} from '../models/userStore';
import { UserRole } from '../utils/security';

function useMysql(): boolean {
  return getDbStatus().connected;
}

function parseTopicsJson(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapUserRow(row: RowDataPacket): UserRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    semester: String(row.semester),
    university: String(row.university),
    role: row.role === 'admin' ? 'admin' : 'student',
    passwordHash: String(row.password_hash),
    isVerified: row.is_verified === undefined ? true : Boolean(Number(row.is_verified)),
    paymentStatus: (row.payment_status as PaymentStatus) || 'approved',
    otpCode: row.otp_code ? String(row.otp_code) : null,
    otpExpiresAt: row.otp_expires_at !== null && row.otp_expires_at !== undefined ? Number(row.otp_expires_at) : null,
    otpSendCount: Number(row.otp_send_count) || 0,
    failedLoginAttempts: Number(row.failed_login_attempts) || 0,
    lockedUntil: row.locked_until !== null ? Number(row.locked_until) : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function mapCategoryRow(row: RowDataPacket): SubjectArea & { liveMcqCount?: number } {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    shortName: String(row.short_name),
    weight: Number(row.weight),
    topicCount: Number(row.topic_count),
    mcqCount: Number(row.mcq_count),
    description: String(row.description),
    topics: parseTopicsJson(row.topics_json),
    ...(row.live_mcq_count !== undefined
      ? { liveMcqCount: Number(row.live_mcq_count) }
      : {}),
  };
}

function mapMcqRow(row: RowDataPacket): MCQItem {
  return enrichMcqWithMapping({
    id: String(row.id),
    areaId: String(row.area_id),
    areaName: String(row.area_name),
    topic: String(row.topic),
    difficulty: row.difficulty as Difficulty,
    question: String(row.question),
    options: [
      { label: 'A', text: String(row.option_a) },
      { label: 'B', text: String(row.option_b) },
      { label: 'C', text: String(row.option_c) },
      { label: 'D', text: String(row.option_d) },
    ],
    correctLabel: row.correct_label as 'A' | 'B' | 'C' | 'D',
    explanation: String(row.explanation),
    ...(row.course_id ? { courseId: String(row.course_id) } : {}),
    ...(row.topic_id ? { topicId: String(row.topic_id) } : {}),
    ...(row.cognitive_level
      ? { cognitiveLevel: String(row.cognitive_level) as MCQItem['cognitiveLevel'] }
      : {}),
    ...(row.graduate_attribute
      ? { graduateAttribute: String(row.graduate_attribute) as MCQItem['graduateAttribute'] }
      : {}),
  });
}

function mapAdRow(row: RowDataPacket): AdItem {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    ctaText: String(row.cta_text),
    targetUrl: String(row.target_url),
    badge: String(row.badge),
    placement: row.placement as AdPlacement,
    theme: row.theme as AdTheme,
    isActive: Boolean(row.is_active),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function mapAttemptRow(row: RowDataPacket): AttemptRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    mode: row.mode === 'mock' ? 'mock' : 'practice',
    areaId: String(row.area_id),
    score: Number(row.score),
    wrongCount: Number(row.wrong_count),
    total: Number(row.total),
    accuracy: Number(row.accuracy),
    durationSeconds: Number(row.duration_seconds),
    avgSecondsPerQuestion: Number(row.avg_seconds_per_question),
    competitionScore: Number(row.competition_score),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function mapRankingRow(row: RowDataPacket): LeaderboardEntry & { rank: number } {
  return {
    rank: Number(row.rank_pos),
    userId: String(row.user_id),
    name: String(row.name),
    university: String(row.university),
    semester: String(row.semester),
    mode: row.mode === 'mock' ? 'mock' : 'practice',
    areaId: String(row.area_id),
    correctCount: Number(row.correct_count),
    wrongCount: Number(row.wrong_count),
    totalQuestions: Number(row.total_questions),
    accuracy: Number(row.accuracy),
    durationSeconds: Number(row.duration_seconds),
    avgSecondsPerQuestion: Number(row.avg_seconds_per_question),
    competitionScore: Number(row.competition_score),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

// ==========================================
// USERS
// ==========================================

export async function findUserById(id: string): Promise<UserRecord | null> {
  if (!useMysql()) return localStore.findUserById(id);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  if (!useMysql()) return localStore.findUserByEmail(email);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [email.toLowerCase()]
  );
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function createUser(user: UserRecord): Promise<PublicUser> {
  if (!useMysql()) return localStore.createUser(user);
  await getPool().execute(
    `INSERT INTO users (id, name, email, semester, university, role, password_hash, is_verified, payment_status, otp_code, otp_expires_at, otp_send_count, failed_login_attempts, locked_until, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.name,
      user.email,
      user.semester,
      user.university,
      user.role,
      user.passwordHash,
      user.isVerified === false ? 0 : 1,
      user.paymentStatus ?? 'approved',
      user.otpCode ?? null,
      user.otpExpiresAt ?? null,
      user.otpSendCount ?? 0,
      user.failedLoginAttempts,
      user.lockedUntil,
      new Date(user.createdAt),
    ]
  );
  return toPublicUser(user);
}

export async function updateUserLoginFailure(
  userId: string,
  failedAttempts: number,
  lockedUntil: number | null
): Promise<void> {
  if (!useMysql()) {
    localStore.updateUserLoginFailure(userId, failedAttempts, lockedUntil);
    return;
  }
  await getPool().execute(
    'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
    [failedAttempts, lockedUntil, userId]
  );
}

export async function updateUserOtpById(
  userId: string,
  otpCode: string | null,
  otpExpiresAt: number | null,
  otpSendCount?: number
): Promise<void> {
  if (!useMysql()) {
    localStore.updateUserOtp(userId, otpCode, otpExpiresAt, otpSendCount);
    return;
  }
  if (typeof otpSendCount === 'number') {
    await getPool().execute(
      'UPDATE users SET otp_code = ?, otp_expires_at = ?, otp_send_count = ? WHERE id = ?',
      [otpCode, otpExpiresAt, otpSendCount, userId]
    );
    return;
  }
  await getPool().execute(
    'UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?',
    [otpCode, otpExpiresAt, userId]
  );
}

export async function markUserVerifiedById(userId: string): Promise<UserRecord | null> {
  if (!useMysql()) return localStore.markUserVerified(userId);
  await getPool().execute(
    'UPDATE users SET is_verified = 1, otp_code = NULL, otp_expires_at = NULL WHERE id = ?',
    [userId]
  );
  return findUserById(userId);
}

export async function updateUserRoleById(
  userId: string,
  role: UserRole
): Promise<PublicUser | null> {
  if (!useMysql()) return localStore.updateUserRole(userId, role);
  const [result] = await getPool().execute('UPDATE users SET role = ? WHERE id = ?', [
    role,
    userId,
  ]);
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  const user = await findUserById(userId);
  return user ? toPublicUser(user) : null;
}

export async function updateUserPasswordById(
  userId: string,
  passwordHash: string
): Promise<PublicUser | null> {
  if (!useMysql()) return localStore.updateUserPassword(userId, passwordHash);
  const [result] = await getPool().execute(
    'UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?',
    [passwordHash, userId]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  const user = await findUserById(userId);
  return user ? toPublicUser(user) : null;
}

export async function updateUserProfileById(
  userId: string,
  patch: { name: string; email: string; university: string; semester: string }
): Promise<PublicUser | null> {
  if (!useMysql()) return localStore.updateUserProfile(userId, patch);
  const [result] = await getPool().execute(
    'UPDATE users SET name = ?, email = ?, university = ?, semester = ? WHERE id = ?',
    [patch.name, patch.email, patch.university, patch.semester, userId]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  const user = await findUserById(userId);
  return user ? toPublicUser(user) : null;
}

export async function listAllUsers(): Promise<PublicUser[]> {
  if (!useMysql()) return localStore.listAllUsers();
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM users ORDER BY created_at DESC'
  );
  return rows.map((r) => toPublicUser(mapUserRow(r)));
}

export async function deleteUserById(userId: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteUser(userId);
  const pool = getPool();
  const cleanupTables = [
    'part_b_attempts',
    'mock_attempts',
    'user_study_planner',
    'user_achievements',
    'user_learn_progress',
    'rankings',
    'user_area_progress',
    'attempts',
  ];
  for (const tbl of cleanupTables) {
    try {
      await pool.execute(`DELETE FROM ${tbl} WHERE user_id = ?`, [userId]);
    } catch {
      // Ignore if table doesn't exist or already cascaded
    }
  }
  const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [userId]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

// ==========================================
// CATEGORIES & MCQS
// ==========================================

export async function listCategories(withCounts = false): Promise<SubjectArea[]> {
  if (!useMysql()) return localStore.listCategories(withCounts);
  if (withCounts) {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT c.*, COUNT(m.id) AS live_mcq_count
       FROM categories c
       LEFT JOIN mcqs m ON m.area_id = c.id
       GROUP BY c.id
       ORDER BY c.weight DESC, c.name ASC`
    );
    return rows.map(mapCategoryRow);
  }
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM categories ORDER BY weight DESC, name ASC'
  );
  return rows.map(mapCategoryRow);
}

export async function findCategoryByIdOrSlug(idOrSlug: string): Promise<SubjectArea | null> {
  if (!useMysql()) return localStore.findCategoryByIdOrSlug(idOrSlug);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM categories WHERE id = ? OR slug = ? LIMIT 1',
    [idOrSlug, idOrSlug]
  );
  return rows[0] ? mapCategoryRow(rows[0]) : null;
}

export async function insertCategory(area: SubjectArea): Promise<SubjectArea> {
  if (!useMysql()) return localStore.insertCategory(area);
  await getPool().execute(
    `INSERT INTO categories (id, slug, name, short_name, weight, topic_count, mcq_count, description, topics_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      area.id,
      area.slug,
      area.name,
      area.shortName,
      area.weight,
      area.topicCount,
      area.mcqCount,
      area.description,
      JSON.stringify(area.topics),
    ]
  );
  return area;
}

export async function updateCategoryRecord(
  id: string,
  patch: Partial<Pick<SubjectArea, 'name' | 'shortName' | 'weight' | 'description'>>
): Promise<SubjectArea | null> {
  if (!useMysql()) return localStore.updateCategory(id, patch);
  const existing = await findCategoryByIdOrSlug(id);
  if (!existing) return null;

  const nextName = patch.name ?? existing.name;
  const nextShort = patch.shortName ?? existing.shortName;
  const nextWeight = patch.weight ?? existing.weight;
  const nextDesc = patch.description ?? existing.description;

  await getPool().execute(
    `UPDATE categories SET name = ?, short_name = ?, weight = ?, description = ? WHERE id = ?`,
    [nextName, nextShort, nextWeight, nextDesc, id]
  );

  return {
    ...existing,
    name: nextName,
    shortName: nextShort,
    weight: nextWeight,
    description: nextDesc,
  };
}

export async function deleteCategoryById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteCategory(id);
  const [result] = await getPool().execute('DELETE FROM categories WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function listMcqs(filters?: {
  area?: string;
  difficulty?: string;
  courseId?: string;
  topicId?: string;
}): Promise<MCQItem[]> {
  if (!useMysql()) return localStore.listMcqs(filters);
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters?.area && filters.area !== 'all') {
    clauses.push('area_id = ?');
    params.push(filters.area);
  }
  if (filters?.difficulty && filters.difficulty !== 'All') {
    clauses.push('LOWER(difficulty) = LOWER(?)');
    params.push(filters.difficulty);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT * FROM mcqs ${whereSql} ORDER BY created_at DESC`,
    params
  );
  let items = rows.map(mapMcqRow);
  if (filters?.courseId && filters.courseId !== 'all') {
    items = items.filter((q) => q.courseId === filters.courseId);
  }
  if (filters?.topicId) {
    items = items.filter((q) => q.topicId === filters.topicId);
  }
  return items;
}

export async function findMcqsByIds(ids: string[]): Promise<MCQItem[]> {
  if (!useMysql()) return localStore.findMcqsByIds(ids);
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(', ');
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT * FROM mcqs WHERE id IN (${placeholders})`,
    ids
  );
  return rows.map(mapMcqRow);
}

export async function insertMcqsBulk(items: MCQItem[]): Promise<void> {
  if (!useMysql()) {
    localStore.insertMcqsBulk(items);
    return;
  }
  const now = new Date();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    for (const rawQ of items) {
      const q = enrichMcqWithMapping(rawQ);
      await conn.execute(
        `INSERT INTO mcqs (id, area_id, area_name, topic, difficulty, question, option_a, option_b, option_c, option_d, correct_label, explanation, course_id, topic_id, cognitive_level, graduate_attribute, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          q.id,
          q.areaId,
          q.areaName,
          q.topic,
          q.difficulty,
          q.question,
          q.options[0].text,
          q.options[1].text,
          q.options[2].text,
          q.options[3].text,
          q.correctLabel,
          q.explanation,
          q.courseId ?? null,
          q.topicId ?? null,
          q.cognitiveLevel ?? null,
          q.graduateAttribute ?? null,
          now,
        ]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteMcqById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteMcqById(id);
  const [result] = await getPool().execute('DELETE FROM mcqs WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function countMcqs(): Promise<number> {
  if (!useMysql()) return localStore.countMcqs();
  const [[row]] = await getPool().query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM mcqs'
  );
  return Number(row.cnt);
}

// ==========================================
// ATTEMPTS, PROGRESS & REAL RANKINGS
// ==========================================

export async function getUserSeenMcqIds(userId: string): Promise<Set<string>> {
  if (!useMysql()) return localStore.getUserSeenMcqIds(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT mcq_id FROM user_seen_mcqs WHERE user_id = ?',
    [userId]
  );
  return new Set(rows.map((r) => String(r.mcq_id)));
}

export async function recordAttemptAndProgress(
  record: AttemptRecord,
  areaDeltas: Record<string, { answered: number; correct: number }>,
  mcqIds: string[] = []
): Promise<void> {
  if (!useMysql()) {
    localStore.recordAttemptAndProgress(record, areaDeltas, mcqIds);
    return;
  }
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO attempts (id, user_id, mode, area_id, score, wrong_count, total, accuracy, duration_seconds, avg_seconds_per_question, competition_score, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.userId,
        record.mode,
        record.areaId,
        record.score,
        record.wrongCount,
        record.total,
        record.accuracy,
        record.durationSeconds,
        record.avgSecondsPerQuestion,
        record.competitionScore,
        new Date(record.createdAt),
      ]
    );

    for (const [areaId, delta] of Object.entries(areaDeltas)) {
      await conn.execute(
        `INSERT INTO user_area_progress (user_id, area_id, answered, correct, topics_mastered)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           answered = answered + VALUES(answered),
           correct = correct + VALUES(correct),
           topics_mastered = topics_mastered + VALUES(topics_mastered)`,
        [record.userId, areaId, delta.answered, delta.correct, delta.correct]
      );
    }

    if (mcqIds.length > 0) {
      const seenAt = new Date(record.createdAt);
      for (const mcqId of mcqIds) {
        await conn.execute(
          `INSERT IGNORE INTO user_seen_mcqs (user_id, mcq_id, seen_at)
           VALUES (?, ?, ?)`,
          [record.userId, mcqId, seenAt]
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function upsertRankingRecord(entry: LeaderboardEntry): Promise<{
  rank: number;
  totalCompetitors: number;
}> {
  if (!useMysql()) return localStore.upsertRanking(entry);

  const pool = getPool();
  const [existingRows] = await pool.query<RowDataPacket[]>(
    `SELECT competition_score, wrong_count, avg_seconds_per_question
     FROM rankings WHERE user_id = ? LIMIT 1`,
    [entry.userId]
  );

  if (existingRows.length === 0) {
    await pool.execute(
      `INSERT INTO rankings (
         user_id, mode, area_id, correct_count, wrong_count, total_questions,
         accuracy, duration_seconds, avg_seconds_per_question, competition_score, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.userId,
        entry.mode,
        entry.areaId,
        entry.correctCount,
        entry.wrongCount,
        entry.totalQuestions,
        entry.accuracy,
        entry.durationSeconds,
        entry.avgSecondsPerQuestion,
        entry.competitionScore,
        new Date(entry.updatedAt),
      ]
    );
  } else {
    const prev = existingRows[0];
    const prevScore = Number(prev.competition_score);
    const prevWrong = Number(prev.wrong_count);
    const prevSpeed = Number(prev.avg_seconds_per_question);

    const isBetter =
      entry.competitionScore > prevScore ||
      (entry.competitionScore === prevScore &&
        (entry.wrongCount < prevWrong ||
          (entry.wrongCount === prevWrong && entry.avgSecondsPerQuestion < prevSpeed)));

    if (isBetter) {
      await pool.execute(
        `UPDATE rankings
         SET mode = ?, area_id = ?, correct_count = ?, wrong_count = ?, total_questions = ?,
             accuracy = ?, duration_seconds = ?, avg_seconds_per_question = ?,
             competition_score = ?, updated_at = ?
         WHERE user_id = ?`,
        [
          entry.mode,
          entry.areaId,
          entry.correctCount,
          entry.wrongCount,
          entry.totalQuestions,
          entry.accuracy,
          entry.durationSeconds,
          entry.avgSecondsPerQuestion,
          entry.competitionScore,
          new Date(entry.updatedAt),
          entry.userId,
        ]
      );
    }
  }

  const all = await listRankings({});
  const rank = all.findIndex((e) => e.userId === entry.userId) + 1;
  return { rank, totalCompetitors: all.length };
}

export async function listRankings(filters?: {
  mode?: string;
  area?: string;
}): Promise<(LeaderboardEntry & { rank: number })[]> {
  if (!useMysql()) return localStore.listRankings(filters);
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters?.mode === 'practice' || filters?.mode === 'mock') {
    clauses.push('r.mode = ?');
    params.push(filters.mode);
  }
  if (filters?.area && filters.area !== 'all') {
    clauses.push('r.area_id = ?');
    params.push(filters.area);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT
       ROW_NUMBER() OVER (
         ORDER BY r.competition_score DESC, r.correct_count DESC, r.wrong_count ASC, r.avg_seconds_per_question ASC
       ) AS rank_pos,
       r.*,
       u.name,
       u.university,
       u.semester
     FROM rankings r
     INNER JOIN users u ON u.id = r.user_id
     ${whereSql}
     ORDER BY r.competition_score DESC, r.correct_count DESC, r.wrong_count ASC, r.avg_seconds_per_question ASC`,
    params
  );

  return rows.map(mapRankingRow);
}

export async function deleteRankingByUserId(userId: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteRanking(userId);
  const [result] = await getPool().execute('DELETE FROM rankings WHERE user_id = ?', [
    userId,
  ]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function listUserAttempts(userId: string): Promise<AttemptRecord[]> {
  if (!useMysql()) return localStore.listUserAttempts(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    [userId]
  );
  return rows.map(mapAttemptRow);
}

export async function getUserAreaProgressMap(
  userId: string
): Promise<Record<string, AreaStats>> {
  if (!useMysql()) return localStore.getUserAreaProgressMap(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM user_area_progress WHERE user_id = ?',
    [userId]
  );
  const map: Record<string, AreaStats> = {};
  for (const r of rows) {
    map[String(r.area_id)] = {
      answered: Number(r.answered),
      correct: Number(r.correct),
      topicsMastered: Number(r.topics_mastered),
    };
  }
  return map;
}

// ==========================================
// ADS & CONTACTS
// ==========================================

export async function listAds(onlyActive = false, placement?: string): Promise<AdItem[]> {
  if (!useMysql()) return localStore.listAds(onlyActive, placement);
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (onlyActive) {
    clauses.push('is_active = TRUE');
  }
  if (placement) {
    clauses.push('placement = ?');
    params.push(placement);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT * FROM ads ${whereSql} ORDER BY created_at DESC`,
    params
  );
  return rows.map(mapAdRow);
}

export async function insertAd(ad: AdItem): Promise<AdItem> {
  if (!useMysql()) return localStore.insertAd(ad);
  await getPool().execute(
    `INSERT INTO ads (id, title, description, cta_text, target_url, badge, placement, theme, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ad.id,
      ad.title,
      ad.description,
      ad.ctaText,
      ad.targetUrl,
      ad.badge,
      ad.placement,
      ad.theme,
      ad.isActive,
      new Date(ad.createdAt),
    ]
  );
  return ad;
}

export async function updateAdById(
  id: string,
  patch: Partial<AdItem>
): Promise<AdItem | null> {
  if (!useMysql()) return localStore.updateAd(id, patch);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM ads WHERE id = ? LIMIT 1',
    [id]
  );
  if (!rows[0]) return null;
  const current = mapAdRow(rows[0]);
  const updated: AdItem = {
    ...current,
    ...patch,
  };

  await getPool().execute(
    `UPDATE ads SET title = ?, description = ?, cta_text = ?, target_url = ?, badge = ?, placement = ?, theme = ?, is_active = ? WHERE id = ?`,
    [
      updated.title,
      updated.description,
      updated.ctaText,
      updated.targetUrl,
      updated.badge,
      updated.placement,
      updated.theme,
      updated.isActive,
      id,
    ]
  );
  return updated;
}

export async function deleteAdById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteAd(id);
  const [result] = await getPool().execute('DELETE FROM ads WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function insertContact(entry: ContactSubmission): Promise<void> {
  if (!useMysql()) {
    localStore.insertContact(entry);
    return;
  }
  await getPool().execute(
    `INSERT INTO contacts (id, name, email, subject, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.name,
      entry.email,
      entry.subject,
      entry.message,
      new Date(entry.createdAt),
    ]
  );
}

export async function listContacts(): Promise<ContactSubmission[]> {
  if (!useMysql()) return localStore.listContacts();
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM contacts ORDER BY created_at DESC'
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    subject: String(r.subject),
    message: String(r.message),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function deleteContactById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteContact(id);
  const [result] = await getPool().execute('DELETE FROM contacts WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

function mapBlogRow(r: RowDataPacket): BlogPost {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    excerpt: String(r.excerpt),
    category: String(r.category),
    readTime: String(r.read_time),
    content: String(r.content),
    author: String(r.author),
    isPublished: Boolean(r.is_published),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function parsePolicySections(val: unknown): PolicySection[] {
  let raw: unknown = val;
  if (typeof val === 'string') {
    try {
      raw = JSON.parse(val);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      heading: String(item.heading ?? ''),
      body: String(item.body ?? ''),
    }));
}

export async function listBlogs(onlyPublished: boolean): Promise<BlogPost[]> {
  if (!useMysql()) return localStore.listBlogs(onlyPublished);
  const sql = onlyPublished
    ? 'SELECT * FROM blogs WHERE is_published = TRUE ORDER BY created_at DESC'
    : 'SELECT * FROM blogs ORDER BY created_at DESC';
  const [rows] = await getPool().query<RowDataPacket[]>(sql);
  return rows.map(mapBlogRow);
}

export async function findBlogBySlug(
  slug: string,
  onlyPublished: boolean
): Promise<BlogPost | null> {
  if (!useMysql()) return localStore.findBlogBySlug(slug, onlyPublished);
  const sql = onlyPublished
    ? 'SELECT * FROM blogs WHERE slug = ? AND is_published = TRUE LIMIT 1'
    : 'SELECT * FROM blogs WHERE slug = ? LIMIT 1';
  const [rows] = await getPool().query<RowDataPacket[]>(sql, [slug]);
  return rows[0] ? mapBlogRow(rows[0]) : null;
}

export async function insertBlog(blog: BlogPost): Promise<BlogPost> {
  if (!useMysql()) return localStore.insertBlog(blog);
  await getPool().execute(
    `INSERT INTO blogs (id, slug, title, excerpt, category, read_time, content, author, is_published, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      blog.id,
      blog.slug,
      blog.title,
      blog.excerpt,
      blog.category,
      blog.readTime,
      blog.content,
      blog.author,
      blog.isPublished,
      new Date(blog.createdAt),
    ]
  );
  return blog;
}

export async function updateBlogById(
  id: string,
  patch: Partial<BlogPost>
): Promise<BlogPost | null> {
  if (!useMysql()) return localStore.updateBlog(id, patch);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM blogs WHERE id = ? LIMIT 1',
    [id]
  );
  if (!rows[0]) return null;
  const existing = mapBlogRow(rows[0]);
  const updated: BlogPost = { ...existing, ...patch };
  await getPool().execute(
    `UPDATE blogs
     SET slug = ?, title = ?, excerpt = ?, category = ?, read_time = ?, content = ?, author = ?, is_published = ?
     WHERE id = ?`,
    [
      updated.slug,
      updated.title,
      updated.excerpt,
      updated.category,
      updated.readTime,
      updated.content,
      updated.author,
      updated.isPublished,
      id,
    ]
  );
  return updated;
}

export async function deleteBlogById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deleteBlog(id);
  const [result] = await getPool().execute('DELETE FROM blogs WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function getSitePageBySlug(slug: string): Promise<SitePageDoc | null> {
  if (!useMysql()) return localStore.getSitePage(slug);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM site_pages WHERE slug = ? LIMIT 1',
    [slug]
  );
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    slug: String(r.slug),
    title: String(r.title),
    subtitle: String(r.subtitle),
    sections: parsePolicySections(r.sections_json),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function upsertSitePage(doc: SitePageDoc): Promise<SitePageDoc> {
  if (!useMysql()) return localStore.upsertSitePage(doc);
  await getPool().execute(
    `INSERT INTO site_pages (slug, title, subtitle, sections_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       subtitle = VALUES(subtitle),
       sections_json = VALUES(sections_json),
       updated_at = VALUES(updated_at)`,
    [doc.slug, doc.title, doc.subtitle, JSON.stringify(doc.sections), new Date(doc.updatedAt)]
  );
  return doc;
}

function parseStringArrayJson(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseLastVisitedJson(val: unknown): LearningLastVisited | undefined {
  if (!val) return undefined;
  const obj =
    typeof val === 'string'
      ? (() => {
          try {
            return JSON.parse(val);
          } catch {
            return null;
          }
        })()
      : val;
  if (!obj || typeof obj !== 'object') return undefined;
  const rec = obj as Record<string, unknown>;
  if (
    typeof rec.courseId === 'string' &&
    typeof rec.courseName === 'string' &&
    typeof rec.topicSlug === 'string' &&
    typeof rec.topicTitle === 'string'
  ) {
    return {
      courseId: rec.courseId,
      courseName: rec.courseName,
      topicSlug: rec.topicSlug,
      topicTitle: rec.topicTitle,
      visitedAt:
        typeof rec.visitedAt === 'string' ? rec.visitedAt : new Date().toISOString(),
    };
  }
  return undefined;
}

export async function getLearningProgressByUserId(
  userId: string
): Promise<LearningProgressRecord> {
  if (!useMysql()) return localStore.getLearningProgress(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM user_learning_progress WHERE user_id = ? LIMIT 1',
    [userId]
  );
  if (!rows[0]) {
    return {
      completedLessons: [],
      inProgressLessons: [],
      bookmarkedLessons: [],
      updatedAt: new Date(0).toISOString(),
    };
  }
  const r = rows[0];
  return {
    completedLessons: parseStringArrayJson(r.completed_lessons_json),
    inProgressLessons: parseStringArrayJson(r.in_progress_lessons_json),
    bookmarkedLessons: parseStringArrayJson(r.bookmarked_lessons_json),
    lastVisited: parseLastVisitedJson(r.last_visited_json),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function upsertLearningProgressByUserId(
  userId: string,
  record: LearningProgressRecord
): Promise<LearningProgressRecord> {
  if (!useMysql()) return localStore.upsertLearningProgress(userId, record);
  const updatedAt = new Date(record.updatedAt || Date.now());
  await getPool().execute(
    `INSERT INTO user_learning_progress (user_id, completed_lessons_json, in_progress_lessons_json, bookmarked_lessons_json, last_visited_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       completed_lessons_json = VALUES(completed_lessons_json),
       in_progress_lessons_json = VALUES(in_progress_lessons_json),
       bookmarked_lessons_json = VALUES(bookmarked_lessons_json),
       last_visited_json = VALUES(last_visited_json),
       updated_at = VALUES(updated_at)`,
    [
      userId,
      JSON.stringify(record.completedLessons),
      JSON.stringify(record.inProgressLessons),
      JSON.stringify(record.bookmarkedLessons),
      record.lastVisited ? JSON.stringify(record.lastVisited) : null,
      updatedAt,
    ]
  );
  return {
    ...record,
    updatedAt: updatedAt.toISOString(),
  };
}

function safeJsonParse<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function mapMockAttemptRow(row: RowDataPacket): MockExamAttemptRecord {
  const status = String(row.status) as MockAttemptStatus;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    programmeCode: String(row.programme_code),
    programmeName: String(row.programme_name),
    configLabel: String(row.config_label),
    targetQuestions: Number(row.target_questions),
    durationSeconds: Number(row.duration_seconds),
    startedAt: new Date(row.started_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    status,
    questions: safeJsonParse<SnapshotQuestion[]>(row.snapshot_json, []),
    answers: safeJsonParse<Record<string, 'A' | 'B' | 'C' | 'D'>>(row.answers_json, {}),
    markedForReview: safeJsonParse<string[]>(row.marked_review_json, []),
    score: row.score !== null ? Number(row.score) : null,
    totalQuestions: Number(row.total_questions),
    percentage: row.percentage !== null ? Number(row.percentage) : null,
    analysis: row.analysis_json
      ? safeJsonParse<MockResultAnalysis | undefined>(row.analysis_json, undefined)
      : undefined,
  };
}

export async function createMockAttempt(
  record: MockExamAttemptRecord
): Promise<MockExamAttemptRecord> {
  if (!useMysql()) return localStore.createMockAttempt(record);
  await getPool().execute(
    `INSERT INTO mock_attempts (
      id, user_id, programme_code, programme_name, config_label,
      target_questions, duration_seconds, started_at, expires_at, submitted_at,
      status, snapshot_json, answers_json, marked_review_json,
      score, total_questions, percentage, analysis_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.userId,
      record.programmeCode,
      record.programmeName,
      record.configLabel,
      record.targetQuestions,
      record.durationSeconds,
      new Date(record.startedAt),
      new Date(record.expiresAt),
      record.submittedAt ? new Date(record.submittedAt) : null,
      record.status,
      JSON.stringify(record.questions),
      JSON.stringify(record.answers),
      JSON.stringify(record.markedForReview),
      record.score,
      record.totalQuestions,
      record.percentage,
      record.analysis ? JSON.stringify(record.analysis) : null,
    ]
  );
  return record;
}

export async function listMockAttemptsByUser(
  userId: string
): Promise<MockExamAttemptRecord[]> {
  if (!useMysql()) return localStore.listMockAttemptsByUser(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM mock_attempts WHERE user_id = ? ORDER BY started_at DESC LIMIT 50',
    [userId]
  );
  return rows.map(mapMockAttemptRow);
}

export async function getMockAttemptById(
  id: string
): Promise<MockExamAttemptRecord | null> {
  if (!useMysql()) return localStore.getMockAttemptById(id);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM mock_attempts WHERE id = ? LIMIT 1',
    [id]
  );
  if (!rows[0]) return null;
  return mapMockAttemptRow(rows[0]);
}

export async function updateMockAttemptProgress(
  id: string,
  userId: string,
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
  markedForReview: string[]
): Promise<MockExamAttemptRecord | null> {
  if (!useMysql()) {
    return localStore.updateMockAttemptProgress(id, userId, answers, markedForReview);
  }
  const [result] = await getPool().execute(
    `UPDATE mock_attempts
     SET answers_json = ?, marked_review_json = ?
     WHERE id = ? AND user_id = ? AND status = 'in_progress'`,
    [JSON.stringify(answers), JSON.stringify(markedForReview), id, userId]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  return getMockAttemptById(id);
}

export async function finalizeMockAttempt(
  id: string,
  userId: string,
  patch: {
    status: 'submitted' | 'expired';
    submittedAt: string;
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
    markedForReview: string[];
    score: number;
    percentage: number;
    analysis: MockResultAnalysis;
  }
): Promise<MockExamAttemptRecord | null> {
  if (!useMysql()) {
    return localStore.finalizeMockAttempt(id, userId, patch);
  }
  const [result] = await getPool().execute(
    `UPDATE mock_attempts
     SET status = ?, submitted_at = ?, answers_json = ?, marked_review_json = ?,
         score = ?, percentage = ?, analysis_json = ?
     WHERE id = ? AND user_id = ? AND status = 'in_progress'`,
    [
      patch.status,
      new Date(patch.submittedAt),
      JSON.stringify(patch.answers),
      JSON.stringify(patch.markedForReview),
      patch.score,
      patch.percentage,
      JSON.stringify(patch.analysis),
      id,
      userId,
    ]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  return getMockAttemptById(id);
}

function mapPartBRow(row: RowDataPacket): PartBAttemptRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    scenarioId: String(row.scenario_id),
    scenarioTitle: String(row.scenario_title),
    theme: String(row.theme),
    responseText: String(row.response_text || ''),
    wordCount: Number(row.word_count) || 0,
    startedAt: new Date(row.started_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    timeTakenSeconds: Number(row.time_taken_seconds) || 0,
    status: String(row.status) as PartBAttemptStatus,
    aiStatus: String(row.ai_status) as PartBAttemptRecord['aiStatus'],
    ...(row.ai_message ? { aiMessage: String(row.ai_message) } : {}),
    estimatedScore: row.estimated_score !== null ? Number(row.estimated_score) : null,
    feedback: row.feedback_json
      ? safeJsonParse<PartBAIFeedback | undefined>(row.feedback_json, undefined)
      : undefined,
  };
}

export async function createPartBAttempt(
  record: PartBAttemptRecord
): Promise<PartBAttemptRecord> {
  if (!useMysql()) return localStore.createPartBAttempt(record);
  await getPool().execute(
    `INSERT INTO part_b_attempts (
      id, user_id, scenario_id, scenario_title, theme,
      response_text, word_count, started_at, expires_at, submitted_at,
      time_taken_seconds, status, ai_status, ai_message, estimated_score, feedback_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.userId,
      record.scenarioId,
      record.scenarioTitle,
      record.theme,
      record.responseText,
      record.wordCount,
      new Date(record.startedAt),
      new Date(record.expiresAt),
      record.submittedAt ? new Date(record.submittedAt) : null,
      record.timeTakenSeconds,
      record.status,
      record.aiStatus,
      record.aiMessage ?? null,
      record.estimatedScore,
      record.feedback ? JSON.stringify(record.feedback) : null,
    ]
  );
  return record;
}

export async function listPartBAttemptsByUser(
  userId: string
): Promise<PartBAttemptRecord[]> {
  if (!useMysql()) return localStore.listPartBAttemptsByUser(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM part_b_attempts WHERE user_id = ? ORDER BY started_at DESC LIMIT 50',
    [userId]
  );
  return rows.map(mapPartBRow);
}

export async function getPartBAttemptById(
  id: string
): Promise<PartBAttemptRecord | null> {
  if (!useMysql()) return localStore.getPartBAttemptById(id);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM part_b_attempts WHERE id = ? LIMIT 1',
    [id]
  );
  if (!rows[0]) return null;
  return mapPartBRow(rows[0]);
}

export async function updatePartBDraft(
  id: string,
  userId: string,
  responseText: string,
  wordCount: number
): Promise<PartBAttemptRecord | null> {
  if (!useMysql()) {
    return localStore.updatePartBDraft(id, userId, responseText, wordCount);
  }
  const [result] = await getPool().execute(
    `UPDATE part_b_attempts
     SET response_text = ?, word_count = ?
     WHERE id = ? AND user_id = ? AND status = 'draft'`,
    [responseText, wordCount, id, userId]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  return getPartBAttemptById(id);
}

export async function finalizePartBAttempt(
  id: string,
  userId: string,
  patch: Omit<
    PartBAttemptRecord,
    'id' | 'userId' | 'scenarioId' | 'scenarioTitle' | 'theme' | 'startedAt' | 'expiresAt'
  >
): Promise<PartBAttemptRecord | null> {
  if (!useMysql()) {
    return localStore.finalizePartBAttempt(id, userId, patch);
  }
  const [result] = await getPool().execute(
    `UPDATE part_b_attempts
     SET response_text = ?, word_count = ?, submitted_at = ?, time_taken_seconds = ?,
         status = ?, ai_status = ?, ai_message = ?, estimated_score = ?, feedback_json = ?
     WHERE id = ? AND user_id = ? AND status = 'draft'`,
    [
      patch.responseText,
      patch.wordCount,
      patch.submittedAt ? new Date(patch.submittedAt) : null,
      patch.timeTakenSeconds,
      patch.status,
      patch.aiStatus,
      patch.aiMessage ?? null,
      patch.estimatedScore,
      patch.feedback ? JSON.stringify(patch.feedback) : null,
      id,
      userId,
    ]
  );
  const info = result as { affectedRows?: number };
  if ((info.affectedRows ?? 0) === 0) return null;
  return getPartBAttemptById(id);
}

export async function listAllSubmittedPartBAttempts(): Promise<PartBAttemptRecord[]> {
  if (!useMysql()) return localStore.listAllSubmittedPartBAttempts();
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT * FROM part_b_attempts WHERE status = 'submitted' ORDER BY submitted_at DESC LIMIT 500`
  );
  return rows.map(mapPartBRow);
}

export async function deletePartBAttemptById(id: string): Promise<boolean> {
  if (!useMysql()) return localStore.deletePartBAttemptById(id);
  const [result] = await getPool().execute('DELETE FROM part_b_attempts WHERE id = ?', [id]);
  const info = result as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

export async function getStudyPlannerByUserId(
  userId: string
): Promise<StudyPlannerRecord> {
  if (!useMysql()) return localStore.getStudyPlanner(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM user_study_planner WHERE user_id = ? LIMIT 1',
    [userId]
  );
  if (!rows[0]) {
    return {
      dailyGoalMinutes: 60,
      weeklyLessonTarget: 5,
      weeklyMockTarget: 2,
      tasks: [],
      updatedAt: new Date(0).toISOString(),
    };
  }
  const r = rows[0];
  return {
    dailyGoalMinutes: Number(r.daily_goal_minutes) || 60,
    weeklyLessonTarget: Number(r.weekly_lesson_target) || 5,
    weeklyMockTarget: Number(r.weekly_mock_target) || 2,
    tasks: safeJsonParse<StudyPlannerTask[]>(r.tasks_json, []),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function upsertStudyPlannerByUserId(
  userId: string,
  record: StudyPlannerRecord
): Promise<StudyPlannerRecord> {
  if (!useMysql()) return localStore.upsertStudyPlanner(userId, record);
  const updatedAt = new Date(record.updatedAt || Date.now());
  await getPool().execute(
    `INSERT INTO user_study_planner (user_id, daily_goal_minutes, weekly_lesson_target, weekly_mock_target, tasks_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       daily_goal_minutes = VALUES(daily_goal_minutes),
       weekly_lesson_target = VALUES(weekly_lesson_target),
       weekly_mock_target = VALUES(weekly_mock_target),
       tasks_json = VALUES(tasks_json),
       updated_at = VALUES(updated_at)`,
    [
      userId,
      record.dailyGoalMinutes,
      record.weeklyLessonTarget,
      record.weeklyMockTarget,
      JSON.stringify(record.tasks),
      updatedAt,
    ]
  );
  return { ...record, updatedAt: updatedAt.toISOString() };
}

export async function getUnlockedAchievementsMap(
  userId: string
): Promise<Record<string, string>> {
  if (!useMysql()) return localStore.getUnlockedAchievementsMap(userId);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT badge_id, unlocked_at FROM user_achievements WHERE user_id = ?',
    [userId]
  );
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[String(r.badge_id)] = new Date(r.unlocked_at).toISOString();
  }
  return map;
}

export async function unlockAchievementsForUser(
  userId: string,
  badgeIds: string[]
): Promise<Record<string, string>> {
  if (badgeIds.length === 0) return getUnlockedAchievementsMap(userId);
  if (!useMysql()) return localStore.unlockAchievements(userId, badgeIds);
  const now = new Date();
  for (const badgeId of badgeIds) {
    await getPool().execute(
      `INSERT IGNORE INTO user_achievements (user_id, badge_id, unlocked_at)
       VALUES (?, ?, ?)`,
      [userId, badgeId, now]
    );
  }
  return getUnlockedAchievementsMap(userId);
}

function mapPaymentRow(row: RowDataPacket): PaymentRequestRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    userEmail: String(row.user_email),
    university: String(row.university),
    semester: String(row.semester),
    method:
      row.method === 'easypaisa'
        ? 'easypaisa'
        : row.method === 'bank'
        ? 'bank'
        : 'jazzcash',
    amountPkr: Number(row.amount_pkr) || 0,
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    discountPkr: Number(row.discount_pkr) || 0,
    detectedAmountPkr:
      row.detected_amount_pkr !== null && row.detected_amount_pkr !== undefined
        ? Number(row.detected_amount_pkr)
        : null,
    transactionId: String(row.transaction_id || ''),
    screenshotDataUrl: row.screenshot_data ? String(row.screenshot_data) : null,
    screenshotHash: row.screenshot_hash ? String(row.screenshot_hash) : null,
    status: (row.status as PaymentStatus) || 'pending',
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function createPaymentRequest(
  record: PaymentRequestRecord
): Promise<PaymentRequestRecord> {
  if (!useMysql()) return localStore.createPaymentRequest(record);
  await getPool().execute(
    `INSERT INTO payment_requests (
      id, user_id, user_name, user_email, university, semester,
      method, amount_pkr, coupon_code, discount_pkr, detected_amount_pkr,
      transaction_id, screenshot_data, screenshot_hash,
      status, rejection_reason, reviewed_by, reviewed_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.userId,
      record.userName,
      record.userEmail,
      record.university,
      record.semester,
      record.method,
      record.amountPkr,
      record.couponCode ?? null,
      record.discountPkr ?? 0,
      record.detectedAmountPkr ?? null,
      record.transactionId,
      record.screenshotDataUrl ?? null,
      record.screenshotHash ?? null,
      record.status,
      record.rejectionReason ?? null,
      record.reviewedBy ?? null,
      record.reviewedAt ? new Date(record.reviewedAt) : null,
      new Date(record.createdAt),
    ]
  );
  return record;
}

export async function listPaymentRequests(): Promise<PaymentRequestRecord[]> {
  if (!useMysql()) return localStore.listPaymentRequests();
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM payment_requests ORDER BY created_at DESC LIMIT 300'
  );
  return rows.map(mapPaymentRow);
}

export async function findPaymentRequestById(
  id: string
): Promise<PaymentRequestRecord | null> {
  if (!useMysql()) return localStore.findPaymentRequestById(id);
  const [rows] = await getPool().query<RowDataPacket[]>(
    'SELECT * FROM payment_requests WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ? mapPaymentRow(rows[0]) : null;
}

export async function findDuplicatePaymentProof(
  transactionId: string,
  screenshotHash: string | null,
  excludeUserId?: string
): Promise<PaymentRequestRecord | null> {
  if (!useMysql()) {
    return localStore.findDuplicatePaymentProof(transactionId, screenshotHash, excludeUserId);
  }
  const cleanTid = transactionId.trim().toUpperCase();
  const conds: string[] = [];
  const params: unknown[] = [];
  if (cleanTid) {
    conds.push('UPPER(transaction_id) = ?');
    params.push(cleanTid);
  }
  if (screenshotHash) {
    conds.push('screenshot_hash = ?');
    params.push(screenshotHash);
  }
  if (conds.length === 0) return null;

  let sql = `SELECT * FROM payment_requests WHERE status <> 'rejected' AND (${conds.join(' OR ')})`;
  if (excludeUserId) {
    sql += ' AND user_id <> ?';
    params.push(excludeUserId);
  }
  sql += ' LIMIT 1';
  const [rows] = await getPool().query<RowDataPacket[]>(sql, params);
  return rows[0] ? mapPaymentRow(rows[0]) : null;
}

export async function updatePaymentRequestStatus(
  id: string,
  status: PaymentStatus,
  reviewedBy: string,
  rejectionReason?: string | null
): Promise<PaymentRequestRecord | null> {
  if (!useMysql()) {
    return localStore.updatePaymentRequestStatus(id, status, reviewedBy, rejectionReason);
  }
  const now = new Date();
  await getPool().execute(
    'UPDATE payment_requests SET status = ?, reviewed_by = ?, reviewed_at = ?, rejection_reason = ? WHERE id = ?',
    [status, reviewedBy, now, rejectionReason ?? null, id]
  );
  return findPaymentRequestById(id);
}

export async function updateUserPaymentStatusById(
  userId: string,
  status: PaymentStatus
): Promise<UserRecord | null> {
  if (!useMysql()) return localStore.updateUserPaymentStatus(userId, status);
  await getPool().execute('UPDATE users SET payment_status = ? WHERE id = ?', [
    status,
    userId,
  ]);
  return findUserById(userId);
}
