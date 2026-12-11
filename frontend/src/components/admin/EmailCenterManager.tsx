'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  adminRunStudyReminders,
  fetchAdminEmailLogs,
} from '@/lib/api-client';
import { EmailLogCategory, EmailLogsResponse } from '@/types/nsct';
import { cn } from '@/lib/cn';

const CATEGORY_LABELS: Record<EmailLogCategory, string> = {
  'prompt-scenario': 'Prompt Writing',
  'study-reminder': 'Study Goal (3-Day)',
  'inactivity-reminder': 'Inactivity (2/Wk)',
  otp: 'OTP Verification',
  payment: 'Payment Approval',
};

export function EmailCenterManager() {
  const [data, setData] = useState<EmailLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<EmailLogCategory | 'all'>('all');
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminEmailLogs();
      setData(res);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load email logs.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleRunReminders = async () => {
    setRunning(true);
    setMsg(null);
    try {
      const res = await adminRunStudyReminders();
      if (!res.ok && res.note) {
        setMsg({ type: 'err', text: res.note });
      } else {
        setMsg({
          type: 'ok',
          text: `Checked ${res.evaluated} student(s): Sent ${res.sent} email(s), skipped ${res.skippedActive} active/on-track, skipped ${res.skippedWeeklyCap} due to 2/week cap.`,
        });
      }
      await loadLogs();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to run reminder job.',
      });
    } finally {
      setRunning(false);
    }
  };

  const filteredLogs =
    data?.logs.filter((l) => filter === 'all' || l.category === filter) ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded-full px-3 py-0.5 text-[11px] font-bold border',
                data?.smtpConfigured
                  ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              )}
            >
              {data?.smtpConfigured ? 'SMTP Live' : 'SMTP Not Configured'}
            </span>
            <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-0.5 font-mono text-[11px] font-bold text-[#9A3412]">
              Auto Scheduler: Every 6h · Max 2/Week
            </span>
          </div>
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">
            Live Email Center &amp; Smart Study Reminders
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            Monitor every email sent for Prompt Writing scenarios, 3-day Study Plan goal reminders, inactivity check-ins (max 2/week, skips active students), and OTP verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2.5 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={handleRunReminders}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? 'Checking Students...' : 'Run 3-Day & Inactivity Reminders Now'}</span>
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold',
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

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {[
          { label: 'Total Logged', val: data?.stats.total ?? 0 },
          { label: 'Prompt Writing', val: data?.stats.promptScenario ?? 0 },
          { label: 'Study Goal (3d)', val: data?.stats.studyReminder ?? 0 },
          { label: 'Inactivity (2/wk)', val: data?.stats.inactivityReminder ?? 0 },
          { label: 'OTP Emails', val: data?.stats.otp ?? 0 },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[18px] border border-[#E7E0D6] bg-white p-4 shadow-sm space-y-1"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              {item.label}
            </p>
            <p className="font-mono text-2xl font-bold text-[#1C1917]">{item.val}</p>
          </div>
        ))}
      </div>

      {/* Live Email Logs Feed */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#EA580C]" />
            <span>Live Email Activity Feed ({filteredLogs.length})</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['prompt-scenario', 'Prompt Writing'],
                ['study-reminder', 'Study Goal'],
                ['inactivity-reminder', 'Inactivity'],
                ['otp', 'OTP'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-bold border transition-colors',
                  filter === key
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-[#FAF6F0] text-stone-600 border-[#E7E0D6] hover:border-[#EA580C]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading && !data ? (
          <p className="text-sm text-stone-500">Loading email activity logs...</p>
        ) : filteredLogs.length === 0 ? (
          <p className="text-sm text-stone-500">
            No emails logged in this category yet. Emails sent for Prompt Writing, Study Reminders, Inactivity, and OTPs will appear here live.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5',
                        log.status === 'sent'
                          ? 'bg-[#CCFBF1] text-[#115E59] border border-teal-200'
                          : 'bg-red-50 text-[#DC2626] border border-red-200'
                      )}
                    >
                      {log.status.toUpperCase()}
                    </span>
                    <span className="rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 text-stone-700">
                      {CATEGORY_LABELS[log.category] || log.category}
                    </span>
                    <span className="font-mono text-stone-500">
                      To: {log.recipient}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#1C1917] truncate">
                    {log.subject}
                  </p>
                  {log.error && (
                    <p className="text-[11px] text-[#DC2626]">{log.error}</p>
                  )}
                </div>
                <span className="font-mono text-[11px] text-stone-500 shrink-0">
                  {new Date(log.sentAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
