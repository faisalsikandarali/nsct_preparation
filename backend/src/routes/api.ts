import { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getClientIp } from '../middleware';
import { auditAdminActions, getAdminAuditLogs } from '../middleware/adminAudit';
import {
  bulkUploadMcqs,
  changeMyPassword,
  clearMcqs,
  createAd,
  createAdminAdsterraAd,
  createBlog,
  createCategory,
  deduplicateMcqs,
  deleteAd,
  deleteAdminAdsterraAd,
  deleteAdminHomePoster,
  deleteAdminRanking,
  deleteAdminUser,
  deleteBlog,
  deleteCategory,
  deleteContact,
  deleteMcq,
  getActiveAds,
  getAdminAdsterraConfig,
  getAdminEmailLogs,
  getAdminOverview,
  getDashboard,
  getDashboardAchievements,
  getLearningProgress,
  getMe,
  getMyBookmarks,
  getPublicAdsterraAds,
  getPublicBlogBySlug,
  getPublicBlogs,
  getPublicHomePoster,
  getPublicSitePage,
  getQuestions,
  getRankings,
  getSiteData,
  getStudyPlanner,
  getSyllabus,
  googleAuth,
  login,
  logout,
  resendEmailOtp,
  saveLearningProgress,
  saveStudyPlanner,
  signup,
  submitAttempt,
  submitContact,
  toggleMyBookmark,
  triggerAdminStudyReminders,
  trimMcqsPerCategory,
  updateAd,
  updateAdminAdsterraAd,
  updateAdminAdsterraGlobalToggle,
  updateAdminHomePoster,
  updateAdminUserPassword,
  updateAdminUserRole,
  updateBlog,
  updateCategory,
  updateMyProfile,
  upsertAdminSitePage,
  verifyEmailOtp,
} from '../controllers/nsctController';
import {
  getActiveMockExam,
  getMockAttemptByIdController,
  getMockExamAvailability,
  getMyMockAttempts,
  getQuestionBankAudit,
  saveMockAttemptProgressController,
  startGuestMockPreview,
  startMockExam,
  submitMockAttemptController,
} from '../controllers/mockExamController';
import {
  createAdminPartBScenario as createAdminPartBScenarioCtrl,
  deleteAdminPartBScenario as deleteAdminPartBScenarioCtrl,
  deleteAdminPartBSubmission,
  getAdminPartBScenarios,
  getAdminPartBSubmissions,
  getMyPartBAttempts,
  getPartBAttemptByIdController,
  getPartBLeaderboard,
  listPartBScenarios,
  notifyStudentsPartBScenario,
  partBAiLimiter,
  savePartBDraft,
  startPartBAttempt,
  submitPartBAttempt,
} from '../controllers/partBController';
import {
  approveAdminPaymentController,
  getAdminPaymentsController,
  getPublicPaymentConfigController,
  rejectAdminPaymentController,
  resubmitPaymentProofController,
  submitAuthenticatedPaymentProofController,
  updateAdminPaymentConfigController,
  validateCouponController,
} from '../controllers/paymentController';
import { authenticate, authIpBurstLimiter, authLimiter, optionalAuthenticate, requirePaymentApproved, requireRole } from '../middleware/auth';

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

// Public discovery & study content routes
router.get('/site-data', asyncHandler(getSiteData));
router.get('/v1/syllabus', asyncHandler(getSyllabus));
router.get('/v1/questions', asyncHandler(optionalAuthenticate), asyncHandler(getQuestions));
router.get('/v1/rankings', asyncHandler(optionalAuthenticate), asyncHandler(getRankings));
router.get('/v1/ads', asyncHandler(getActiveAds));
router.get('/v1/adsterra-ads', asyncHandler(getPublicAdsterraAds));
router.get('/v1/blogs', asyncHandler(getPublicBlogs));
router.get('/v1/blogs/:slug', asyncHandler(getPublicBlogBySlug));
router.get('/v1/pages/:slug', asyncHandler(getPublicSitePage));
router.get('/v1/poster', asyncHandler(getPublicHomePoster));
router.get('/v1/payment/config', asyncHandler(getPublicPaymentConfigController));
router.post('/v1/payment/validate-coupon', asyncHandler(validateCouponController));
router.post('/v1/payment/resubmit', authIpBurstLimiter, authLimiter, asyncHandler(resubmitPaymentProofController));
router.post('/v1/payment/submit-authenticated', asyncHandler(authenticate), asyncHandler(submitAuthenticatedPaymentProofController));
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => getClientIp(req),
  message: { error: 'Too many contact submissions. Please wait 15 minutes.' },
});

const guestMockLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => getClientIp(req),
  message: { error: 'Too many guest mock sessions. Please wait shortly or sign in.' },
});

router.post('/v1/contact', contactLimiter, asyncHandler(submitContact));

// Authentication routes (brute-force protected)
router.post('/v1/auth/signup', authIpBurstLimiter, authLimiter, asyncHandler(signup));
router.post('/v1/auth/verify-otp', authIpBurstLimiter, authLimiter, asyncHandler(verifyEmailOtp));
router.post('/v1/auth/resend-otp', authIpBurstLimiter, authLimiter, asyncHandler(resendEmailOtp));
router.post('/v1/auth/login', authIpBurstLimiter, authLimiter, asyncHandler(login));
router.post('/v1/auth/google', authIpBurstLimiter, authLimiter, asyncHandler(googleAuth));
router.post('/v1/auth/logout', asyncHandler(authenticate), asyncHandler(logout));
router.get('/v1/auth/me', asyncHandler(authenticate), asyncHandler(getMe));
router.patch('/v1/auth/profile', asyncHandler(authenticate), asyncHandler(updateMyProfile));
router.patch('/v1/auth/password', asyncHandler(authenticate), asyncHandler(changeMyPassword));

// Protected student/user routes (authentication + payment-approved + per-user isolation)
router.post('/v1/attempts', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(submitAttempt));
router.get('/v1/dashboard', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getDashboard));
router.get('/v1/dashboard/planner', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getStudyPlanner));
router.put('/v1/dashboard/planner', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(saveStudyPlanner));
router.get('/v1/dashboard/achievements', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getDashboardAchievements));
router.get('/v1/dashboard/bookmarks', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getMyBookmarks));
router.post('/v1/dashboard/bookmarks/toggle', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(toggleMyBookmark));
router.get('/v1/learn/progress', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getLearningProgress));
router.put('/v1/learn/progress', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(saveLearningProgress));

// NSCT 2027 Part A CBT Mock Exam Engine
router.get('/v1/mock-exam/availability', asyncHandler(getMockExamAvailability));
router.get('/v1/mock-exam/audit', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getQuestionBankAudit));
router.post('/v1/mock-exam/guest-start', asyncHandler(authenticate), requirePaymentApproved, guestMockLimiter, asyncHandler(startGuestMockPreview));
router.post('/v1/mock-exam/start', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(startMockExam));
router.get('/v1/mock-exam/active', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getActiveMockExam));
router.get('/v1/mock-exam/attempts', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getMyMockAttempts));
router.get('/v1/mock-exam/attempts/:id', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getMockAttemptByIdController));
router.patch('/v1/mock-exam/attempts/:id', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(saveMockAttemptProgressController));
router.post('/v1/mock-exam/attempts/:id/submit', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(submitMockAttemptController));

// NSCT 2027 Part B Prompt Writing Studio
router.get('/v1/part-b/scenarios', asyncHandler(listPartBScenarios));
router.get('/v1/part-b/leaderboard', asyncHandler(optionalAuthenticate), asyncHandler(getPartBLeaderboard));
router.post('/v1/part-b/attempts/start', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(startPartBAttempt));
router.get('/v1/part-b/attempts', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getMyPartBAttempts));
router.get('/v1/part-b/attempts/:id', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(getPartBAttemptByIdController));
router.patch('/v1/part-b/attempts/:id', asyncHandler(authenticate), requirePaymentApproved, asyncHandler(savePartBDraft));
router.post('/v1/part-b/attempts/:id/submit', asyncHandler(authenticate), requirePaymentApproved, partBAiLimiter, asyncHandler(submitPartBAttempt));

// Protected admin-only routes (RBAC + Audit Logging)
router.use('/v1/admin', asyncHandler(authenticate), requireRole('admin'), auditAdminActions);
router.get('/v1/admin/audit-logs', getAdminAuditLogs);
router.get('/v1/admin/overview', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminOverview));
router.post('/v1/admin/mcqs/bulk', asyncHandler(authenticate), requireRole('admin'), asyncHandler(bulkUploadMcqs));
router.post('/v1/admin/mcqs/deduplicate', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deduplicateMcqs));
router.post('/v1/admin/mcqs/trim', asyncHandler(authenticate), requireRole('admin'), asyncHandler(trimMcqsPerCategory));
router.post('/v1/admin/mcqs/clear', asyncHandler(authenticate), requireRole('admin'), asyncHandler(clearMcqs));
router.delete('/v1/admin/mcqs/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteMcq));
router.post('/v1/admin/categories', asyncHandler(authenticate), requireRole('admin'), asyncHandler(createCategory));
router.patch('/v1/admin/categories/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateCategory));
router.delete('/v1/admin/categories/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteCategory));
router.patch('/v1/admin/users/:id/role', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminUserRole));
router.patch('/v1/admin/users/:id/password', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminUserPassword));
router.delete('/v1/admin/users/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminUser));
router.post('/v1/admin/ads', asyncHandler(authenticate), requireRole('admin'), asyncHandler(createAd));
router.patch('/v1/admin/ads/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAd));
router.delete('/v1/admin/ads/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAd));
router.delete('/v1/admin/rankings/:userId', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminRanking));
router.delete('/v1/admin/contacts/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteContact));
router.post('/v1/admin/blogs', asyncHandler(authenticate), requireRole('admin'), asyncHandler(createBlog));
router.patch('/v1/admin/blogs/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateBlog));
router.delete('/v1/admin/blogs/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteBlog));
router.put('/v1/admin/pages/:slug', asyncHandler(authenticate), requireRole('admin'), asyncHandler(upsertAdminSitePage));
router.put('/v1/admin/poster', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminHomePoster));
router.delete('/v1/admin/poster', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminHomePoster));
router.get('/v1/admin/adsterra-ads', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminAdsterraConfig));
router.put('/v1/admin/adsterra-ads/toggle', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminAdsterraGlobalToggle));
router.post('/v1/admin/adsterra-ads', asyncHandler(authenticate), requireRole('admin'), asyncHandler(createAdminAdsterraAd));
router.patch('/v1/admin/adsterra-ads/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminAdsterraAd));
router.delete('/v1/admin/adsterra-ads/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminAdsterraAd));
router.get('/v1/admin/part-b/scenarios', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminPartBScenarios));
router.post('/v1/admin/part-b/scenarios', asyncHandler(authenticate), requireRole('admin'), asyncHandler(createAdminPartBScenarioCtrl));
router.delete('/v1/admin/part-b/scenarios/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminPartBScenarioCtrl));
router.post('/v1/admin/part-b/scenarios/:id/notify', asyncHandler(authenticate), requireRole('admin'), asyncHandler(notifyStudentsPartBScenario));
router.get('/v1/admin/part-b/submissions', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminPartBSubmissions));
router.delete('/v1/admin/part-b/submissions/:id', asyncHandler(authenticate), requireRole('admin'), asyncHandler(deleteAdminPartBSubmission));
router.get('/v1/admin/emails/logs', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminEmailLogs));
router.post('/v1/admin/emails/run-reminders', asyncHandler(authenticate), requireRole('admin'), asyncHandler(triggerAdminStudyReminders));
router.get('/v1/admin/payments', asyncHandler(authenticate), requireRole('admin'), asyncHandler(getAdminPaymentsController));
router.post('/v1/admin/payment/settings', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminPaymentConfigController));
router.post('/v1/admin/payment/config', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminPaymentConfigController));
router.put('/v1/admin/payment/config', asyncHandler(authenticate), requireRole('admin'), asyncHandler(updateAdminPaymentConfigController));
router.post('/v1/admin/payments/:id/approve', asyncHandler(authenticate), requireRole('admin'), asyncHandler(approveAdminPaymentController));
router.post('/v1/admin/payments/:id/reject', asyncHandler(authenticate), requireRole('admin'), asyncHandler(rejectAdminPaymentController));

export default router;
