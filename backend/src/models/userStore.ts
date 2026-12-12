import { PartBAIFeedback } from '../services/promptAssessmentService';
import { SnapshotQuestion } from './nsct2027';
import { UserRole } from '../utils/security';

export type PaymentMethod = 'jazzcash' | 'easypaisa' | 'bank';
export type PaymentStatus = 'approved' | 'pending' | 'rejected';

export interface PaymentAccountItem {
  id: string;
  provider: PaymentMethod;
  bankName?: string;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
}

export interface PaymentCoupon {
  id: string;
  code: string;
  discountPkr: number;
  isActive: boolean;
}

export interface PaymentConfigDoc {
  paymentRequired: boolean;
  feeAmountPkr: number;
  jazzCashNumber: string;
  jazzCashTitle: string;
  easyPaisaNumber: string;
  easyPaisaTitle: string;
  accounts?: PaymentAccountItem[];
  coupons?: PaymentCoupon[];
  instructions: string;
}

export interface PaymentRequestRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  university: string;
  semester: string;
  method: PaymentMethod;
  amountPkr: number;
  couponCode?: string | null;
  discountPkr?: number;
  detectedAmountPkr?: number | null;
  transactionId: string;
  screenshotDataUrl?: string | null;
  screenshotHash?: string | null;
  status: PaymentStatus;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfigDoc = {
  paymentRequired: false,
  feeAmountPkr: 500,
  jazzCashNumber: '',
  jazzCashTitle: '',
  easyPaisaNumber: '',
  easyPaisaTitle: '',
  instructions:
    'Send the registration fee to JazzCash or EasyPaisa, then click "Yes, I Have Paid" and upload your payment screenshot or Transaction ID (TID).',
};

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  semester: string;
  university: string;
  role: UserRole;
  passwordHash: string;
  isVerified?: boolean;
  paymentStatus?: PaymentStatus;
  otpCode?: string | null;
  otpExpiresAt?: number | null;
  otpSendCount?: number;
  failedLoginAttempts: number;
  lockedUntil: number | null;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  semester: string;
  university: string;
  role: UserRole;
  paymentStatus?: PaymentStatus;
  createdAt: string;
}

export interface AttemptRecord {
  id: string;
  userId: string;
  mode: 'practice' | 'mock';
  areaId: string;
  score: number;
  wrongCount: number;
  total: number;
  accuracy: number;
  durationSeconds: number;
  avgSecondsPerQuestion: number;
  competitionScore: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  university: string;
  semester: string;
  mode: 'practice' | 'mock';
  areaId: string;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  accuracy: number;
  durationSeconds: number;
  avgSecondsPerQuestion: number;
  competitionScore: number;
  updatedAt: string;
}

export interface AreaStats {
  answered: number;
  correct: number;
  topicsMastered: number;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  content: string;
  author: string;
  isPublished: boolean;
  createdAt: string;
}

export interface PolicySection {
  heading: string;
  body: string;
}

export interface SitePageDoc {
  slug: string;
  title: string;
  subtitle: string;
  sections: PolicySection[];
  updatedAt: string;
}

export interface LearningLastVisited {
  courseId: string;
  courseName: string;
  topicSlug: string;
  topicTitle: string;
  visitedAt: string;
}

export interface LearningProgressRecord {
  completedLessons: string[];
  inProgressLessons: string[];
  bookmarkedLessons: string[];
  lastVisited?: LearningLastVisited;
  updatedAt: string;
}

export type MockAttemptStatus = 'in_progress' | 'submitted' | 'expired';

export interface MockSectionBreakdown {
  section: 'section1' | 'section2';
  label: string;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  percentage: number;
}

export interface MockCourseBreakdown {
  courseId: string;
  courseName: string;
  section: 'section1' | 'section2';
  total: number;
  attempted: number;
  correct: number;
  percentage: number;
}

export interface MockTopicBreakdown {
  topic: string;
  topicId?: string;
  courseId: string;
  courseName: string;
  total: number;
  correct: number;
  percentage: number;
}

export interface MockQuestionResult {
  id: string;
  section: 'section1' | 'section2';
  courseId: string;
  courseName: string;
  topic: string;
  topicId?: string;
  difficulty: string;
  question: string;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  selectedLabel: 'A' | 'B' | 'C' | 'D' | null;
  correctLabel: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  explanation: string;
}

export interface MockResultAnalysis {
  disclaimer: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentageScore: number;
  timeTakenSeconds: number;
  section1: MockSectionBreakdown;
  section2: MockSectionBreakdown;
  courseBreakdown: MockCourseBreakdown[];
  topicBreakdown: MockTopicBreakdown[];
  weakAreas: MockCourseBreakdown[];
  questionResults: MockQuestionResult[];
}

export interface MockExamAttemptRecord {
  id: string;
  userId: string;
  programmeCode: string;
  programmeName: string;
  configLabel: string;
  targetQuestions: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  status: MockAttemptStatus;
  questions: SnapshotQuestion[];
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  markedForReview: string[];
  score: number | null;
  totalQuestions: number;
  percentage: number | null;
  analysis?: MockResultAnalysis;
}

export type PartBAttemptStatus = 'draft' | 'submitted';

export interface PartBAttemptRecord {
  id: string;
  userId: string;
  scenarioId: string;
  scenarioTitle: string;
  theme: string;
  responseText: string;
  wordCount: number;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  timeTakenSeconds: number;
  status: PartBAttemptStatus;
  aiStatus: 'evaluated' | 'ai_unavailable' | 'not_requested';
  aiMessage?: string;
  estimatedScore: number | null;
  feedback?: PartBAIFeedback;
}

export interface StudyPlannerTask {
  id: string;
  title: string;
  category: 'learning' | 'mock' | 'part-b' | 'revision';
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface StudyPlannerRecord {
  dailyGoalMinutes: number;
  weeklyLessonTarget: number;
  weeklyMockTarget: number;
  tasks: StudyPlannerTask[];
  updatedAt: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: 'learning' | 'part-a' | 'part-b' | 'planner' | 'consistency';
  unlocked: boolean;
  unlockedAt: string | null;
  progressCurrent: number;
  progressTarget: number;
}

export function buildDefaultSeedBlogs(): BlogPost[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'blog-seed-what-is-nsct',
      slug: 'what-is-hec-nsct-test-why-important-pakistan',
      title: 'What is the HEC NSCT Test? Why It Matters for CS, SE & IT Students in Pakistan',
      excerpt:
        'A complete guide for Pakistani computing students on what the HEC National Skill Competency Test (NSCT) is, who needs it, and how it shapes your career and degree readiness.',
      category: 'HEC NSCT Guide',
      readTime: '6 min read',
      content:
        'The HEC National Skill Competency Test (NSCT) is a standardized national assessment introduced by the Higher Education Commission (HEC) of Pakistan for undergraduate Computing students—including BS Computer Science (BS CS), BS Software Engineering (BS SE), BS Information Technology (BS IT), Data Science, and Artificial Intelligence.\n\nWhy is HEC NSCT Important?\n1. Standardized National Benchmark: Employers and tech companies across Pakistan often struggle to compare graduates from different universities. NSCT provides a single, verified competency score across 10 core computing domains.\n2. Industry & Scholarship Readiness: Strong NSCT performance signals solid fundamentals in Algorithms, Programming, Data Structures, Databases, OS, Networks, and Security.\n3. Early Gap Detection: Preparing for the 149 official NSCT topics helps you identify weak areas before final-year interviews and technical assessments.\n\nExam Format at a Glance:\n- Total Questions: 100 Multiple-Choice Questions (MCQs)\n- Total Duration: 120 Minutes (72 seconds per question)\n- Core Weightage: Problem Solving & Algorithms (20%), Programming Fundamentals (15%), Data Structures (12%), Database Systems (12%), Software Engineering (10%), Operating Systems (8%), Computer Networks (8%), OOP (6%), Information Security & Web (5%), and Discrete Math (4%).\n\nStart practicing subject-wise MCQs on nsctpreparation to build real speed and accuracy before test day.',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-rules-miss-test',
      slug: 'hec-nsct-rules-eligibility-what-if-you-dont-take-test',
      title: 'HEC NSCT Rules, Eligibility & What Happens If You Don’t Take or Fail the Test?',
      excerpt:
        'Understand HEC NSCT registration rules, semester eligibility, exam-day conduct, and the real academic or career impact if you skip or score low on the test.',
      category: 'HEC Rules & Policy',
      readTime: '5 min read',
      content:
        'Many 7th and 8th semester students across NUST, FAST, COMSATS, UET, PUCIT, and other HEC-recognized universities ask: "Is HEC NSCT mandatory, and what happens if I do not take it?"\n\nWho is Eligible?\nStudents enrolled in HEC-recognized BS Computing programs (CS, SE, IT, AI, DS, Cyber Security) typically appear in their 7th or 8th semester when nominated or registered through their university or HEC portal.\n\nWhat Happens If You Miss or Skip the Test?\n- University & Degree Policies: Depending on your university’s adoption of HEC NSCT guidelines, skipping a scheduled competency assessment can delay clearance, transcript competency endorsement, or require you to appear in the next cycle.\n- Missed Career Signal: Even where a degree is not withheld, graduating without a competitive NSCT score means missing an official national benchmark that Pakistani tech recruiters and graduate programs increasingly value.\n- Retake & Preparation: If you score low or miss a cycle, you should review your weak subject areas—especially the top 4 areas making up 59% of the exam—and re-attempt in the next available window.\n\nKey Exam-Day Rules:\n- Strict 120-minute time limit for 100 MCQs with no extra time.\n- Zero external devices, notes, or unauthorized tabs during proctored sessions.\n- Manage your pace at roughly 60–72 seconds per MCQ so difficult questions do not eat into easy marks.\n\nUse Weighted Mock Mode on nsctpreparation to simulate real exam rules before your official test date.',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-1',
      slug: 'how-to-score-85-plus-in-hec-nsct',
      title: 'How to Score 85%+ in the HEC NSCT Paper (2026 Strategy)',
      excerpt:
        'Focus on the top 4 weighted areas representing 59% of the paper and calibrate your 72-second per-question pace.',
      category: 'Exam Strategy',
      readTime: '5 min read',
      content:
        'The HEC National Skill Competency Test allocates 100 MCQs across 10 core computing areas in 120 minutes.\n\nStart by mastering Problem Solving & Algorithms (20%), Programming Fundamentals (15%), Data Structures (12%), and Database Systems (12%). Together, these four areas make up 59% of your total score.\n\nUse untimed Study Mode until your area accuracy stays above 80%, then switch to Weighted Timed Mocks to build speed without sacrificing accuracy.',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-2',
      slug: 'big-o-time-complexity-quick-reference',
      title: 'Big-O & Data Structure Lookup Cheat Sheet for HEC NSCT',
      excerpt:
        'Compare Hash Set O(1), Binary Search O(log n), and Merge Sort O(n log n) before test day.',
      category: 'Data Structures',
      readTime: '4 min read',
      content:
        'Membership checks are a recurring topic in HEC NSCT Data Structures MCQs.\n\nA Hash Set provides O(1) average-time lookup and insertion. A balanced BST or Sorted Array using Binary Search runs in O(log n). Unsorted arrays, singly linked lists, and stacks require O(n) linear scanning.\n\nFor sorting, Merge Sort guarantees O(n log n) worst-case stability, whereas Quick Sort is O(n log n) average and in-place but unstable.',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-3',
      slug: 'sql-normalization-acid-transactions-guide',
      title: 'Database Normalization & ACID Transactions Explained for HEC NSCT',
      excerpt:
        'Eliminate partial and transitive dependencies from 1NF to BCNF and avoid dirty reads.',
      category: 'Databases',
      readTime: '6 min read',
      content:
        'Database Systems carries 12% of the HEC NSCT paper, with frequent questions on normal forms and SQL query evaluation order.\n\nRemember: SQL evaluates FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY. WHERE filters individual rows before grouping, whereas HAVING filters grouped aggregates.\n\nIn normalization, 2NF removes partial dependencies on composite keys, and 3NF removes transitive dependencies between non-key attributes.',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-os-guide',
      slug: 'hec-nsct-operating-systems-deadlocks-scheduling-notes',
      title: 'Operating Systems for HEC NSCT: CPU Scheduling, Deadlocks & Page Replacement',
      excerpt:
        'Master Coffman deadlock conditions, Round Robin vs SJF scheduling, and Belady’s anomaly in FIFO page replacement for the 8% OS section.',
      category: 'Operating Systems',
      readTime: '6 min read',
      content:
        'Operating Systems accounts for 8% of the HEC National Skill Competency Test (NSCT) across 14 official topics.\n\n1. Four Coffman Deadlock Conditions:\nA deadlock occurs only if all four hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Breaking any single condition prevents deadlock.\n\n2. CPU Scheduling:\n- Shortest Job First (SJF) minimizes average waiting time but can cause starvation.\n- Round Robin uses a fixed time quantum and guarantees fairness in time-sharing systems.\n\n3. Virtual Memory & Belady’s Anomaly:\nFIFO page replacement can suffer from Belady’s Anomaly (more frames causing more page faults), whereas LRU and Optimal never do.\n\nReference: HEC Pakistan Computing Curriculum & NSCT OS Blueprint (https://nsctpreparation.com/practice/operating-systems)\n\nTags: #HECNSCT #OperatingSystems #Deadlocks #CPUScheduling #CSPakistan #nsctpreparation',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-networks-guide',
      slug: 'hec-nsct-computer-networks-osi-tcp-subnetting-guide',
      title: 'Computer Networks & IPv4 Subnetting Cheat Sheet for HEC NSCT',
      excerpt:
        'Quickly calculate /24, /26, and /28 usable hosts, memorize the TCP 3-way handshake, and map OSI 7 layers for the 8% Networks section.',
      category: 'Computer Networks',
      readTime: '5 min read',
      content:
        'Computer Networks carries 8% weight in the HEC NSCT exam, with repeated questions on IPv4 subnetting, TCP/UDP, and OSI layers.\n\n1. IPv4 Subnetting Formula:\nUsable Hosts = 2^(32 - CIDR) - 2. For example, a /26 subnet leaves 6 host bits: 2^6 - 2 = 62 usable hosts.\n\n2. TCP 3-Way Handshake:\nClient sends SYN -> Server replies SYN-ACK -> Client sends ACK. TCP is connection-oriented and reliable; UDP is connectionless and low-latency.\n\n3. OSI 7-Layer Mnemonic:\nPhysical -> Data Link (MAC/Switch) -> Network (IP/Router) -> Transport (TCP/UDP) -> Session -> Presentation -> Application (HTTP/DNS).\n\nReference: HEC NSCT Computer Networks Syllabus (https://nsctpreparation.com/practice/computer-networks)\n\nTags: #HECNSCT #ComputerNetworks #IPv4Subnetting #TCPHandshake #OSILayers #ITPakistan',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-oop-se-guide',
      slug: 'hec-nsct-oop-solid-principles-software-engineering-guide',
      title: 'OOP, SOLID Principles & Software Testing Guide for HEC NSCT',
      excerpt:
        'Combine Object-Oriented Programming (6%) and Software Engineering (10%) with clear examples of SOLID, high cohesion, low coupling, and boundary value testing.',
      category: 'OOP & Software Eng.',
      readTime: '6 min read',
      content:
        'Together, Software Engineering (10%) and Object-Oriented Programming (6%) represent 16% of the HEC NSCT paper.\n\n1. SOLID Principles:\n- Single Responsibility: One class, one reason to change.\n- Open/Closed: Open for extension, closed for modification.\n- Liskov Substitution: Subtypes must be substitutable for base types.\n- Interface Segregation & Dependency Inversion: Depend on abstractions, not concrete implementations.\n\n2. Cohesion vs Coupling:\nAlways aim for High Cohesion (focused modules) and Low Coupling (minimal inter-module dependency).\n\n3. Black-Box Testing:\nBoundary Value Analysis tests edges (e.g., for 1–100 inclusive, test 0, 1, 100, 101).\n\nReference: HEC NSCT OOP & SE Guides (https://nsctpreparation.com/practice/oop)\n\nTags: #HECNSCT #OOP #SOLIDPrinciples #SoftwareEngineering #BSCS #PakistanTech',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-2027-new-vs-old',
      slug: 'hec-nsct-2027-new-pattern-vs-old-pattern-part-a-part-b',
      title: 'HEC NSCT 2027 New Pattern vs Old Pattern (Part A 75/25 & Part B Prompt Writing)',
      excerpt:
        'See everything that changed in HEC NSCT 2027: 75% Computing Core + 25% BS Domain Core across 10 programmes plus the new 30-minute Part B Prompt Writing section.',
      category: 'NSCT 2027 Blueprint',
      readTime: '6 min read',
      content:
        'Many older websites still show the outdated NSCT weightage. Under the official HEC NSCT 2027 Framework, the test spans 2 hours 30 minutes across two parts:\n\n1. Part A (2 Hours, No Negative Marking):\n- Section I (75%): 10 equal-weight Computing Core courses (Programming Fundamentals, OOP, Database Systems, Data Structures, Algorithms, Operating Systems, Computer Networks, Software Engineering, Information Security, Artificial Intelligence).\n- Section II (25%): 3 Domain Core courses specific to your BS degree (CS, SE, AI, DS, Cyber Security, IT, CE, Bioinformatics, ISY, Multimedia & Gaming).\n\n2. Part B (30 Minutes, 100 Marks):\n- Scenario-based Technical Prompt Writing (300–600 words) graded on C1–C5 criteria.\n\nPractice the updated 2027 format free at https://nsctpreparation.com/mock-test and https://nsctpreparation.com/prompt-practice.\n\nTags: #HECNSCT2027 #NSCTNewPattern #PartBPromptWriting #BSCS #Pakistan',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-hec-it-vs-nsct-vs-hat',
      slug: 'hec-it-test-vs-hec-nsct-vs-hat-i-complete-comparison-pakistan',
      title: 'HEC IT Test vs HEC NSCT 2027 vs HAT-I — Complete Comparison for Pakistani Students',
      excerpt:
        'Confused between HEC NSCT, HEC HAT-I, and USAT-CS? Compare eligibility, syllabus, negative marking, and preparation strategy for Pakistani computing students.',
      category: 'Exam Comparison',
      readTime: '5 min read',
      content:
        'Pakistani computing students frequently search for "HEC IT test" when looking for three different HEC assessments:\n\n1. HEC NSCT 2027 (National Skill Competency Test):\n- For: 7th & 8th semester BS Computing students.\n- Syllabus: Part A (75% Computing Core + 25% BS Domain Core) + Part B Prompt Writing (C1–C5).\n\n2. HEC HAT-I (Higher Education Aptitude Test):\n- For: MS/MPhil & scholarship applicants.\n- Syllabus: 40% Quantitative, 30% Verbal, 30% Analytical Reasoning.\n\n3. HEC USAT-CS:\n- For: Undergraduate BS CS admission.\n\nIf you are in your 7th or 8th semester at FAST, NUST, COMSATS, UET, PU, GCUF, BZU, or VU, start your free NSCT 2027 prep at https://nsctpreparation.com/exam-guide.\n\nTags: #HECITTest #HECNSCT #HECHAT #USATCS #PakistanUniversities',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-part-b-prompt-examples',
      slug: 'nsct-part-b-prompt-writing-examples-c1-c5-rubric-300-600-words',
      title: 'NSCT Part B Prompt Writing Examples (300–600 Words) & C1–C5 Rubric Guide',
      excerpt:
        'Master HEC NSCT 2027 Part B Prompt Writing in 30 minutes: learn the exact C1–C5 100-mark rubric, common mistakes to avoid, and a high-scoring prompt template.',
      category: 'Part B Prompt Writing',
      readTime: '7 min read',
      content:
        'Part B is the biggest differentiator in HEC NSCT 2027. You get 30 minutes to write a structured 300–600 word technical prompt for an engineering scenario.\n\nC1–C5 Scoring Rubric (100 Marks):\n- C1 (25 Marks): Problem Framing & System Decomposition.\n- C2 (25 Marks): Contextual & Stakeholder Reasoning.\n- C3 (20 Marks): Constraints, Boundaries & Risk Awareness.\n- C4 (20 Marks): Verification, Metrics & Acceptance Criteria.\n- C5 (10 Marks): Prompt Craft & Structured Output Format.\n\nPro Tip: Never copy-paste the scenario description as padding. Always specify Role, Context, Decomposed Tasks, Hard Constraints, Failure Modes, and Output Schema.\n\nTry the live Part B Prompt Writing Studio with instant C1–C5 scoring at https://nsctpreparation.com/prompt-practice.\n\nTags: #NSCTPartB #PromptWriting #C1C5Rubric #HECNSCT2027',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'blog-seed-home-poster-2027',
      slug: 'hec-nsct-2027-official-notice-poster-complete-guide-pakistan',
      title: 'HEC NSCT 2027 Official Notice & Preparation Poster — Eligibility, Pattern & Registration',
      excerpt:
        'Complete breakdown of the HEC NSCT 2027 official notice for 7th & 8th semester BS Computing students in Pakistan: Part A 75/25 split, Part B Prompt Writing (C1–C5), and 112+ test centers.',
      category: 'Official Notice 2027',
      readTime: '6 min read',
      content:
        'The Higher Education Commission (HEC) Pakistan National Skill Competency Test (NSCT 2027) is the national benchmark assessment for 7th and 8th semester BS Computing students across Pakistan.\n\n1. Who Must Appear (Eligibility):\nFinal-year students enrolled in BS CS, BS SE, BS AI, BS Data Science, BS Cyber Security, BS IT, BS Computer Engineering, BS Bioinformatics, BS Information Systems, and BS Multimedia & Gaming.\n\n2. Official 2027 Paper Structure (2 Hours 30 Minutes):\n- Part A (2 Hours, No Negative Marking): 75% Computing Core (10 equal-weight courses) + 25% BS Programme Domain Core (3 courses).\n- Part B (30 Minutes, 100 Marks): Technical AI Prompt Writing (300–600 words) graded on C1–C5 criteria.\n\n3. Key Preparation Links:\n- Attempt Timed Part A CBT Mock Exams: https://nsctpreparation.com/mock-test\n- Practice Part B Prompt Writing (C1–C5): https://nsctpreparation.com/prompt-practice\n- Study All 10 Computing Core Courses: https://nsctpreparation.com/learn\n- Check Official 2027 Syllabus & Weights: https://nsctpreparation.com/syllabus\n\nTags: #HECNSCT2027 #NSCTNotice #NSCTPoster #PakistanComputing #VirtualUniversityCBT',
      author: 'nsctpreparation Editorial',
      isPublished: true,
      createdAt: now,
    },
  ];
}

export function buildDefaultPrivacyPage(): SitePageDoc {
  return {
    slug: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Independent Study Platform',
        body: 'nsctpreparation is an independent study site built to help candidates prepare for the HEC National Skill Competency Test (NSCT). It is not affiliated with, endorsed by, or operated by the Higher Education Commission (HEC).',
      },
      {
        heading: '2. Information We Store',
        body: 'When you create an account or complete practice sessions, we store your name, email address, university, semester, and MCQ attempt history solely to compute topic coverage across the 10 NSCT areas and render your progress dashboard and competition rankings.',
      },
      {
        heading: '3. Cookies & Session Security',
        body: 'Signed HttpOnly session cookies and lightweight tokens are used strictly for authentication and keeping your study progress protected.',
      },
      {
        heading: '4. Questions or Data Requests',
        body: 'You can request removal of your study account or report content issues anytime via our Contact page.',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function calculateCompetitionScore(
  correct: number,
  wrong: number,
  durationSeconds: number
): { avgSecondsPerQuestion: number; competitionScore: number } {
  const total = correct + wrong;
  const avgSecondsPerQuestion =
    total > 0 ? Number((durationSeconds / total).toFixed(1)) : 0;
  const speedBonusPerCorrect =
    total > 0 && avgSecondsPerQuestion <= 60
      ? Math.max(0, Math.round(45 - avgSecondsPerQuestion * 0.75))
      : 0;
  const rawScore =
    correct * 100 + correct * speedBonusPerCorrect - wrong * 35;

  return {
    avgSecondsPerQuestion,
    competitionScore: Math.max(0, rawScore),
  };
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    semester: user.semester,
    university: user.university,
    role: user.role,
    paymentStatus: user.paymentStatus ?? 'approved',
    createdAt: user.createdAt,
  };
}
