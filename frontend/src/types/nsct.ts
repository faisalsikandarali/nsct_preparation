export type Difficulty = 'Easy' | 'Moderate' | 'Difficult';
export type UserRole = 'student' | 'admin';
export type AdPlacement =
  | 'top-banner'
  | 'practice-inline'
  | 'footer-spotlight'
  | 'popup-interstitial';
export type AdTheme = 'lime' | 'dark' | 'cream';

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
