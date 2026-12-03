'use client';

export interface LearnProgressState {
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
}

const EMPTY_STATE: LearnProgressState = {
  completedLessons: [],
  inProgressLessons: [],
  bookmarkedLessons: [],
};

function getStorageKey(userId?: string | null): string {
  return `nsctprep_learn_progress_${userId || 'guest'}`;
}

export function readLearnProgress(userId?: string | null): LearnProgressState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<LearnProgressState>;
    return {
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      inProgressLessons: Array.isArray(parsed.inProgressLessons) ? parsed.inProgressLessons : [],
      bookmarkedLessons: Array.isArray(parsed.bookmarkedLessons) ? parsed.bookmarkedLessons : [],
      lastVisited: parsed.lastVisited,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeLearnProgress(userId: string | null | undefined, state: LearnProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function makeLessonKey(courseId: string, topicSlug: string): string {
  return `${courseId}/${topicSlug}`;
}

export function recordLessonVisit(
  userId: string | null | undefined,
  meta: {
    courseId: string;
    courseName: string;
    topicSlug: string;
    topicTitle: string;
  }
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(meta.courseId, meta.topicSlug);
  const inProgress = current.completedLessons.includes(key)
    ? current.inProgressLessons.filter((k) => k !== key)
    : Array.from(new Set([...current.inProgressLessons, key]));

  const next: LearnProgressState = {
    ...current,
    inProgressLessons: inProgress,
    lastVisited: {
      ...meta,
      visitedAt: new Date().toISOString(),
    },
  };
  writeLearnProgress(userId, next);
  return next;
}

export function toggleLessonCompleted(
  userId: string | null | undefined,
  courseId: string,
  topicSlug: string
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(courseId, topicSlug);
  const isCompleted = current.completedLessons.includes(key);

  const completedLessons = isCompleted
    ? current.completedLessons.filter((k) => k !== key)
    : [...current.completedLessons, key];

  const inProgressLessons = isCompleted
    ? Array.from(new Set([...current.inProgressLessons, key]))
    : current.inProgressLessons.filter((k) => k !== key);

  const next: LearnProgressState = {
    ...current,
    completedLessons,
    inProgressLessons,
  };
  writeLearnProgress(userId, next);
  return next;
}

export function toggleLessonBookmark(
  userId: string | null | undefined,
  courseId: string,
  topicSlug: string
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(courseId, topicSlug);
  const isBookmarked = current.bookmarkedLessons.includes(key);

  const bookmarkedLessons = isBookmarked
    ? current.bookmarkedLessons.filter((k) => k !== key)
    : [...current.bookmarkedLessons, key];

  const next: LearnProgressState = {
    ...current,
    bookmarkedLessons,
  };
  writeLearnProgress(userId, next);
  return next;
}
