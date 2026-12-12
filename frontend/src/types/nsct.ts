export type Difficulty = 'Easy' | 'Moderate' | 'Difficult';
export type UserRole = 'student' | 'admin';
export type AdPlacement =
  | 'top-banner'
  | 'practice-inline'
  | 'footer-spotlight'
  | 'popup-interstitial';
export type AdTheme = 'lime' | 'dark' | 'cream';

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

export interface AdsterraConfig {
  adsEnabled: boolean;
  ads: AdsterraAdUnit[];
  updatedAt: string;
}

export interface SubjectArea {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  weight: number;
  topicCount: number;
  mcqCount: number;
  liveMcqCount?: number;
  description: string;
  topics: string[];
}

export interface MCQOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface MCQItem {
  id: string;
  areaId: string;
  areaName: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  options: MCQOption[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  courseId?: string;
  topicId?: string;
  cognitiveLevel?: 'Understand' | 'Apply' | 'Analyze' | 'Evaluate';
  graduateAttribute?: 'GA2' | 'GA3' | 'GA4' | 'GA5';
}

export interface AdItem {
  id: string;
  title: string;
  description: string;
  ctaText: string;
  targetUrl: string;
  badge: string;
  placement: AdPlacement;
  theme: AdTheme;
  isActive: boolean;
  createdAt: string;
}

export interface AttemptRecord {
  id: string;
  userId?: string;
  mode: 'practice' | 'mock';
  areaId: string;
  score: number;
  wrongCount?: number;
  total: number;
  accuracy: number;
  durationSeconds: number;
  avgSecondsPerQuestion?: number;
  competitionScore?: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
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

export interface RankingsResponse {
  scoringRule: string;
  totalCompetitors: number;
  toppers: LeaderboardEntry[];
  myRank: number | null;
  myEntry: LeaderboardEntry | null;
}

export interface DashboardAreaStats {
  id: string;
  name: string;
  shortName: string;
  weight: number;
  topicCount: number;
  topicsMastered: number;
  mcqCount: number;
  targetMcqs?: number;
  availableMcqs?: number;
  answered: number;
  correct: number;
  accuracy: number;
  progressPercent?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  semester: string;
  university: string;
  role: UserRole;
  paymentStatus?: 'approved' | 'pending' | 'rejected';
  createdAt: string;
  rank?: number | null;
  bestScore?: number | null;
}

export interface DashboardData {
  user?: UserProfile;
  myRank?: number | null;
  myBestScore?: number | null;
  summary: {
    totalMcqs: number;
    totalTopics: number;
    totalAnswered: number;
    totalCorrect: number;
    overallAccuracy: number;
    topicsMastered: number;
    streakDays: number;
  };
  areas: DashboardAreaStats[];
  recentAttempts: AttemptRecord[];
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

export interface AdminOverviewData {
  totalUsers: number;
  users: UserProfile[];
  totalCategories: number;
  categories: SubjectArea[];
  totalMcqs: number;
  mcqs: MCQItem[];
  totalAds: number;
  ads: AdItem[];
  totalRanked?: number;
  rankings: LeaderboardEntry[];
  totalBlogs?: number;
  blogs?: BlogPost[];
  privacyPage?: SitePageDoc;
  totalContacts: number;
  contacts: {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }[];
}

export interface MockExamPublicQuestion {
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
  options: MCQOption[];
}

export interface MockExamActiveAttempt {
  id: string;
  programmeCode: string;
  programmeName: string;
  configLabel: string;
  targetQuestions: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  status: 'in_progress' | 'submitted' | 'expired';
  questions: MockExamPublicQuestion[];
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  markedForReview: string[];
  totalQuestions: number;
}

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
  options: MCQOption[];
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

export interface MockAttemptResult {
  id: string;
  programmeCode: string;
  programmeName: string;
  configLabel: string;
  status: 'in_progress' | 'submitted' | 'expired';
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  totalQuestions: number;
  percentage: number | null;
  analysis?: MockResultAnalysis;
}

export interface MockExamAvailability {
  programme: {
    code: string;
    name: string;
    appendix: string;
    courses: { id?: string; name: string }[];
  };
  requestedCount: number;
  targetSection1: number;
  targetSection2: number;
  availableSection1: number;
  availableSection2: number;
  selectedSection1: number;
  selectedSection2: number;
  totalSelectable: number;
  insufficientWarning: string | null;
}

export interface MockHistoryResponse {
  summary: {
    totalAttempts: number;
    bestScore: number | null;
    latestScore: number | null;
    averageScore: number | null;
    improvement: number | null;
    weakCourses: {
      courseId: string;
      courseName: string;
      total: number;
      correct: number;
      percentage: number;
    }[];
  };
  attempts: {
    id: string;
    programmeCode: string;
    programmeName: string;
    configLabel: string;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    score: number | null;
    totalQuestions: number;
    percentage: number | null;
    timeTakenSeconds: number;
    section1Percentage: number;
    section2Percentage: number;
  }[];
}

export interface PartBCriterion {
  code: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  name: string;
  ga: string;
  marks: number;
  focus: string;
}

export interface PartBScenario {
  id: string;
  title: string;
  theme: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  isOfficial: false;
  sourceLabel: string;
  scenarioDescription: string;
  writingTask: string;
  expectedDeliverable: string;
  constraints: string[];
  assessmentCriteria: ('C1' | 'C2' | 'C3' | 'C4' | 'C5')[];
  referenceSolution?: string;
  isAdminCreated?: boolean;
  createdAt?: string;
}

export interface PartBAIFeedback {
  disclaimer: string;
  provider: string;
  totalEstimatedScore: number;
  criteria: {
    code: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
    name: string;
    maxMarks: number;
    estimatedMarks: number;
    feedback: string;
  }[];
  strengths: string[];
  weaknesses: string[];
  missingElements: string[];
  clarityAndStructure: string;
  actionableImprovements: string[];
  sampleImprovedResponse?: string;
}

export interface PartBAttempt {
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
  status: 'draft' | 'submitted';
  aiStatus: 'evaluated' | 'ai_unavailable' | 'not_requested';
  aiMessage?: string;
  estimatedScore: number | null;
  feedback?: PartBAIFeedback;
}

export interface PartBStreak {
  currentDays: number;
  longestDays: number;
  todayCompleted: boolean;
}

export interface PartBPromptNotification {
  scenarioId: string;
  title: string;
  theme: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  isAdminCreated: boolean;
  createdAt: string | null;
  alreadyAttempted: boolean;
}

export interface PartBHistoryResponse {
  summary: {
    totalAttempts: number;
    draftCount: number;
    latestEstimatedScore: number | null;
    bestEstimatedScore: number | null;
    improvement: number | null;
    strongCriteria: { code: string; name: string; avgPct: number }[];
    weakCriteria: { code: string; name: string; avgPct: number }[];
    streak?: PartBStreak;
  };
  latestPromptNotification?: PartBPromptNotification | null;
  attempts: PartBAttempt[];
}

export interface PartBLeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  university: string;
  semester: string;
  bestScore: number;
  avgScore: number;
  totalSubmissions: number;
  currentStreak: number;
  longestStreak: number;
  latestAt: string;
}

export interface PartBLeaderboardResponse {
  totalCompetitors: number;
  toppers: PartBLeaderboardEntry[];
  myRank: number | null;
  myEntry: PartBLeaderboardEntry | null;
}

export interface AdminPartBSubmission {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  university: string;
  scenarioId: string;
  scenarioTitle: string;
  theme: string;
  estimatedScore: number;
  wordCount: number;
  timeTakenSeconds: number;
  submittedAt: string;
  responseText: string;
  strengths: string[];
  weaknesses: string[];
}

export type EmailLogCategory =
  | 'prompt-scenario'
  | 'study-reminder'
  | 'inactivity-reminder'
  | 'otp'
  | 'payment';

export interface EmailLogEntry {
  id: string;
  category: EmailLogCategory;
  recipient: string;
  recipientCount: number;
  subject: string;
  status: 'sent' | 'failed';
  error?: string;
  sentAt: string;
}

export interface EmailLogsResponse {
  smtpConfigured: boolean;
  stats: {
    total: number;
    sent: number;
    failed: number;
    promptScenario: number;
    studyReminder: number;
    inactivityReminder: number;
    otp: number;
  };
  logs: EmailLogEntry[];
}

export interface StudyPlannerTask {
  id: string;
  title: string;
  category: 'learning' | 'mock' | 'part-b' | 'revision';
  dueDate: string;
  completed: boolean;
}

export interface StudyPlannerData {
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

export interface AchievementsResponse {
  unlockedCount: number;
  totalCount: number;
  achievements: AchievementItem[];
}

export type PaymentMethod = 'jazzcash' | 'easypaisa' | 'bank';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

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

export interface PublicPaymentConfig {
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

export interface PaymentRequestItem {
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
  status: PaymentStatus;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface AdminPaymentsOverview {
  config: PublicPaymentConfig;
  stats: {
    totalEarningsPkr: number;
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
  };
  requests: PaymentRequestItem[];
}
