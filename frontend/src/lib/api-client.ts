import {
  AchievementsResponse,
  AdItem,
  AdPlacement,
  AdsterraAdUnit,
  AdsterraConfig,
  AdsterraFormat,
  AdsterraPlacement,
  AdTheme,
  AdminOverviewData,
  AdminPartBSubmission,
  AdminPaymentsOverview,
  AttemptRecord,
  BlogPost,
  DashboardData,
  Difficulty,
  EmailLogsResponse,
  MCQItem,
  MockAttemptResult,
  MockExamActiveAttempt,
  MockExamAvailability,
  MockHistoryResponse,
  PartBAttempt,
  PartBCriterion,
  PartBHistoryResponse,
  PartBLeaderboardResponse,
  PartBScenario,
  PaymentMethod,
  PolicySection,
  PublicPaymentConfig,
  StudyPlannerData,
  RankingsResponse,
  SitePageDoc,
  SubjectArea,
  UserProfile,
} from '@/types/nsct';
import { SUBJECT_AREAS } from './nsct-data';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const TOKEN_STORAGE_KEY = 'nsctprep_token';
const USER_STORAGE_KEY = 'nsctprep_user';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function storeAuthSession(token: string, user: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      ...init,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach the API server. Please ensure the backend is running.', 0);
  }

  if (!res.ok) {
    if (res.status === 401) {
      clearStoredAuth();
    }
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error || `Request failed (${res.status})`, res.status);
  }

  return res.json() as Promise<T>;
}

export async function fetchSyllabus(params?: {
  area?: string;
  q?: string;
}): Promise<{ areas: SubjectArea[]; totalTopics: number; totalMcqs: number }> {
  try {
    const qs = new URLSearchParams();
    if (params?.area) qs.set('area', params.area);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return await requestJson(`/v1/syllabus${suffix}`);
  } catch (err) {
    if (err instanceof ApiError && err.status !== 0) throw err;
    const q = params?.q?.trim().toLowerCase() ?? '';
    const area = params?.area?.trim().toLowerCase() ?? '';
    const filtered = SUBJECT_AREAS.filter((a) => {
      if (area && a.id !== area) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
    return {
      areas: filtered,
      totalTopics: 149,
      totalMcqs: 1000,
    };
  }
}

export interface QuestionUserStats {
  targetMcqs: number;
  attempted: number;
  correct: number;
  wrong: number;
}

export interface QuestionSegmentResponse {
  questions: MCQItem[];
  totalAvailable: number;
  seenCount?: number;
  unseenRemaining?: number;
  allCompleted?: boolean;
  userStats?: QuestionUserStats;
  offset: number;
  limit: number;
  hasMore: boolean;
}

export async function fetchQuestionSegment(params?: {
  area?: string;
  courseId?: string;
  topicId?: string;
  difficulty?: Difficulty | 'All';
  mode?: 'practice' | 'mock';
  limit?: number;
  offset?: number;
  includeSeen?: boolean;
}): Promise<QuestionSegmentResponse> {
  const limit = params?.limit ?? 20;
  const offset = params?.offset ?? 0;
  try {
    const qs = new URLSearchParams();
    if (params?.area) qs.set('area', params.area);
    if (params?.courseId) qs.set('courseId', params.courseId);
    if (params?.topicId) qs.set('topicId', params.topicId);
    if (params?.difficulty) qs.set('difficulty', params.difficulty);
    if (params?.mode) qs.set('mode', params.mode);
    if (params?.includeSeen) qs.set('includeSeen', 'true');
    qs.set('limit', String(limit));
    qs.set('offset', String(offset));
    const data = await requestJson<{
      questions: MCQItem[];
      totalAvailable?: number;
      seenCount?: number;
      unseenRemaining?: number;
      allCompleted?: boolean;
      userStats?: QuestionUserStats;
      offset?: number;
      limit?: number;
      hasMore?: boolean;
    }>(`/v1/questions?${qs.toString()}`);
    const totalAvailable = data.totalAvailable ?? data.questions.length;
    const hasMore =
      typeof data.hasMore === 'boolean'
        ? data.hasMore
        : params?.mode !== 'mock' && offset + data.questions.length < totalAvailable;
    return {
      questions: data.questions,
      totalAvailable,
      seenCount: data.seenCount ?? 0,
      unseenRemaining: data.unseenRemaining ?? Math.max(0, totalAvailable - data.questions.length),
      allCompleted: data.allCompleted ?? false,
      userStats: data.userStats,
      offset: data.offset ?? offset,
      limit: data.limit ?? limit,
      hasMore,
    };
  } catch (err) {
    if (err instanceof ApiError && err.status !== 0) throw err;
    return {
      questions: [],
      totalAvailable: 0,
      seenCount: 0,
      unseenRemaining: 0,
      allCompleted: false,
      offset,
      limit,
      hasMore: false,
    };
  }
}

export async function fetchQuestions(params?: {
  area?: string;
  difficulty?: Difficulty | 'All';
  mode?: 'practice' | 'mock';
  limit?: number;
}): Promise<MCQItem[]> {
  const segment = await fetchQuestionSegment(params);
  return segment.questions;
}

const adsCache = new Map<string, { ts: number; ads: AdItem[] }>();
const adsInFlight = new Map<string, Promise<AdItem[]>>();
const ADS_CACHE_TTL_MS = 60_000;

export async function fetchActiveAds(placement?: AdPlacement): Promise<AdItem[]> {
  const key = placement || '__all__';
  const cached = adsCache.get(key);
  if (cached && Date.now() - cached.ts < ADS_CACHE_TTL_MS) {
    return cached.ads;
  }

  const pending = adsInFlight.get(key);
  if (pending) return pending;

  const req = (async () => {
    try {
      const suffix = placement ? `?placement=${encodeURIComponent(placement)}` : '';
      const data = await requestJson<{ ads: AdItem[] }>(`/v1/ads${suffix}`);
      adsCache.set(key, { ts: Date.now(), ads: data.ads });
      return data.ads;
    } catch {
      return cached?.ads ?? [];
    } finally {
      adsInFlight.delete(key);
    }
  })();

  adsInFlight.set(key, req);
  return req;
}

export async function sendContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message: string }> {
  return requestJson('/v1/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authLogin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  return requestJson('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authGoogle(payload: {
  accessToken?: string;
  credential?: string;
}): Promise<{ token: string; user: UserProfile; isNewUser?: boolean }> {
  return requestJson('/v1/auth/google', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authSignup(payload: {
  name: string;
  email: string;
  password: string;
  semester: string;
  university: string;
  paymentMethod?: PaymentMethod;
  transactionId?: string;
  screenshotDataUrl?: string;
}): Promise<{
  token?: string;
  user?: UserProfile;
  ok?: boolean;
  needsVerification?: boolean;
  needsPayment?: boolean;
  paymentPending?: boolean;
  email?: string;
  otpExpiresInSeconds?: number;
  otpSendCount?: number;
  maxOtpSends?: number;
  message?: string;
}> {
  return requestJson('/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authVerifyOtp(payload: {
  email: string;
  otp: string;
}): Promise<{ token: string; user: UserProfile }> {
  return requestJson('/v1/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authResendOtp(payload: {
  email: string;
}): Promise<{
  ok: boolean;
  otpExpiresInSeconds?: number;
  otpSendCount?: number;
  maxOtpSends?: number;
  message: string;
}> {
  return requestJson('/v1/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function authLogout(): Promise<void> {
  try {
    await requestJson('/v1/auth/logout', { method: 'POST' });
  } finally {
    clearStoredAuth();
  }
}

export async function authMe(): Promise<{ user: UserProfile }> {
  return requestJson('/v1/auth/me');
}

export async function submitAttempt(payload: {
  mode: 'practice' | 'mock';
  areaId: string;
  answers: Record<string, string>;
  durationSeconds: number;
  isRepeat?: boolean;
}): Promise<{
  attempt: AttemptRecord;
  rank: number | null;
  totalCompetitors: number;
  countedForRanking?: boolean;
}> {
  return requestJson('/v1/attempts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchRankings(params?: {
  mode?: 'all' | 'practice' | 'mock';
  area?: string;
}): Promise<RankingsResponse> {
  const qs = new URLSearchParams();
  if (params?.mode && params.mode !== 'all') qs.set('mode', params.mode);
  if (params?.area && params.area !== 'all') qs.set('area', params.area);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return requestJson<RankingsResponse>(`/v1/rankings${suffix}`);
}

export async function fetchDashboard(): Promise<DashboardData> {
  return requestJson<DashboardData>('/v1/dashboard');
}

// ==========================================
// ADMIN API METHODS
// ==========================================

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  return requestJson<AdminOverviewData>('/v1/admin/overview');
}

export interface BulkMcqPayloadItem {
  areaId: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export async function adminBulkUploadMcqs(
  items: BulkMcqPayloadItem[],
  targetAreaId?: string,
  options?: {
    targetCourseId?: string;
    targetTopicId?: string;
    targetTopic?: string;
    defaultDifficulty?: Difficulty;
  }
): Promise<{
  ok: boolean;
  insertedCount: number;
  duplicateCount: number;
  totalMcqs: number;
  items: MCQItem[];
}> {
  return requestJson('/v1/admin/mcqs/bulk', {
    method: 'POST',
    body: JSON.stringify({
      items,
      targetAreaId,
      ...(options ?? {}),
    }),
  });
}

export async function adminTrimMcqs(maxPerCategory = 100): Promise<{
  ok: boolean;
  maxPerCategory: number;
  removedCount: number;
  totalMcqs: number;
}> {
  return requestJson('/v1/admin/mcqs/trim', {
    method: 'POST',
    body: JSON.stringify({ maxPerCategory }),
  });
}

export async function adminDeduplicateMcqs(areaId?: string): Promise<{
  ok: boolean;
  removedCount: number;
  totalMcqs: number;
}> {
  return requestJson('/v1/admin/mcqs/deduplicate', {
    method: 'POST',
    body: JSON.stringify({ areaId }),
  });
}

export async function adminClearMcqs(areaId?: string): Promise<{
  ok: boolean;
  removedCount: number;
  totalMcqs: number;
}> {
  return requestJson('/v1/admin/mcqs/clear', {
    method: 'POST',
    body: JSON.stringify({ areaId }),
  });
}

export async function adminDeleteMcq(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/mcqs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminCreateCategory(payload: {
  name: string;
  shortName: string;
  weight: number;
  description: string;
  topics: string[];
}): Promise<{ ok: boolean; category: SubjectArea }> {
  return requestJson('/v1/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminCreateAd(payload: {
  title: string;
  description: string;
  ctaText: string;
  targetUrl: string;
  badge: string;
  placement: AdPlacement;
  theme: AdTheme;
  isActive: boolean;
}): Promise<{ ok: boolean; ad: AdItem }> {
  return requestJson('/v1/admin/ads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateAd(
  id: string,
  payload: Partial<AdItem>
): Promise<{ ok: boolean; ad: AdItem }> {
  return requestJson(`/v1/admin/ads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteAd(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/ads/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminDeleteRanking(userId: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/rankings/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export async function adminDeleteCategory(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminUpdateUserRole(
  id: string,
  role: 'student' | 'admin'
): Promise<{ ok: boolean; user: UserProfile }> {
  return requestJson(`/v1/admin/users/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export async function adminUpdateUserPassword(
  id: string,
  newPassword: string
): Promise<{ ok: boolean; user: UserProfile }> {
  return requestJson(`/v1/admin/users/${encodeURIComponent(id)}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ newPassword }),
  });
}

export async function adminDeleteContact(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// ==========================================
// BLOG & SITE PAGES API METHODS
// ==========================================

export async function fetchBlogs(): Promise<BlogPost[]> {
  const data = await requestJson<{ blogs: BlogPost[] }>('/v1/blogs');
  return data.blogs ?? [];
}

export async function fetchBlogBySlug(slug: string): Promise<BlogPost> {
  const data = await requestJson<{ blog: BlogPost }>(`/v1/blogs/${encodeURIComponent(slug)}`);
  return data.blog;
}

export async function fetchSitePage(slug: string): Promise<SitePageDoc> {
  const data = await requestJson<{ page: SitePageDoc }>(`/v1/pages/${encodeURIComponent(slug)}`);
  return data.page;
}

export async function adminCreateBlog(payload: {
  title: string;
  slug?: string;
  excerpt: string;
  category: string;
  readTime?: string;
  content: string;
  author?: string;
  isPublished: boolean;
}): Promise<{ ok: boolean; blog: BlogPost }> {
  return requestJson('/v1/admin/blogs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateBlog(
  id: string,
  payload: Partial<BlogPost>
): Promise<{ ok: boolean; blog: BlogPost }> {
  return requestJson(`/v1/admin/blogs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteBlog(id: string): Promise<{ ok: boolean }> {
  return requestJson(`/v1/admin/blogs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminSaveSitePage(
  slug: string,
  payload: { title: string; subtitle: string; sections: PolicySection[] }
): Promise<{ ok: boolean; page: SitePageDoc }> {
  return requestJson(`/v1/admin/pages/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export interface LearnProgressPayload {
  completedLessons: string[];
  inProgressLessons: string[];
  bookmarkedLessons: string[];
  lastVisited?: {
    courseId: string;
    courseName: string;
    topicSlug: string;
    topicTitle: string;
    visitedAt: string;
  };
  updatedAt?: string;
}

export async function fetchLearningProgress(): Promise<{ progress: LearnProgressPayload }> {
  return requestJson('/v1/learn/progress');
}

export async function saveLearningProgress(
  payload: LearnProgressPayload
): Promise<{ progress: LearnProgressPayload }> {
  return requestJson('/v1/learn/progress', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchMockExamAvailability(params: {
  programme: string;
  count: number;
  difficulty?: Difficulty | 'All';
  courseId?: string;
}): Promise<MockExamAvailability> {
  const qs = new URLSearchParams({
    programme: params.programme,
    count: String(params.count),
    difficulty: params.difficulty || 'All',
  });
  if (params.courseId && params.courseId !== 'all') {
    qs.set('courseId', params.courseId);
  }
  return requestJson(`/v1/mock-exam/availability?${qs.toString()}`);
}

export async function startMockExamSession(payload: {
  programmeCode: string;
  questionCount: number;
  durationMinutes?: number;
  difficulty?: Difficulty | 'All';
  courseId?: string;
  allowPartial?: boolean;
}): Promise<{ attempt: MockExamActiveAttempt; warning: string | null }> {
  return requestJson('/v1/mock-exam/start', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function startGuestMockSession(payload: {
  programmeCode: string;
  questionCount: number;
  durationMinutes?: number;
  difficulty?: Difficulty | 'All';
  courseId?: string;
}): Promise<{ attempt: MockExamActiveAttempt; warning: string | null }> {
  return requestJson('/v1/mock-exam/guest-start', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchActiveMockExamSession(): Promise<{
  activeAttempt: MockExamActiveAttempt | null;
  autoExpiredAttemptId?: string;
}> {
  return requestJson('/v1/mock-exam/active');
}

export async function fetchMyMockHistory(): Promise<MockHistoryResponse> {
  return requestJson('/v1/mock-exam/attempts');
}

export async function fetchMockAttemptDetail(id: string): Promise<{
  attempt: MockExamActiveAttempt | MockAttemptResult;
}> {
  return requestJson(`/v1/mock-exam/attempts/${encodeURIComponent(id)}`);
}

export async function saveMockAttemptProgress(
  id: string,
  payload: {
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
    markedForReview: string[];
  }
): Promise<{ ok: boolean; savedAt: string }> {
  return requestJson(`/v1/mock-exam/attempts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function submitMockExamAttempt(
  id: string,
  payload?: {
    answers?: Record<string, 'A' | 'B' | 'C' | 'D'>;
    markedForReview?: string[];
    timedOut?: boolean;
  }
): Promise<{ alreadySubmitted: boolean; attempt: MockAttemptResult }> {
  return requestJson(`/v1/mock-exam/attempts/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    body: JSON.stringify(payload ?? {}),
  });
}

export async function fetchPartBScenarios(difficulty?: string): Promise<{
  rubric: PartBCriterion[];
  durationSeconds: number;
  suggestedWordGuidance: string;
  aiStatus: { configured: boolean; provider: 'openai' | 'gemini' | null };
  scenarios: PartBScenario[];
}> {
  const qs = difficulty && difficulty !== 'All' ? `?difficulty=${encodeURIComponent(difficulty)}` : '';
  return requestJson(`/v1/part-b/scenarios${qs}`);
}

export async function startPartBWritingAttempt(scenarioId: string): Promise<{
  attempt: PartBAttempt;
  scenario: PartBScenario;
}> {
  return requestJson('/v1/part-b/attempts/start', {
    method: 'POST',
    body: JSON.stringify({ scenarioId }),
  });
}

export async function savePartBWritingDraft(
  id: string,
  responseText: string
): Promise<{ ok: boolean; attempt: PartBAttempt; savedAt: string }> {
  return requestJson(`/v1/part-b/attempts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ responseText }),
  });
}

export async function submitPartBWritingAttempt(
  id: string,
  responseText: string
): Promise<{ alreadySubmitted: boolean; attempt: PartBAttempt }> {
  return requestJson(`/v1/part-b/attempts/${encodeURIComponent(id)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ responseText }),
  });
}

export async function fetchMyPartBHistory(): Promise<PartBHistoryResponse> {
  return requestJson('/v1/part-b/attempts');
}

export async function fetchPartBAttemptDetail(id: string): Promise<{
  attempt: PartBAttempt;
  scenario: PartBScenario | null;
}> {
  return requestJson(`/v1/part-b/attempts/${encodeURIComponent(id)}`);
}

export async function fetchStudyPlanner(): Promise<{ planner: StudyPlannerData }> {
  return requestJson('/v1/dashboard/planner');
}

export async function saveStudyPlanner(
  payload: Omit<StudyPlannerData, 'updatedAt'>
): Promise<{ planner: StudyPlannerData }> {
  return requestJson('/v1/dashboard/planner', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchDashboardAchievements(): Promise<AchievementsResponse> {
  return requestJson('/v1/dashboard/achievements');
}

export async function updateMyProfile(payload: {
  name: string;
  email: string;
  university: string;
  semester: string;
  currentPassword?: string;
}): Promise<{ token: string; user: UserProfile }> {
  const res = await requestJson<{ token: string; user: UserProfile }>('/v1/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  storeAuthSession(res.token, res.user);
  return res;
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return requestJson('/v1/auth/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchDashboardBookmarks(): Promise<{ bookmarkedLessons: string[] }> {
  return requestJson('/v1/dashboard/bookmarks');
}

export async function toggleDashboardBookmark(
  lessonKey: string
): Promise<{ bookmarkedLessons: string[] }> {
  return requestJson('/v1/dashboard/bookmarks/toggle', {
    method: 'POST',
    body: JSON.stringify({ lessonKey }),
  });
}

export interface HomePosterConfig {
  enabled: boolean;
  imageUrl: string;
  title: string;
  targetUrl: string;
  updatedAt?: string;
}

export async function fetchHomePoster(): Promise<{ poster: HomePosterConfig }> {
  return requestJson('/v1/poster');
}

export async function adminUpdateHomePoster(
  payload: Omit<HomePosterConfig, 'updatedAt'>
): Promise<{ ok: boolean; poster: HomePosterConfig }> {
  return requestJson('/v1/admin/poster', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteHomePoster(): Promise<{
  ok: boolean;
  poster: HomePosterConfig;
}> {
  return requestJson('/v1/admin/poster', {
    method: 'DELETE',
  });
}

export async function fetchPublicAdsterraAds(
  placement?: AdsterraPlacement
): Promise<{ adsEnabled: boolean; ads: AdsterraAdUnit[] }> {
  try {
    const query = placement ? `?placement=${encodeURIComponent(placement)}` : '';
    return await requestJson<{ adsEnabled: boolean; ads: AdsterraAdUnit[] }>(
      `/v1/adsterra-ads${query}`
    );
  } catch {
    return { adsEnabled: true, ads: [] };
  }
}

export async function fetchAdminAdsterraConfig(): Promise<AdsterraConfig> {
  return requestJson('/v1/admin/adsterra-ads');
}

export async function adminToggleGlobalAds(
  adsEnabled: boolean
): Promise<{ ok: boolean } & AdsterraConfig> {
  return requestJson('/v1/admin/adsterra-ads/toggle', {
    method: 'PUT',
    body: JSON.stringify({ adsEnabled }),
  });
}

export async function adminCreateAdsterraAd(payload: {
  name: string;
  placement: AdsterraPlacement;
  format: AdsterraFormat;
  scriptSrc: string;
  adKey?: string;
  width?: number;
  height?: number;
  containerId?: string;
  isActive?: boolean;
}): Promise<{ ok: boolean; ad: AdsterraAdUnit; config: AdsterraConfig }> {
  return requestJson('/v1/admin/adsterra-ads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateAdsterraAd(
  id: string,
  payload: Partial<AdsterraAdUnit>
): Promise<{ ok: boolean; ad: AdsterraAdUnit; config: AdsterraConfig }> {
  return requestJson(`/v1/admin/adsterra-ads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteAdsterraAd(
  id: string
): Promise<{ ok: boolean; id: string; config: AdsterraConfig }> {
  return requestJson(`/v1/admin/adsterra-ads/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminPartBScenarios(): Promise<{
  scenarios: PartBScenario[];
  studentCount: number;
  smtpConfigured: boolean;
}> {
  return requestJson('/v1/admin/part-b/scenarios');
}

export async function adminCreatePartBScenario(payload: {
  title: string;
  theme: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  scenarioDescription: string;
  writingTask: string;
  expectedDeliverable?: string;
  constraints: string[];
  referenceSolution?: string;
  notifyStudents: boolean;
}): Promise<{
  ok: boolean;
  scenario: PartBScenario;
  emailResult: { attempted: boolean; sent: number; failed: number; note?: string };
}> {
  return requestJson('/v1/admin/part-b/scenarios', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminDeletePartBScenario(id: string): Promise<{ ok: boolean; id: string }> {
  return requestJson(`/v1/admin/part-b/scenarios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function adminNotifyPartBScenario(
  id: string
): Promise<{ ok: boolean; sent: number; failed: number }> {
  return requestJson(`/v1/admin/part-b/scenarios/${encodeURIComponent(id)}/notify`, {
    method: 'POST',
  });
}

export async function fetchPartBLeaderboard(): Promise<PartBLeaderboardResponse> {
  return requestJson('/v1/part-b/leaderboard');
}

export async function fetchAdminPartBSubmissions(): Promise<{
  submissions: AdminPartBSubmission[];
}> {
  return requestJson('/v1/admin/part-b/submissions');
}

export async function adminDeletePartBSubmission(
  id: string
): Promise<{ ok: boolean; id: string }> {
  return requestJson(`/v1/admin/part-b/submissions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminEmailLogs(): Promise<EmailLogsResponse> {
  return requestJson('/v1/admin/emails/logs');
}

export async function adminRunStudyReminders(): Promise<{
  ok: boolean;
  smtpConfigured: boolean;
  evaluated: number;
  sent: number;
  skippedActive: number;
  skippedWeeklyCap: number;
  failed: number;
  note?: string;
}> {
  return requestJson('/v1/admin/emails/run-reminders', {
    method: 'POST',
  });
}

export async function adminDeleteUser(id: string): Promise<{ ok: boolean; id: string }> {
  return requestJson(`/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchPublicPaymentConfig(): Promise<PublicPaymentConfig> {
  return requestJson('/v1/payment/config');
}

export async function validatePaymentCoupon(code: string): Promise<{
  valid: boolean;
  code: string;
  discountPkr: number;
  finalAmountPkr: number;
}> {
  return requestJson('/v1/payment/validate-coupon', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function resubmitPaymentProof(payload: {
  email: string;
  password: string;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  screenshotDataUrl?: string;
  couponCode?: string;
  detectedAmountPkr?: number | null;
}): Promise<{ ok: boolean; message: string }> {
  return requestJson('/v1/payment/resubmit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitAuthenticatedPaymentProof(payload: {
  paymentMethod: PaymentMethod;
  transactionId?: string;
  screenshotDataUrl?: string;
  couponCode?: string;
  detectedAmountPkr?: number | null;
}): Promise<{ ok: boolean; alreadyApproved?: boolean; message: string }> {
  return requestJson('/v1/payment/submit-authenticated', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminPayments(): Promise<AdminPaymentsOverview> {
  return requestJson('/v1/admin/payments');
}

export async function updateAdminPaymentConfig(
  payload: PublicPaymentConfig
): Promise<{ ok: boolean; config: PublicPaymentConfig }> {
  return requestJson('/v1/admin/payment/settings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function approveAdminPayment(
  id: string
): Promise<{ ok: boolean; emailSent: boolean; message: string }> {
  return requestJson(`/v1/admin/payments/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
  });
}

export async function rejectAdminPayment(
  id: string,
  reason?: string
): Promise<{ ok: boolean; emailSent: boolean; message: string }> {
  return requestJson(`/v1/admin/payments/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}
