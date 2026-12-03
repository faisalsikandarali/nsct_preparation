'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';

// Official HEC NSCT 2027 January Main Sitting (Est. Jan 23, 2027 09:00 PKT / UTC+5)
const TARGET_TIMESTAMP_MS = Date.parse('2027-01-23T09:00:00+05:00');

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function computeRemaining(nowMs: number): TimeRemaining {
  const diff = TARGET_TIMESTAMP_MS - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function NsctCountdownTimer() {
  const [remaining, setRemaining] = useState<TimeRemaining | null>(null);

  useEffect(() => {
    setRemaining(computeRemaining(Date.now()));
    const interval = window.setInterval(() => {
      setRemaining(computeRemaining(Date.now()));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const units = [
    { label: 'Days', value: remaining ? String(remaining.days) : '--' },
    { label: 'Hours', value: remaining ? pad2(remaining.hours) : '--' },
    { label: 'Mins', value: remaining ? pad2(remaining.minutes) : '--' },
    { label: 'Secs', value: remaining ? pad2(remaining.seconds) : '--' },
  ];

  return (
    <div
      className="max-w-lg rounded-2xl border border-[#E7E0D6] bg-white/95 p-3 sm:p-3.5 shadow-sm"
      aria-label="Countdown to HEC NSCT 2027 January Main Sitting"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#1C1917]">
          <CalendarClock className="h-3.5 w-3.5 text-[#EA580C] shrink-0" />
          <span>NSCT 2027 Main Sitting Countdown</span>
        </div>
        <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold text-[#9A3412]">
          {remaining?.expired ? 'Sitting Window Active' : 'Est. Jan 23, 2027 · PKT'}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-2 py-2 text-center"
          >
            <p className="font-mono text-lg sm:text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums leading-none">
              {unit.value}
            </p>
            <p className="mt-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
              {unit.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
