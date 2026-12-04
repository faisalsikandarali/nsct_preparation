import {
  getSitePageBySlug,
  getStudyPlannerByUserId,
  listAllUsers,
  listMockAttemptsByUser,
  listPartBAttemptsByUser,
  listUserAttempts,
  upsertSitePage,
} from '../repositories/nsctRepository';
import {
  isSmtpConfigured,
  sendAutomatedStudyReminderEmail,
} from './emailService';

const REMINDER_STATE_SLUG = 'email-reminder-state';
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

type ReminderHistoryMap = Record<string, string[]>;

async function loadReminderState(): Promise<ReminderHistoryMap> {
  const page = await getSitePageBySlug(REMINDER_STATE_SLUG);
  if (!page) return {};
  try {
    const raw = page.sections?.[0]?.body;
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ReminderHistoryMap) : {};
  } catch {
    return {};
  }
}

async function saveReminderState(state: ReminderHistoryMap): Promise<void> {
  const now = new Date().toISOString();
  await upsertSitePage({
    slug: REMINDER_STATE_SLUG,
    title: 'Automated Reminder History',
    subtitle: `${Object.keys(state).length} tracked users`,
    sections: [{ heading: 'state', body: JSON.stringify(state) }],
    updatedAt: now,
  });
}

function toMs(iso?: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface ReminderRunSummary {
  ok: boolean;
  smtpConfigured: boolean;
  evaluated: number;
  sent: number;
  skippedActive: number;
  skippedWeeklyCap: number;
  failed: number;
  note?: string;
}

let running = false;

export async function runStudyAndInactivityReminders(): Promise<ReminderRunSummary> {
  if (!isSmtpConfigured()) {
    return {
      ok: false,
      smtpConfigured: false,
      evaluated: 0,
      sent: 0,
      skippedActive: 0,
      skippedWeeklyCap: 0,
      failed: 0,
      note: 'SMTP_USER and SMTP_PASS are not configured on the server.',
    };
  }
  if (running) {
    return {
      ok: true,
      smtpConfigured: true,
      evaluated: 0,
      sent: 0,
      skippedActive: 0,
      skippedWeeklyCap: 0,
      failed: 0,
      note: 'Reminder job is already running.',
    };
  }

  running = true;
  try {
    const nowMs = Date.now();
    const users = await listAllUsers();
    const students = users.filter((u) => u.role === 'student' && u.email);
    const state = await loadReminderState();

    let sent = 0;
    let skippedActive = 0;
    let skippedWeeklyCap = 0;
    let failed = 0;

    for (const student of students) {
      try {
        const [planner, attempts, partB, mocks] = await Promise.all([
          getStudyPlannerByUserId(student.id),
          listUserAttempts(student.id),
          listPartBAttemptsByUser(student.id),
          listMockAttemptsByUser(student.id),
        ]);

        const latestAttemptMs = Math.max(
          0,
          ...attempts.map((a) => toMs(a.createdAt)),
          ...partB.map((a) => toMs(a.submittedAt || a.startedAt)),
          ...mocks.map((m) => toMs(m.submittedAt || m.startedAt))
        );
        const plannerUpdatedMs = toMs(planner.updatedAt);
        const createdMs = toMs(student.createdAt);
        const lastActiveMs = Math.max(latestAttemptMs, plannerUpdatedMs, createdMs);
        const inactiveMs = nowMs - lastActiveMs;

        const hasPlanner = planner.tasks.length > 0 || plannerUpdatedMs > 0;
        const pendingTasksCount = planner.tasks.filter((t) => !t.completed).length;

        // Skip if student is active within the last 3 days OR has completed all planner tasks recently
        if (inactiveMs < THREE_DAYS_MS) {
          skippedActive += 1;
          continue;
        }
        if (hasPlanner && planner.tasks.length > 0 && pendingTasksCount === 0 && inactiveMs < 5 * 24 * 60 * 60 * 1000) {
          skippedActive += 1;
          continue;
        }

        // Enforce 2 emails per week cap & >= 3 days between reminders
        const history = (state[student.id] ?? []).filter(
          (ts) => nowMs - toMs(ts) <= SEVEN_DAYS_MS
        );
        const lastSentMs = history.length > 0 ? Math.max(...history.map((ts) => toMs(ts))) : 0;

        if (history.length >= 2 || (lastSentMs > 0 && nowMs - lastSentMs < THREE_DAYS_MS)) {
          skippedWeeklyCap += 1;
          continue;
        }

        const mode: 'study-plan' | 'inactivity' =
          hasPlanner && pendingTasksCount > 0 ? 'study-plan' : 'inactivity';

        await sendAutomatedStudyReminderEmail({
          to: student.email,
          name: student.name,
          mode,
          pendingTasksCount,
          dailyGoalMinutes: planner.dailyGoalMinutes || 60,
        });

        state[student.id] = [...history, new Date(nowMs).toISOString()];
        sent += 1;
      } catch {
        failed += 1;
      }
    }

    await saveReminderState(state);

    return {
      ok: true,
      smtpConfigured: true,
      evaluated: students.length,
      sent,
      skippedActive,
      skippedWeeklyCap,
      failed,
    };
  } finally {
    running = false;
  }
}

let schedulerStarted = false;

export function startStudyReminderScheduler(): void {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Initial check 60 seconds after boot, then every 6 hours
  setTimeout(() => {
    runStudyAndInactivityReminders().catch(() => {});
  }, 60 * 1000);

  setInterval(() => {
    runStudyAndInactivityReminders().catch(() => {});
  }, 6 * 60 * 60 * 1000);
}
