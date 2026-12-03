import {
  BS_PROGRAMMES_2027,
  BsProgramme2027,
  COMPUTING_CORE_2027,
  CoreCourse2027,
} from './nsct-2027-data';
import { CORE_LESSONS_PART_1 } from './learn-lessons-core-1';
import { CORE_LESSONS_PART_2 } from './learn-lessons-core-2';
import { LearningCourseMeta, LessonContent } from './learn-types';

export type { LessonContent, LearningCourseMeta } from './learn-types';

export interface FullLearningCourse extends CoreCourse2027 {
  overview: string;
  lessons: LessonContent[];
  plannedTopics: string[];
}

const ALL_META: Record<string, LearningCourseMeta> = {
  ...CORE_LESSONS_PART_1,
  ...CORE_LESSONS_PART_2,
};

export const LEARNING_COURSES: FullLearningCourse[] = COMPUTING_CORE_2027.map(
  (course) => {
    const meta = ALL_META[course.id];
    return {
      ...course,
      overview: meta?.overview || course.outline,
      lessons: meta?.lessons || [],
      plannedTopics: meta?.plannedTopics || [],
    };
  }
);

export function getLearningCourseById(
  courseId: string
): FullLearningCourse | undefined {
  return LEARNING_COURSES.find((c) => c.id === courseId);
}

export function getLessonBySlugs(
  courseId: string,
  topicSlug: string
): {
  course: FullLearningCourse;
  lesson: LessonContent;
  prevLesson: LessonContent | null;
  nextLesson: LessonContent | null;
} | null {
  const course = getLearningCourseById(courseId);
  if (!course) return null;
  const idx = course.lessons.findIndex((l) => l.slug === topicSlug);
  if (idx === -1) return null;
  return {
    course,
    lesson: course.lessons[idx],
    prevLesson: idx > 0 ? course.lessons[idx - 1] : null,
    nextLesson: idx < course.lessons.length - 1 ? course.lessons[idx + 1] : null,
  };
}

export function getAllLessonParams(): { courseId: string; topicSlug: string }[] {
  const params: { courseId: string; topicSlug: string }[] = [];
  for (const course of LEARNING_COURSES) {
    for (const lesson of course.lessons) {
      params.push({ courseId: course.id, topicSlug: lesson.slug });
    }
  }
  return params;
}

export function getProgrammeBySlug(slug: string): BsProgramme2027 | undefined {
  const normalized = slug.trim().toLowerCase();
  return BS_PROGRAMMES_2027.find((p) => p.code.toLowerCase() === normalized);
}
