import crypto from 'crypto';
import { Difficulty, MCQItem } from './nsctData';

export interface CoreCourse2027 {
  number: number;
  id: string;
  name: string;
  sectionWeightPct: number;
  partAWeightPct: number;
}

export interface DomainCourse2027 {
  id: string;
  name: string;
}

export interface BsProgramme2027 {
  code: 'CS' | 'SE' | 'AI' | 'DS' | 'CY' | 'BI' | 'ISY' | 'MG' | 'IT' | 'CE';
  name: string;
  appendix: string;
  courses: [DomainCourse2027, DomainCourse2027, DomainCourse2027];
}

export const OFFICIAL_MOCK_DURATION_SECONDS = 120 * 60; // 2 hours
export const SECTION_1_WEIGHT = 0.75; // 75% Computing Core
export const SECTION_2_WEIGHT = 0.25; // 25% Selected Programme Domain Core

export const COMPUTING_CORE_2027: CoreCourse2027[] = [
  { number: 1, id: 'programming-fundamentals', name: 'Programming Fundamentals', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 2, id: 'object-oriented-programming', name: 'Object Oriented Programming', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 3, id: 'database-systems', name: 'Database Systems', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 4, id: 'data-structures', name: 'Data Structures', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 5, id: 'information-security', name: 'Information Security', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 6, id: 'artificial-intelligence', name: 'Artificial Intelligence', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 7, id: 'computer-networks', name: 'Computer Networks', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 8, id: 'software-engineering', name: 'Software Engineering', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 9, id: 'operating-systems', name: 'Operating Systems', sectionWeightPct: 10, partAWeightPct: 7.5 },
  { number: 10, id: 'analysis-of-algorithms', name: 'Analysis of Algorithms', sectionWeightPct: 10, partAWeightPct: 7.5 },
];

export const CORE_COURSE_IDS = new Set(COMPUTING_CORE_2027.map((c) => c.id));
export const CORE_COURSE_NAME_BY_ID = new Map(
  COMPUTING_CORE_2027.map((c) => [c.id, c.name])
);

export const BS_PROGRAMMES_2027: BsProgramme2027[] = [
  {
    code: 'CS',
    name: 'Computer Science',
    appendix: 'Appendix A',
    courses: [
      { id: 'cs-compiler-construction', name: 'Compiler Construction' },
      { id: 'cs-computer-architecture', name: 'Computer Architecture' },
      { id: 'cs-parallel-distributed-computing', name: 'Parallel and Distributed Computing' },
    ],
  },
  {
    code: 'SE',
    name: 'Software Engineering',
    appendix: 'Appendix B',
    courses: [
      { id: 'se-software-design-architecture', name: 'Software Design & Architecture' },
      { id: 'se-software-quality-engineering', name: 'Software Quality Engineering' },
      { id: 'se-software-project-management', name: 'Software Project Management' },
    ],
  },
  {
    code: 'AI',
    name: 'Artificial Intelligence',
    appendix: 'Appendix C',
    courses: [
      { id: 'ai-machine-learning', name: 'Machine Learning' },
      { id: 'ai-computer-vision', name: 'Computer Vision' },
      { id: 'ai-knowledge-representation-reasoning', name: 'Knowledge Representation and Reasoning' },
    ],
  },
  {
    code: 'DS',
    name: 'Data Science',
    appendix: 'Appendix D',
    courses: [
      { id: 'ds-data-warehousing-bi', name: 'Data Warehousing & Business Intelligence' },
      { id: 'ds-data-mining', name: 'Data Mining' },
      { id: 'ds-big-data-analytics', name: 'Big Data Analytics' },
    ],
  },
  {
    code: 'CY',
    name: 'Cyber Security',
    appendix: 'Appendix E',
    courses: [
      { id: 'cy-network-security', name: 'Network Security' },
      { id: 'cy-information-assurance', name: 'Information Assurance' },
      { id: 'cy-digital-forensics', name: 'Digital Forensics' },
    ],
  },
  {
    code: 'BI',
    name: 'Bioinformatics',
    appendix: 'Appendix F',
    courses: [
      { id: 'bi-bioinformatics-algorithms', name: 'Bioinformatics Algorithms' },
      { id: 'bi-computational-genomics', name: 'Computational Genomics' },
      { id: 'bi-computational-biology', name: 'Computational Biology' },
    ],
  },
  {
    code: 'ISY',
    name: 'Information Systems',
    appendix: 'Appendix G',
    courses: [
      { id: 'isy-enterprise-systems', name: 'Enterprise Systems' },
      { id: 'isy-business-process-engineering', name: 'Business Process Engineering' },
      { id: 'isy-it-audit-control', name: 'IT Audit and Control' },
    ],
  },
  {
    code: 'MG',
    name: 'Multimedia & Gaming',
    appendix: 'Appendix H',
    courses: [
      { id: 'mg-computer-graphics', name: 'Computer Graphics' },
      { id: 'mg-game-design-development', name: 'Game Design and Development' },
      { id: 'mg-computer-animation', name: 'Computer Animation' },
    ],
  },
  {
    code: 'IT',
    name: 'Information Technology',
    appendix: 'Appendix I',
    courses: [
      { id: 'it-system-network-administration', name: 'System & Network Administration' },
      { id: 'it-cloud-computing', name: 'Cloud Computing' },
      { id: 'it-it-infrastructure', name: 'IT Infrastructure' },
    ],
  },
  {
    code: 'CE',
    name: 'Computer Engineering',
    appendix: 'Appendix J',
    courses: [
      { id: 'ce-digital-logic-design', name: 'Digital Logic Design' },
      { id: 'ce-computer-architecture', name: 'Computer Architecture' },
      { id: 'ce-embedded-systems', name: 'Embedded Systems' },
    ],
  },
];

export function findProgrammeByCode(code: string): BsProgramme2027 | undefined {
  const upper = code.trim().toUpperCase();
  return BS_PROGRAMMES_2027.find((p) => p.code === upper);
}

export interface SnapshotQuestion {
  id: string;
  section: 'section1' | 'section2';
  areaId: string;
  courseId: string;
  courseName: string;
  topic: string;
  topicId?: string;
  difficulty: Difficulty;
  cognitiveLevel?: MCQItem['cognitiveLevel'];
  graduateAttribute?: MCQItem['graduateAttribute'];
  question: string;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface PublicExamQuestion {
  id: string;
  section: 'section1' | 'section2';
  areaId: string;
  courseId: string;
  courseName: string;
  topic: string;
  topicId?: string;
  difficulty: Difficulty;
  cognitiveLevel?: MCQItem['cognitiveLevel'];
  graduateAttribute?: MCQItem['graduateAttribute'];
  question: string;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
}

export function toPublicExamQuestion(q: SnapshotQuestion): PublicExamQuestion {
  return {
    id: q.id,
    section: q.section,
    areaId: q.areaId,
    courseId: q.courseId,
    courseName: q.courseName,
    topic: q.topic,
    ...(q.topicId ? { topicId: q.topicId } : {}),
    difficulty: q.difficulty,
    ...(q.cognitiveLevel ? { cognitiveLevel: q.cognitiveLevel } : {}),
    ...(q.graduateAttribute ? { graduateAttribute: q.graduateAttribute } : {}),
    question: q.question,
    options: q.options,
  };
}

function shuffleWithCrypto<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(mcq: MCQItem): {
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
} {
  const labels: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  const originalCorrectText =
    mcq.options.find((o) => o.label === mcq.correctLabel)?.text ?? '';
  const shuffledTexts = shuffleWithCrypto(mcq.options.map((o) => o.text));
  const options = labels.map((label, idx) => ({
    label,
    text: shuffledTexts[idx] ?? '',
  }));
  const newCorrect =
    options.find((o) => o.text === originalCorrectText)?.label ?? mcq.correctLabel;
  return { options, correctLabel: newCorrect };
}

export interface SelectionSummary {
  programme: BsProgramme2027;
  requestedCount: number;
  targetSection1: number;
  targetSection2: number;
  availableSection1: number;
  availableSection2: number;
  selectedSection1: number;
  selectedSection2: number;
  insufficientWarning: string | null;
  questions: SnapshotQuestion[];
}

export function selectMockExamQuestions(params: {
  allMcqs: MCQItem[];
  programme: BsProgramme2027;
  requestedCount: number;
  difficulty?: Difficulty | 'All';
  courseId?: string;
}): SelectionSummary {
  const { allMcqs, programme, requestedCount, difficulty = 'All', courseId } = params;
  const focusedCourseId = courseId && courseId !== 'all' ? courseId.trim() : undefined;

  const domainCourseIds = new Set(programme.courses.map((c) => c.id));
  const domainCourseNameById = new Map(programme.courses.map((c) => [c.id, c.name]));

  let targetSection1 = Math.round(requestedCount * SECTION_1_WEIGHT);
  let targetSection2 = Math.max(0, requestedCount - targetSection1);

  if (focusedCourseId) {
    if (CORE_COURSE_IDS.has(focusedCourseId)) {
      targetSection1 = requestedCount;
      targetSection2 = 0;
    } else if (domainCourseIds.has(focusedCourseId)) {
      targetSection1 = 0;
      targetSection2 = requestedCount;
    } else {
      targetSection1 = 0;
      targetSection2 = 0;
    }
  }

  const difficultyFiltered =
    difficulty && difficulty !== 'All'
      ? allMcqs.filter((q) => q.difficulty.toLowerCase() === difficulty.toLowerCase())
      : allMcqs;

  // Section I: Computing Core only (optionally filtered to a single core course)
  const section1Pool =
    targetSection1 > 0
      ? difficultyFiltered.filter(
          (q) =>
            q.courseId &&
            CORE_COURSE_IDS.has(q.courseId) &&
            (!focusedCourseId || q.courseId === focusedCourseId)
        )
      : [];

  // Section II: Selected Programme Domain Core only (optionally filtered to a single domain course)
  const section2Pool =
    targetSection2 > 0
      ? difficultyFiltered.filter(
          (q) =>
            q.courseId &&
            domainCourseIds.has(q.courseId) &&
            (!focusedCourseId || q.courseId === focusedCourseId)
        )
      : [];

  // Balanced selection across Section I core courses without duplicates
  const byCoreCourse = new Map<string, MCQItem[]>();
  for (const q of shuffleWithCrypto(section1Pool)) {
    const cid = q.courseId!;
    const list = byCoreCourse.get(cid) ?? [];
    list.push(q);
    byCoreCourse.set(cid, list);
  }

  const picked1: MCQItem[] = [];
  const usedIds = new Set<string>();
  const courseKeys = shuffleWithCrypto(Array.from(byCoreCourse.keys()));
  let madeProgress = true;
  while (picked1.length < targetSection1 && madeProgress) {
    madeProgress = false;
    for (const cid of courseKeys) {
      if (picked1.length >= targetSection1) break;
      const bucket = byCoreCourse.get(cid);
      if (bucket && bucket.length > 0) {
        const next = bucket.pop()!;
        if (!usedIds.has(next.id)) {
          usedIds.add(next.id);
          picked1.push(next);
          madeProgress = true;
        }
      }
    }
  }

  // Section II selection (balanced round-robin across selected programme's domain courses)
  const byDomainCourse = new Map<string, MCQItem[]>();
  for (const q of shuffleWithCrypto(section2Pool)) {
    const cid = q.courseId!;
    const list = byDomainCourse.get(cid) ?? [];
    list.push(q);
    byDomainCourse.set(cid, list);
  }
  const picked2: MCQItem[] = [];
  const domainKeys = shuffleWithCrypto(Array.from(byDomainCourse.keys()));
  let domainProgress = true;
  while (picked2.length < targetSection2 && domainProgress) {
    domainProgress = false;
    for (const cid of domainKeys) {
      if (picked2.length >= targetSection2) break;
      const bucket = byDomainCourse.get(cid);
      if (bucket && bucket.length > 0) {
        const next = bucket.pop()!;
        if (!usedIds.has(next.id)) {
          usedIds.add(next.id);
          picked2.push(next);
          domainProgress = true;
        }
      }
    }
  }

  const warnings: string[] = [];
  if (picked1.length < targetSection1) {
    warnings.push(
      `Section I (Computing Core) requires ${targetSection1} MCQs for a ${requestedCount}-question mock, but only ${section1Pool.length} mapped MCQs are currently available.`
    );
  }
  if (picked2.length < targetSection2) {
    warnings.push(
      `Section II (BS ${programme.name} Domain Core) requires ${targetSection2} MCQs, but only ${section2Pool.length} mapped Domain Core MCQs are currently available.`
    );
  }

  const snapshot1: SnapshotQuestion[] = picked1.map((q) => {
    const shuffled = shuffleQuestionOptions(q);
    return {
      id: q.id,
      section: 'section1',
      areaId: q.areaId,
      courseId: q.courseId!,
      courseName: CORE_COURSE_NAME_BY_ID.get(q.courseId!) || q.areaName,
      topic: q.topic,
      ...(q.topicId ? { topicId: q.topicId } : {}),
      difficulty: q.difficulty,
      ...(q.cognitiveLevel ? { cognitiveLevel: q.cognitiveLevel } : {}),
      ...(q.graduateAttribute ? { graduateAttribute: q.graduateAttribute } : {}),
      question: q.question,
      options: shuffled.options,
      correctLabel: shuffled.correctLabel,
      explanation: q.explanation,
    };
  });

  const snapshot2: SnapshotQuestion[] = picked2.map((q) => {
    const shuffled = shuffleQuestionOptions(q);
    return {
      id: q.id,
      section: 'section2',
      areaId: q.areaId,
      courseId: q.courseId!,
      courseName: domainCourseNameById.get(q.courseId!) || q.areaName,
      topic: q.topic,
      ...(q.topicId ? { topicId: q.topicId } : {}),
      difficulty: q.difficulty,
      ...(q.cognitiveLevel ? { cognitiveLevel: q.cognitiveLevel } : {}),
      ...(q.graduateAttribute ? { graduateAttribute: q.graduateAttribute } : {}),
      question: q.question,
      options: shuffled.options,
      correctLabel: shuffled.correctLabel,
      explanation: q.explanation,
    };
  });

  // Keep Section I followed by Section II (or shuffled within sections)
  const questions = [...snapshot1, ...snapshot2];

  return {
    programme,
    requestedCount,
    targetSection1,
    targetSection2,
    availableSection1: section1Pool.length,
    availableSection2: section2Pool.length,
    selectedSection1: snapshot1.length,
    selectedSection2: snapshot2.length,
    insufficientWarning: warnings.length > 0 ? warnings.join(' ') : null,
    questions,
  };
}

export function auditQuestionBankCoverage(allMcqs: MCQItem[]) {
  const coreCoverage = COMPUTING_CORE_2027.map((c) => {
    const matching = allMcqs.filter((q) => q.courseId === c.id);
    const topicMapped = matching.filter((q) => Boolean(q.topicId)).length;
    return {
      courseId: c.id,
      courseName: c.name,
      count: matching.length,
      topicMappedCount: topicMapped,
    };
  });

  const programmeCoverage = BS_PROGRAMMES_2027.map((p) => {
    const courses = p.courses.map((dc) => ({
      courseId: dc.id,
      courseName: dc.name,
      count: allMcqs.filter((q) => q.courseId === dc.id).length,
    }));
    return {
      code: p.code,
      name: p.name,
      totalDomainMcqs: courses.reduce((s, c) => s + c.count, 0),
      courses,
    };
  });

  const unmapped = allMcqs.filter((q) => !q.courseId || !q.topicId);
  return {
    totalMcqs: allMcqs.length,
    courseMappedCount: allMcqs.filter((q) => Boolean(q.courseId)).length,
    topicMappedCount: allMcqs.filter((q) => Boolean(q.topicId)).length,
    unmappedCount: unmapped.length,
    unmappedSample: unmapped.slice(0, 25).map((q) => ({
      id: q.id,
      areaId: q.areaId,
      topic: q.topic,
      courseId: q.courseId ?? null,
      topicId: q.topicId ?? null,
    })),
    coreCoverage,
    programmeCoverage,
  };
}
