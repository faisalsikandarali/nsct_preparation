'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mail,
  PenTool,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  adminCreatePartBScenario,
  adminDeletePartBScenario,
  adminDeletePartBSubmission,
  adminNotifyPartBScenario,
  fetchAdminPartBScenarios,
  fetchAdminPartBSubmissions,
} from '@/lib/api-client';
import { AdminPartBSubmission, PartBScenario } from '@/types/nsct';
import { cn } from '@/lib/cn';

export function PromptWritingManager() {
  const [scenarios, setScenarios] = useState<PartBScenario[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('Systems Architecture & Prompt Engineering');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    'Intermediate'
  );
  const [scenarioDescription, setScenarioDescription] = useState('');
  const [writingTask, setWritingTask] = useState('');
  const [expectedDeliverable, setExpectedDeliverable] = useState('');
  const [constraintsText, setConstraintsText] = useState('');
  const [referenceSolution, setReferenceSolution] = useState('');
  const [notifyStudents, setNotifyStudents] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [submissions, setSubmissions] = useState<AdminPartBSubmission[]>([]);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    try {
      const [scenRes, subRes] = await Promise.all([
        fetchAdminPartBScenarios(),
        fetchAdminPartBSubmissions().catch(() => ({ submissions: [] })),
      ]);
      setScenarios(scenRes.scenarios);
      setStudentCount(scenRes.studentCount);
      setSmtpConfigured(scenRes.smtpConfigured);
      setSubmissions(subRes.submissions);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load scenarios.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const constraints = constraintsText
        .split(/\r?\n/)
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await adminCreatePartBScenario({
        title,
        theme,
        difficulty,
        scenarioDescription,
        writingTask,
        ...(expectedDeliverable.trim() ? { expectedDeliverable: expectedDeliverable.trim() } : {}),
        constraints,
        ...(referenceSolution.trim() ? { referenceSolution: referenceSolution.trim() } : {}),
        notifyStudents,
      });

      let statusText = `Scenario "${res.scenario.title}" published!`;
      if (res.emailResult.attempted) {
        if (res.emailResult.note) {
          statusText += ` (${res.emailResult.note})`;
        } else {
          statusText += ` Email sent to ${res.emailResult.sent} student(s).`;
        }
      }

      setMsg({ type: 'ok', text: statusText });
      setTitle('');
      setScenarioDescription('');
      setWritingTask('');
      setExpectedDeliverable('');
      setConstraintsText('');
      setReferenceSolution('');
      await loadScenarios();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to publish prompt scenario.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleNotify = async (scenario: PartBScenario) => {
    setNotifyingId(scenario.id);
    setMsg(null);
    try {
      const res = await adminNotifyPartBScenario(scenario.id);
      setMsg({
        type: 'ok',
        text: `Professional email notification sent to ${res.sent} student(s) for "${scenario.title}".`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send email notification.',
      });
    } finally {
      setNotifyingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setMsg(null);
    try {
      await adminDeletePartBScenario(id);
      setMsg({ type: 'ok', text: 'Prompt scenario deleted.' });
      await loadScenarios();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete scenario.',
      });
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    setMsg(null);
    try {
      await adminDeletePartBSubmission(id);
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      setMsg({ type: 'ok', text: 'Student submission deleted.' });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete submission.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Zero-API Smart Rubric Engine Active</span>
          </div>
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">
            Daily Prompt Writing Scenarios &amp; 100% Solutions
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Upload daily scenarios and your 100% reference prompt solution. Students get instant C1–C5 scoring, exact mistake detection, and the 100% solution after submitting — no AI API key needed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-1.5 text-[#1C1917]">
            {studentCount} Registered Students
          </span>
          <span
            className={cn(
              'rounded-full px-3.5 py-1.5 border',
              smtpConfigured
                ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            )}
          >
            {smtpConfigured ? 'SMTP Email Ready' : 'SMTP Not Configured'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4 h-fit"
        >
          <div className="space-y-1">
            <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <PenTool className="h-4 w-4 text-[#EA580C]" />
              <span>Publish New Prompt Scenario</span>
            </h3>
            <p className="text-xs text-stone-500">
              Appears immediately in Prompt Writing Studio (`/prompt-practice`).
            </p>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Scenario Title (e.g. Smart Campus Attendance & Offline Sync)"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Theme / Domain"
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2 text-xs font-semibold text-[#1C1917]"
            />
            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
              }
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <textarea
            rows={3}
            required
            value={scenarioDescription}
            onChange={(e) => setScenarioDescription(e.target.value)}
            placeholder="Scenario Description (real-world engineering context & problem)..."
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <textarea
            rows={2}
            required
            value={writingTask}
            onChange={(e) => setWritingTask(e.target.value)}
            placeholder="Writing Task (what the student must instruct the AI to do)..."
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <input
            type="text"
            value={expectedDeliverable}
            onChange={(e) => setExpectedDeliverable(e.target.value)}
            placeholder="Expected Deliverable (optional)"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <textarea
            rows={3}
            value={constraintsText}
            onChange={(e) => setConstraintsText(e.target.value)}
            placeholder="Constraints (one per line, e.g. Must work offline for 12 hours)"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1C1917]">
              100% Ideal Reference Prompt Solution (Shown to students after submit)
            </label>
            <textarea
              rows={5}
              value={referenceSolution}
              onChange={(e) => setReferenceSolution(e.target.value)}
              placeholder="Paste the complete 100% ideal prompt solution here (Role, Decomposition, Constraints, Tools/Limits, Output Format)..."
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setNotifyStudents((prev) => !prev)}
            className={cn(
              'w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors',
              notifyStudents
                ? 'border-teal-300 bg-[#CCFBF1]/60 text-[#115E59]'
                : 'border-[#E7E0D6] bg-[#FAF6F0] text-stone-700 hover:border-[#EA580C]'
            )}
          >
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" />
              <span>
                {notifyStudents
                  ? `Email Students: ON (Will email all ${studentCount} students on submit)`
                  : 'Email Students: OFF (Publish only, no email)'}
              </span>
            </span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-wider',
                notifyStudents ? 'bg-[#0D9488] text-white' : 'bg-stone-200 text-stone-700'
              )}
            >
              {notifyStudents ? 'ON' : 'OFF'}
            </span>
          </button>

          {msg && (
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold',
                msg.type === 'ok'
                  ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                  : 'border-red-200 bg-red-50 text-[#DC2626]'
              )}
            >
              {msg.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{msg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{saving ? 'Publishing...' : 'Publish Scenario & Solution'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
          <h3 className="font-heading text-lg font-bold text-[#1C1917]">
            All Prompt Scenarios ({scenarios.length})
          </h3>

          {loading ? (
            <p className="text-sm text-stone-500">Loading scenarios...</p>
          ) : scenarios.length === 0 ? (
            <p className="text-sm text-stone-500">No scenarios available yet.</p>
          ) : (
            <div className="space-y-3">
              {scenarios.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5',
                          s.isAdminCreated
                            ? 'bg-[#FFEDD5] text-[#9A3412] border border-orange-200'
                            : 'bg-white text-stone-600 border border-[#E7E0D6]'
                        )}
                      >
                        {s.isAdminCreated ? 'ADMIN DAILY' : 'BUILT-IN'}
                      </span>
                      <span className="rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 text-stone-700">
                        {s.difficulty}
                      </span>
                      <span className="text-stone-500">{s.theme}</span>
                    </div>
                    <p className="font-heading text-base font-bold text-[#1C1917]">{s.title}</p>
                    <p className="text-xs text-stone-600 line-clamp-2">{s.scenarioDescription}</p>
                    {s.referenceSolution && (
                      <p className="text-[11px] font-bold text-[#0D9488]">
                        ✓ Custom 100% Reference Solution attached
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={notifyingId === s.id}
                      onClick={() => handleNotify(s)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#EA580C] hover:border-[#EA580C] transition-colors disabled:opacity-50"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{notifyingId === s.id ? 'Sending...' : 'Email Students'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      title="Delete Scenario"
                      className="rounded-lg p-2 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Accurate Student Responses & Rankings */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Award className="h-5 w-5 text-[#EA580C]" />
              <span>Student Prompt Submissions — Ranked by Accuracy ({submissions.length})</span>
            </h3>
            <p className="text-xs text-stone-500">
              Highest-scoring and most accurate student prompts appear at the top.
            </p>
          </div>
        </div>

        {submissions.length === 0 ? (
          <p className="text-sm text-stone-500">No student prompt submissions yet.</p>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub, idx) => {
              const isExpanded = expandedSubId === sub.id;
              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 font-mono text-white">
                          #{idx + 1}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 font-mono',
                            sub.estimatedScore >= 75
                              ? 'bg-[#CCFBF1] text-[#115E59] border border-teal-200'
                              : sub.estimatedScore >= 50
                              ? 'bg-[#FFEDD5] text-[#9A3412] border border-orange-200'
                              : 'bg-red-50 text-[#DC2626] border border-red-200'
                          )}
                        >
                          {sub.estimatedScore}/100 Accuracy
                        </span>
                        <span className="rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 text-stone-600">
                          {sub.wordCount} words
                        </span>
                        <span className="text-stone-500">
                          {new Date(sub.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="font-heading text-sm font-bold text-[#1C1917]">
                        {sub.studentName}{' '}
                        <span className="font-normal text-stone-500">
                          ({sub.studentEmail}{sub.university ? ` · ${sub.university}` : ''})
                        </span>
                      </p>
                      <p className="text-xs text-stone-600">
                        Scenario: <strong className="text-[#1C1917]">{sub.scenarioTitle}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E7E0D6] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            <span>Hide Prompt</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            <span>View Prompt</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubmission(sub.id)}
                        title="Delete Submission"
                        className="rounded-lg p-2 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rounded-xl border border-[#E7E0D6] bg-white p-4 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        Submitted Prompt Text
                      </p>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#1C1917] leading-relaxed">
                        {sub.responseText}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
