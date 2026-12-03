'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';

// Official HEC NSCT 2027 January Main Sitting (Est. Jan 23, 2027 09:00 PKT / UTC+5)
const TARGET_ISO = '2027-01-23T09:00:00+05:00';
const TARGET_TIMESTAMP_MS = Date.parse(TARGET_ISO);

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
    { label: 'Hrs', value: remaining ? pad2(remaining.hours) : '--' },
    { label: 'Min', value: remaining ? pad2(remaining.minutes) : '--' },
    { label: 'Sec', value: remaining ? pad2(remaining.seconds) : '--' },
  ];

  return (
    <aside
      className="w-full rounded-[20px] border border-[#292524] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] px-4 py-3.5 text-[#FAF6F0] shadow-elevated transition-all"
      aria-label="Countdown to HEC NSCT 2027 January Main Sitting"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-wide text-[#FAF6F0]">
          <CalendarClock className="h-3.5 w-3.5 text-[#EA580C] shrink-0" />
          <span>HEC NSCT 2027 Countdown</span>
        </div>
        <time
          dateTime={TARGET_ISO}
          className="rounded-full bg-white/10 border border-white/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-teal-300"
        >
          {remaining?.expired ? 'Sitting Active' : 'Est. Jan 23, 2027'}
        </time>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-xl border border-white/10 bg-white/[0.06] px-1.5 py-2 text-center backdrop-blur-xs"
          >
            <p className="font-mono text-lg sm:text-xl font-bold tracking-tight text-white tabular-nums leading-none">
              {unit.value}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-300">
              {unit.label}
            </p>
          </div>
        ))}
      </div>
    </aside>
  );
}
