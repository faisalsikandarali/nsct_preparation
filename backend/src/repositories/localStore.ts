import fs from 'fs';
import path from 'path';
import { upgradeMcqBankArray } from '../db/domainAndTopicMcqs';
import { seedTopRankersIntoLocalDb } from '../db/seedTopRankers';
import { enrichMcqWithMapping } from '../models/mcqMapping';
import { AdItem, MCQItem, SAMPLE_MCQS, SUBJECT_AREAS, SubjectArea } from '../models/nsctData';
import {
  AreaStats,
  AttemptRecord,
  BlogPost,
  ContactSubmission,
  LeaderboardEntry,
  LearningProgressRecord,
  MockExamAttemptRecord,
  MockResultAnalysis,
  PartBAttemptRecord,
  PaymentMethod,
  PaymentRequestRecord,
  PaymentStatus,
  PublicUser,
  SitePageDoc,
  StudyPlannerRecord,
  UserRecord,
  buildDefaultPrivacyPage,
  buildDefaultSeedBlogs,
  toPublicUser,
} from '../models/userStore';
import { hashPassword, UserRole } from '../utils/security';

interface LocalDatabase {
  users: UserRecord[];
  attemptsByUser: Record<string, AttemptRecord[]>;
  areaProgressByUser: Record<string, Record<string, AreaStats>>;
  seenMcqIdsByUser?: Record<string, string[]>;
  learningProgressByUser?: Record<string, LearningProgressRecord>;
  mockAttemptsByUser?: Record<string, MockExamAttemptRecord[]>;
  partBAttemptsByUser?: Record<string, PartBAttemptRecord[]>;
  studyPlannerByUser?: Record<string, StudyPlannerRecord>;
  achievementsByUser?: Record<string, Record<string, string>>;
  paymentRequests?: PaymentRequestRecord[];
  leaderboard: LeaderboardEntry[];
  categories: SubjectArea[];
  mcqs: MCQItem[];
  ads: AdItem[];
  contacts: ContactSubmission[];
  blogs: BlogPost[];
  sitePages: Record<string, SitePageDoc>;
}

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'nsct-db.json');

function buildSeedData(): LocalDatabase {
  const demoAdminId = 'usr-admin-demo';

  return {
    users: [
      {
        id: demoAdminId,
        name: 'NSCT Admin',
        email: 'muhammadfaisal013612@gmail.com',
        semester: 'Graduate / Alumni',
        university: 'FAST-NUCES',
        role: 'admin',
        passwordHash: hashPassword('Muhammad786@@'),
        failedLoginAttempts: 0,
        lockedUntil: null,
        createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
      },
    ],
    attemptsByUser: {},
    areaProgressByUser: {},
    leaderboard: [],
    categories: [...SUBJECT_AREAS],
    mcqs: [...SAMPLE_MCQS],
    ads: [
      {
        id: 'ad-seed-1',
        title: 'HEC NSCT Fall Mock Batch Open',
        description:
          'Attempt the full 100-question weighted mock test and compare your readiness across all 10 areas.',
        ctaText: 'Start Mock Test',
        targetUrl: '/practice',
        badge: 'Featured',
        placement: 'top-banner',
        theme: 'lime',
        isActive: false,
        createdAt: new Date().toISOString(),
      },
    ],
    contacts: [],
    blogs: buildDefaultSeedBlogs(),
    sitePages: {
      privacy: buildDefaultPrivacyPage(),
    },
  };
}

let cache: LocalDatabase | null = null;
let lastMtimeMs = 0;

function loadLocalDb(): LocalDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const mtimeMs = fs.statSync(DB_FILE).mtimeMs;
      if (cache && mtimeMs === lastMtimeMs) return cache;
      const raw = fs.readFileSync(DB_FILE, 'utf8').replace(/^\uFEFF/, '');
      if (raw.trim()) {
        cache = JSON.parse(raw) as LocalDatabase;
        lastMtimeMs = mtimeMs;
        let dirty = false;
        if (!Array.isArray(cache.blogs) || cache.blogs.length === 0) {
          cache.blogs = buildDefaultSeedBlogs();
          dirty = true;
        } else {
          const existingSlugs = new Set(cache.blogs.map((b) => b.slug));
          for (const sb of buildDefaultSeedBlogs()) {
            if (!existingSlugs.has(sb.slug)) {
              cache.blogs.unshift(sb);
              dirty = true;
            }
          }
        }
        if (!cache.sitePages || !cache.sitePages.privacy) {
          cache.sitePages = {
            ...(cache.sitePages ?? {}),
            privacy: buildDefaultPrivacyPage(),
          };
          dirty = true;
        }
        if (!cache.sitePages?.['mcq-bank-v4-upgrade']) {
          const upgraded = upgradeMcqBankArray(cache.mcqs ?? []);
          cache.mcqs = upgraded.mcqs;
          cache.sitePages = {
            ...(cache.sitePages ?? {}),
            'mcq-bank-v4-upgrade': {
              slug: 'mcq-bank-v4-upgrade',
              title: 'MCQ Bank v4 Upgrade Applied',
              subtitle: `Trimmed ${upgraded.trimmedCount}, Inserted ${upgraded.insertedCount} Domain MCQs`,
              sections: [{ heading: 'status', body: 'completed' }],
              updatedAt: new Date().toISOString(),
            },
          };
          dirty = true;
        }
        if (seedTopRankersIntoLocalDb(cache)) {
          dirty = true;
        }
        if (dirty) saveLocalDb();
        return cache;
      }
    }
  } catch (err) {
    console.warn('[localStore] Corrupted or unreadable cache, re-seeding:', err);
  }
  cache = buildSeedData();
  saveLocalDb();
  return cache;
}

function saveLocalDb(): void {
  if (!cache) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
    lastMtimeMs = fs.statSync(DB_FILE).mtimeMs;
  } catch (err) {
    console.error('[localStore] Failed writing local DB:', err);
  }
}

export const localStore = {
  findUserById(id: string): UserRecord | null {
    return loadLocalDb().users.find((u) => u.id === id) ?? null;
  },
  findUserByEmail(email: string): UserRecord | null {
    const norm = email.toLowerCase();
    return loadLocalDb().users.find((u) => u.email === norm) ?? null;
  },
  createUser(user: UserRecord): PublicUser {
    const db = loadLocalDb();
    db.users.unshift(user);
    saveLocalDb();
    return toPublicUser(user);
  },
  updateUserLoginFailure(id: string, failed: number, lockedUntil: number | null): void {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (u) {
      u.failedLoginAttempts = failed;
      u.lockedUntil = lockedUntil;
      saveLocalDb();
    }
  },
  deleteUser(id: string): boolean {
    const db = loadLocalDb();
    const before = db.users.length;
    db.users = db.users.filter((u) => u.id !== id);
    if (db.users.length === before) return false;
    delete db.attemptsByUser?.[id];
    delete db.areaProgressByUser?.[id];
    db.leaderboard = db.leaderboard.filter((r) => r.userId !== id);
    delete db.learningProgressByUser?.[id];
    delete db.mockAttemptsByUser?.[id];
    delete db.partBAttemptsByUser?.[id];
    delete db.studyPlannerByUser?.[id];
    delete db.achievementsByUser?.[id];
    delete db.seenMcqIdsByUser?.[id];
    saveLocalDb();
    return true;
  },
  updateUserOtp(
    id: string,
    otpCode: string | null,
    otpExpiresAt: number | null,
    otpSendCount?: number
  ): void {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (u) {
      u.otpCode = otpCode;
      u.otpExpiresAt = otpExpiresAt;
      if (typeof otpSendCount === 'number') {
        u.otpSendCount = otpSendCount;
      }
      saveLocalDb();
    }
  },
  markUserVerified(id: string): UserRecord | null {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (!u) return null;
    u.isVerified = true;
    u.otpCode = null;
    u.otpExpiresAt = null;
    saveLocalDb();
    return u;
  },
  updateUserRole(id: string, role: UserRole): PublicUser | null {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (!u) return null;
    u.role = role;
    saveLocalDb();
    return toPublicUser(u);
  },
  updateUserPassword(id: string, passwordHash: string): PublicUser | null {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (!u) return null;
    u.passwordHash = passwordHash;
    u.failedLoginAttempts = 0;
    u.lockedUntil = null;
    saveLocalDb();
    return toPublicUser(u);
  },
  updateUserProfile(
    id: string,
    patch: { name: string; email: string; university: string; semester: string }
  ): PublicUser | null {
    const db = loadLocalDb();
    const u = db.users.find((item) => item.id === id);
    if (!u) return null;
    u.name = patch.name;
    u.email = patch.email;
    u.university = patch.university;
    u.semester = patch.semester;
    saveLocalDb();
    return toPublicUser(u);
  },
  listAllUsers(): PublicUser[] {
    return loadLocalDb().users.map(toPublicUser);
  },
  listCategories(withCounts: boolean): SubjectArea[] {
    const db = loadLocalDb();
    return [...db.categories]
      .sort((a, b) => b.weight - a.weight)
      .map((c) =>
        withCounts
          ? { ...c, liveMcqCount: db.mcqs.filter((q) => q.areaId === c.id).length }
          : c
      );
  },
  findCategoryByIdOrSlug(idOrSlug: string): SubjectArea | null {
    return (
      loadLocalDb().categories.find(
        (c) => c.id === idOrSlug || c.slug === idOrSlug
      ) ?? null
    );
  },
  insertCategory(area: SubjectArea): SubjectArea {
    const db = loadLocalDb();
    db.categories.push(area);
    saveLocalDb();
    return area;
  },
  updateCategory(
    id: string,
    patch: Partial<Pick<SubjectArea, 'name' | 'shortName' | 'weight' | 'description'>>
  ): SubjectArea | null {
    const db = loadLocalDb();
    const cat = db.categories.find((c) => c.id === id);
    if (!cat) return null;
    if (patch.name) cat.name = patch.name;
    if (patch.shortName) cat.shortName = patch.shortName;
    if (typeof patch.weight === 'number') cat.weight = patch.weight;
    if (patch.description) cat.description = patch.description;
    saveLocalDb();
    return cat;
  },
  deleteCategory(id: string): boolean {
    const db = loadLocalDb();
    const idx = db.categories.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    db.categories.splice(idx, 1);
    db.mcqs = db.mcqs.filter((q) => q.areaId !== id);
    saveLocalDb();
    return true;
  },
  listMcqs(filters?: {
    area?: string;
    difficulty?: string;
    courseId?: string;
    topicId?: string;
  }): MCQItem[] {
    let list = loadLocalDb().mcqs.map(enrichMcqWithMapping);
    if (filters?.area && filters.area !== 'all') {
      list = list.filter((q) => q.areaId === filters.area);
    }
    if (filters?.difficulty && filters.difficulty !== 'All') {
      list = list.filter(
        (q) => q.difficulty.toLowerCase() === filters.difficulty!.toLowerCase()
      );
    }
    if (filters?.courseId && filters.courseId !== 'all') {
      list = list.filter((q) => q.courseId === filters.courseId);
    }
    if (filters?.topicId) {
      list = list.filter((q) => q.topicId === filters.topicId);
    }
    return list;
  },
  findMcqsByIds(ids: string[]): MCQItem[] {
    const set = new Set(ids);
    return loadLocalDb().mcqs.filter((q) => set.has(q.id));
  },
  insertMcqsBulk(items: MCQItem[]): void {
    const db = loadLocalDb();
    for (const q of [...items].reverse()) {
      db.mcqs.unshift(q);
    }
    saveLocalDb();
  },
  deleteMcqById(id: string): boolean {
    const db = loadLocalDb();
    const idx = db.mcqs.findIndex((q) => q.id === id);
    if (idx === -1) return false;
    db.mcqs.splice(idx, 1);
    saveLocalDb();
    return true;
  },
  countMcqs(): number {
    return loadLocalDb().mcqs.length;
  },
  getUserSeenMcqIds(userId: string): Set<string> {
    const list = loadLocalDb().seenMcqIdsByUser?.[userId] ?? [];
    return new Set(list);
  },
  recordAttemptAndProgress(
    record: AttemptRecord,
    areaDeltas: Record<string, { answered: number; correct: number }>,
    mcqIds: string[] = []
  ): void {
    const db = loadLocalDb();
    if (!db.attemptsByUser[record.userId]) {
      db.attemptsByUser[record.userId] = [];
    }
    db.attemptsByUser[record.userId].unshift(record);

    if (!db.areaProgressByUser[record.userId]) {
      db.areaProgressByUser[record.userId] = {};
    }
    for (const [areaId, delta] of Object.entries(areaDeltas)) {
      if (!db.areaProgressByUser[record.userId][areaId]) {
        db.areaProgressByUser[record.userId][areaId] = {
          answered: 0,
          correct: 0,
          topicsMastered: 0,
        };
      }
      db.areaProgressByUser[record.userId][areaId].answered += delta.answered;
      db.areaProgressByUser[record.userId][areaId].correct += delta.correct;
      db.areaProgressByUser[record.userId][areaId].topicsMastered += delta.correct;
    }

    if (mcqIds.length > 0) {
      if (!db.seenMcqIdsByUser) {
        db.seenMcqIdsByUser = {};
      }
      const existing = new Set(db.seenMcqIdsByUser[record.userId] ?? []);
      for (const id of mcqIds) existing.add(id);
      db.seenMcqIdsByUser[record.userId] = Array.from(existing);
    }
    saveLocalDb();
  },
  listRankings(filters?: { mode?: string; area?: string }): (LeaderboardEntry & { rank: number })[] {
    const db = loadLocalDb();
    const userMap = new Map(db.users.map((u) => [u.id, u]));
    let pool = db.leaderboard.filter((e) => userMap.has(e.userId));
    if (filters?.mode === 'practice' || filters?.mode === 'mock') {
      pool = pool.filter((e) => e.mode === filters.mode);
    }
    if (filters?.area && filters.area !== 'all') {
      pool = pool.filter((e) => e.areaId === filters.area);
    }
    const sorted = [...pool].sort((a, b) => {
      if (b.competitionScore !== a.competitionScore) {
        return b.competitionScore - a.competitionScore;
      }
      if (b.correctCount !== a.correctCount) {
        return b.correctCount - a.correctCount;
      }
      if (a.wrongCount !== b.wrongCount) {
        return a.wrongCount - b.wrongCount;
      }
      return a.avgSecondsPerQuestion - b.avgSecondsPerQuestion;
    });
    return sorted.map((entry, idx) => {
      const u = userMap.get(entry.userId)!;
      return {
        ...entry,
        name: u.name,
        university: u.university,
        semester: u.semester,
        rank: idx + 1,
      };
    });
  },
  upsertRanking(entry: LeaderboardEntry): { rank: number; totalCompetitors: number } {
    const db = loadLocalDb();
    const idx = db.leaderboard.findIndex((e) => e.userId === entry.userId);
    if (idx >= 0) {
      const prev = db.leaderboard[idx];
      const better =
        entry.competitionScore > prev.competitionScore ||
        (entry.competitionScore === prev.competitionScore &&
          (entry.wrongCount < prev.wrongCount ||
            (entry.wrongCount === prev.wrongCount &&
              entry.avgSecondsPerQuestion < prev.avgSecondsPerQuestion)));
      if (better) {
        db.leaderboard[idx] = entry;
      }
    } else {
      db.leaderboard.push(entry);
    }
    saveLocalDb();
    const ranked = this.listRankings({});
    const rank = ranked.findIndex((e) => e.userId === entry.userId) + 1;
    return { rank, totalCompetitors: ranked.length };
  },
  deleteRanking(userId: string): boolean {
    const db = loadLocalDb();
    const idx = db.leaderboard.findIndex((e) => e.userId === userId);
    if (idx === -1) return false;
    db.leaderboard.splice(idx, 1);
    saveLocalDb();
    return true;
  },
  listUserAttempts(userId: string): AttemptRecord[] {
    return (loadLocalDb().attemptsByUser[userId] ?? []).slice(0, 20);
  },
  getUserAreaProgressMap(userId: string): Record<string, AreaStats> {
    return loadLocalDb().areaProgressByUser[userId] ?? {};
  },
  listAds(onlyActive: boolean, placement?: string): AdItem[] {
    return loadLocalDb().ads.filter((ad) => {
      if (onlyActive && !ad.isActive) return false;
      if (placement && ad.placement !== placement) return false;
      return true;
    });
  },
  insertAd(ad: AdItem): AdItem {
    const db = loadLocalDb();
    db.ads.unshift(ad);
    saveLocalDb();
    return ad;
  },
  updateAd(id: string, patch: Partial<AdItem>): AdItem | null {
    const db = loadLocalDb();
    const ad = db.ads.find((a) => a.id === id);
    if (!ad) return null;
    Object.assign(ad, patch);
    saveLocalDb();
    return ad;
  },
  deleteAd(id: string): boolean {
    const db = loadLocalDb();
    const idx = db.ads.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    db.ads.splice(idx, 1);
    saveLocalDb();
    return true;
  },
  insertContact(entry: ContactSubmission): void {
    const db = loadLocalDb();
    db.contacts.unshift(entry);
    saveLocalDb();
  },
  listContacts(): ContactSubmission[] {
    return [...loadLocalDb().contacts];
  },
  deleteContact(id: string): boolean {
    const db = loadLocalDb();
    const idx = db.contacts.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    db.contacts.splice(idx, 1);
    saveLocalDb();
    return true;
  },
  listBlogs(onlyPublished: boolean): BlogPost[] {
    const list = loadLocalDb().blogs ?? [];
    return list
      .filter((b) => (onlyPublished ? b.isPublished : true))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  findBlogBySlug(slug: string, onlyPublished: boolean): BlogPost | null {
    const found = (loadLocalDb().blogs ?? []).find((b) => b.slug === slug) ?? null;
    if (!found) return null;
    if (onlyPublished && !found.isPublished) return null;
    return found;
  },
  findBlogById(id: string): BlogPost | null {
    return (loadLocalDb().blogs ?? []).find((b) => b.id === id) ?? null;
  },
  insertBlog(blog: BlogPost): BlogPost {
    const db = loadLocalDb();
    db.blogs = [blog, ...(db.blogs ?? [])];
    saveLocalDb();
    return blog;
  },
  updateBlog(id: string, patch: Partial<BlogPost>): BlogPost | null {
    const db = loadLocalDb();
    const blog = (db.blogs ?? []).find((b) => b.id === id);
    if (!blog) return null;
    Object.assign(blog, patch);
    saveLocalDb();
    return blog;
  },
  deleteBlog(id: string): boolean {
    const db = loadLocalDb();
    const list = db.blogs ?? [];
    const idx = list.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    db.blogs = list;
    saveLocalDb();
    return true;
  },
  getSitePage(slug: string): SitePageDoc | null {
    const db = loadLocalDb();
    return db.sitePages?.[slug] ?? null;
  },
  upsertSitePage(doc: SitePageDoc): SitePageDoc {
    const db = loadLocalDb();
    db.sitePages = { ...(db.sitePages ?? {}), [doc.slug]: doc };
    saveLocalDb();
    return doc;
  },
  getLearningProgress(userId: string): LearningProgressRecord {
    const existing = loadLocalDb().learningProgressByUser?.[userId];
    if (existing) return existing;
    return {
      completedLessons: [],
      inProgressLessons: [],
      bookmarkedLessons: [],
      updatedAt: new Date(0).toISOString(),
    };
  },
  upsertLearningProgress(
    userId: string,
    record: LearningProgressRecord
  ): LearningProgressRecord {
    const db = loadLocalDb();
    if (!db.learningProgressByUser) {
      db.learningProgressByUser = {};
    }
    db.learningProgressByUser[userId] = record;
    saveLocalDb();
    return record;
  },
  createMockAttempt(record: MockExamAttemptRecord): MockExamAttemptRecord {
    const db = loadLocalDb();
    if (!db.mockAttemptsByUser) db.mockAttemptsByUser = {};
    const list = db.mockAttemptsByUser[record.userId] ?? [];
    db.mockAttemptsByUser[record.userId] = [record, ...list].slice(0, 50);
    saveLocalDb();
    return record;
  },
  listMockAttemptsByUser(userId: string): MockExamAttemptRecord[] {
    return [...(loadLocalDb().mockAttemptsByUser?.[userId] ?? [])];
  },
  getMockAttemptById(id: string): MockExamAttemptRecord | null {
    const byUser = loadLocalDb().mockAttemptsByUser ?? {};
    for (const list of Object.values(byUser)) {
      const found = list.find((a) => a.id === id);
      if (found) return found;
    }
    return null;
  },
  updateMockAttemptProgress(
    id: string,
    userId: string,
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
    markedForReview: string[]
  ): MockExamAttemptRecord | null {
    const db = loadLocalDb();
    const list = db.mockAttemptsByUser?.[userId] ?? [];
    const target = list.find((a) => a.id === id);
    if (!target || target.status !== 'in_progress') return null;
    target.answers = answers;
    target.markedForReview = markedForReview;
    saveLocalDb();
    return target;
  },
  finalizeMockAttempt(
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
  ): MockExamAttemptRecord | null {
    const db = loadLocalDb();
    const list = db.mockAttemptsByUser?.[userId] ?? [];
    const target = list.find((a) => a.id === id);
    if (!target) return null;
    target.status = patch.status;
    target.submittedAt = patch.submittedAt;
    target.answers = patch.answers;
    target.markedForReview = patch.markedForReview;
    target.score = patch.score;
    target.percentage = patch.percentage;
    target.analysis = patch.analysis;
    saveLocalDb();
    return target;
  },
  createPartBAttempt(record: PartBAttemptRecord): PartBAttemptRecord {
    const db = loadLocalDb();
    if (!db.partBAttemptsByUser) db.partBAttemptsByUser = {};
    const list = db.partBAttemptsByUser[record.userId] ?? [];
    db.partBAttemptsByUser[record.userId] = [record, ...list].slice(0, 50);
    saveLocalDb();
    return record;
  },
  listPartBAttemptsByUser(userId: string): PartBAttemptRecord[] {
    return [...(loadLocalDb().partBAttemptsByUser?.[userId] ?? [])];
  },
  getPartBAttemptById(id: string): PartBAttemptRecord | null {
    const byUser = loadLocalDb().partBAttemptsByUser ?? {};
    for (const list of Object.values(byUser)) {
      const found = list.find((a) => a.id === id);
      if (found) return found;
    }
    return null;
  },
  updatePartBDraft(
    id: string,
    userId: string,
    responseText: string,
    wordCount: number
  ): PartBAttemptRecord | null {
    const db = loadLocalDb();
    const list = db.partBAttemptsByUser?.[userId] ?? [];
    const target = list.find((a) => a.id === id);
    if (!target || target.status !== 'draft') return null;
    target.responseText = responseText;
    target.wordCount = wordCount;
    saveLocalDb();
    return target;
  },
  finalizePartBAttempt(
    id: string,
    userId: string,
    patch: Omit<
      PartBAttemptRecord,
      'id' | 'userId' | 'scenarioId' | 'scenarioTitle' | 'theme' | 'startedAt' | 'expiresAt'
    >
  ): PartBAttemptRecord | null {
    const db = loadLocalDb();
    const list = db.partBAttemptsByUser?.[userId] ?? [];
    const target = list.find((a) => a.id === id);
    if (!target || target.status !== 'draft') return null;
    Object.assign(target, patch);
    saveLocalDb();
    return target;
  },
  listAllSubmittedPartBAttempts(): PartBAttemptRecord[] {
    const byUser = loadLocalDb().partBAttemptsByUser ?? {};
    const all: PartBAttemptRecord[] = [];
    for (const list of Object.values(byUser)) {
      for (const item of list) {
        if (item.status === 'submitted') all.push(item);
      }
    }
    return all.sort((a, b) =>
      (b.submittedAt || b.startedAt).localeCompare(a.submittedAt || a.startedAt)
    );
  },
  deletePartBAttemptById(id: string): boolean {
    const db = loadLocalDb();
    const byUser = db.partBAttemptsByUser ?? {};
    for (const [uid, list] of Object.entries(byUser)) {
      const idx = list.findIndex((a) => a.id === id);
      if (idx !== -1) {
        byUser[uid] = list.filter((a) => a.id !== id);
        saveLocalDb();
        return true;
      }
    }
    return false;
  },
  getStudyPlanner(userId: string): StudyPlannerRecord {
    const existing = loadLocalDb().studyPlannerByUser?.[userId];
    if (existing) return existing;
    return {
      dailyGoalMinutes: 60,
      weeklyLessonTarget: 5,
      weeklyMockTarget: 2,
      tasks: [],
      updatedAt: new Date(0).toISOString(),
    };
  },
  upsertStudyPlanner(userId: string, record: StudyPlannerRecord): StudyPlannerRecord {
    const db = loadLocalDb();
    if (!db.studyPlannerByUser) db.studyPlannerByUser = {};
    db.studyPlannerByUser[userId] = record;
    saveLocalDb();
    return record;
  },
  getUnlockedAchievementsMap(userId: string): Record<string, string> {
    return { ...(loadLocalDb().achievementsByUser?.[userId] ?? {}) };
  },
  unlockAchievements(userId: string, badgeIds: string[]): Record<string, string> {
    const db = loadLocalDb();
    if (!db.achievementsByUser) db.achievementsByUser = {};
    if (!db.achievementsByUser[userId]) db.achievementsByUser[userId] = {};
    const now = new Date().toISOString();
    let changed = false;
    for (const id of badgeIds) {
      if (!db.achievementsByUser[userId][id]) {
        db.achievementsByUser[userId][id] = now;
        changed = true;
      }
    }
    if (changed) saveLocalDb();
    return { ...db.achievementsByUser[userId] };
  },
  createPaymentRequest(record: PaymentRequestRecord): PaymentRequestRecord {
    const db = loadLocalDb();
    if (!db.paymentRequests) db.paymentRequests = [];
    db.paymentRequests.unshift(record);
    saveLocalDb();
    return record;
  },
  listPaymentRequests(): PaymentRequestRecord[] {
    return [...(loadLocalDb().paymentRequests ?? [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },
  findPaymentRequestById(id: string): PaymentRequestRecord | null {
    return (loadLocalDb().paymentRequests ?? []).find((r) => r.id === id) ?? null;
  },
  findDuplicatePaymentProof(
    transactionId: string,
    screenshotHash: string | null,
    excludeUserId?: string
  ): PaymentRequestRecord | null {
    const list = loadLocalDb().paymentRequests ?? [];
    const cleanTid = transactionId.trim().toUpperCase();
    return (
      list.find((r) => {
        if (r.status === 'rejected') return false;
        if (excludeUserId && r.userId === excludeUserId) return false;
        if (cleanTid && r.transactionId.trim().toUpperCase() === cleanTid) return true;
        if (screenshotHash && r.screenshotHash && r.screenshotHash === screenshotHash) return true;
        return false;
      }) ?? null
    );
  },
  updatePaymentRequestStatus(
    id: string,
    status: PaymentStatus,
    reviewedBy: string,
    rejectionReason?: string | null
  ): PaymentRequestRecord | null {
    const db = loadLocalDb();
    const list = db.paymentRequests ?? [];
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    list[idx] = {
      ...list[idx],
      status,
      reviewedBy,
      reviewedAt: new Date().toISOString(),
      rejectionReason: rejectionReason ?? null,
    };
    saveLocalDb();
    return list[idx];
  },
  updateUserPaymentStatus(userId: string, status: PaymentStatus): UserRecord | null {
    const db = loadLocalDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    user.paymentStatus = status;
    saveLocalDb();
    return user;
  },
};
