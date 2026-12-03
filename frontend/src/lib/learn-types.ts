export interface LessonDefinition {
  term: string;
  meaning: string;
}

export interface LessonContent {
  slug: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  learningObjectives: string[];
  definitions: LessonDefinition[];
  explanation: string[];
  realLifeExample: string;
  visualConcept?: {
    title: string;
    diagram: string;
    caption: string;
  };
  codeExample?: {
    language: string;
    title: string;
    code: string;
    outputNote: string;
  };
  importantPoints: string[];
  relatedTopics: { label: string; courseId: string; slug: string }[];
}

export interface LearningCourseMeta {
  courseId: string;
  overview: string;
  lessons: LessonContent[];
  plannedTopics: string[];
}
