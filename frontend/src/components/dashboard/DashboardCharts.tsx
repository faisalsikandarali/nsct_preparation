'use client';

import React from 'react';
import { LEARNING_COURSES } from '@/lib/learn-curriculum';
import { PART_B_CRITERIA_2027 } from '@/lib/nsct-2027-data';
import { LearnProgressState, makeLessonKey } from '@/lib/learn-progress';
import {
  DashboardData,
  MockHistoryResponse,
  PartBHistoryResponse,
} from '@/types/nsct';
import { cn } from '@/lib/cn';

function DonutRing({
  label,
  value,
  sublabel,
  color,
}: {
  label: string;
  value: number;
  sublabel: string;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 28;
  const circ = 2 * Math.PI * r;
  const dash = (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-[#FAF6F0]/70 border border-[#E7E0D6]">
      <div className="relative h-20 w-20 flex items-center justify-center">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#E7E0D6"
            strokeWidth="7"
          />
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
          />
        </svg>
        <span className="absolute font-mono text-sm font-bold text-[#1C1917]">
          {clamped}%
        </span>
      </div>
      <p className="mt-2 text-xs font-bold text-[#1C1917] leading-tight">{label}</p>
      <p className="text-[10px] font-mono text-stone-500 mt-0.5 truncate max-w-full">
        {sublabel}
      </p>
    </div>
  );
}

export function ReadinessDonutGrid({
  learnPct,
  learnSub,
  mcqAccuracy,
  mcqSub,
  mockAvg,
  mockSub,
  partBAvg,
  partBSub,
}: {
  learnPct: number;
  learnSub: string;
  mcqAccuracy: number;
  mcqSub: string;
  mockAvg: number;
  mockSub: string;
  partBAvg: number;
  partBSub: string;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <DonutRing label="Learning Core" value={learnPct} sublabel={learnSub} color="#EA580C" />
      <DonutRing label="MCQ Accuracy" value={mcqAccuracy} sublabel={mcqSub} color="#0D9488" />
      <DonutRing label="Part A Mock Avg" value={mockAvg} sublabel={mockSub} color="#1C1917" />
      <DonutRing label="Part B Est. Avg" value={partBAvg} sublabel={partBSub} color="#C2410C" />
    </div>
  );
}

export function SvgScoreTrendChart({
  title,
  points,
  strokeColor,
  emptyHint,
  unit = '%',
}: {
  title: string;
  points: { label: string; value: number }[];
  strokeColor: string;
  emptyHint: string;
  unit?: string;
}) {
  if (points.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-heading text-base font-bold text-[#1C1917]">{title}</h4>
          <span className="font-mono text-[11px] text-stone-400">0 attempts</span>
        </div>
        <div className="relative h-40 rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FAF6F0]/60 flex flex-col items-center justify-center p-4 text-center">
          <svg
            className="w-full h-16 opacity-35 mb-2"
            viewBox="0 0 300 60"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="0" y1="15" x2="300" y2="15" stroke="#D6CFC4" strokeDasharray="4 4" />
            <line x1="0" y1="35" x2="300" y2="35" stroke="#D6CFC4" strokeDasharray="4 4" />
            <line x1="0" y1="55" x2="300" y2="55" stroke="#D6CFC4" />
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeDasharray="5 5"
              points="10,48 75,42 150,30 225,24 290,14"
            />
          </svg>
          <p className="text-xs text-stone-600 max-w-xs">{emptyHint}</p>
        </div>
      </div>
    );
  }

  const width = 360;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * innerW;
    const clamped = Math.max(0, Math.min(100, p.value));
    const y = padY + innerH - (clamped / 100) * innerH;
    return { x, y, ...p, clamped };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints = `${coords[0].x},${height - padY} ${polylinePoints} ${coords[coords.length - 1].x},${height - padY}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="font-heading text-base font-bold text-[#1C1917]">{title}</h4>
        <span className="font-mono text-xs font-bold" style={{ color: strokeColor }}>
          Latest: {coords[coords.length - 1].clamped}
          {unit}
        </span>
      </div>
      <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0]/50 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padY + innerH - (tick / 100) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="#E7E0D6"
                  strokeDasharray="3 3"
                />
                <text x={2} y={y + 3} fontSize="9" fill="#78716C" className="font-mono">
                  {tick}
                </text>
              </g>
            );
          })}
          {coords.length > 1 && (
            <polygon points={areaPoints} fill={strokeColor} fillOpacity="0.12" />
          )}
          {coords.length > 1 && (
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}
          {coords.map((c) => (
            <g key={c.label}>
              <circle
                cx={c.x}
                cy={c.y}
                r="4.5"
                fill="#FFFFFF"
                stroke={strokeColor}
                strokeWidth="2.5"
              />
              <text
                x={c.x}
                y={c.y - 9}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#1C1917"
                className="font-mono"
              >
                {c.clamped}
                {unit}
              </text>
              <text
                x={c.x}
                y={height - 2}
                textAnchor="middle"
                fontSize="9"
                fill="#78716C"
                className="font-mono"
              >
                {c.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export function CoreCoursesVisualChart({
  dashboard,
  learnProgress,
}: {
  dashboard: DashboardData;
  learnProgress: LearnProgressState;
}) {
  const areaById = new Map(dashboard.areas.map((a) => [a.id, a]));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
        <span>10 Computing Core Courses (75% of Part A)</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#EA580C]" /> Lessons %
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" /> MCQ Accuracy %
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {LEARNING_COURSES.map((course) => {
          const done = course.lessons.filter((l) =>
            learnProgress.completedLessons.includes(makeLessonKey(course.id, l.slug))
          ).length;
          const learnPct =
            course.lessons.length > 0 ? Math.round((done / course.lessons.length) * 100) : 0;
          const areaStats = course.practiceAreaId
            ? areaById.get(course.practiceAreaId)
            : undefined;
          const mcqPct = areaStats && areaStats.answered > 0 ? areaStats.accuracy : 0;

          return (
            <div key={course.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1C1917] truncate">
                  {course.number}. {course.name}
                </span>
                <span className="font-mono text-[11px] text-stone-600 shrink-0">
                  {learnPct}% · {mcqPct}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-2 rounded-full bg-[#F3ECE1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#EA580C] transition-all"
                    style={{ width: `${learnPct}%` }}
                  />
                </div>
                <div className="h-2 rounded-full bg-[#F3ECE1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all"
                    style={{ width: `${mcqPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PartBRubricVisual({
  partBHistory,
}: {
  partBHistory: PartBHistoryResponse | null;
}) {
  const strongMap = new Map(
    (partBHistory?.summary.strongCriteria ?? []).map((c) => [c.code, c.avgPct])
  );
  const weakMap = new Map(
    (partBHistory?.summary.weakCriteria ?? []).map((c) => [c.code, c.avgPct])
  );

  // Also compute directly from evaluated attempts if available
  const evaluated = (partBHistory?.attempts ?? []).filter((a) => a.feedback?.criteria?.length);
  const avgByCode = new Map<string, number>();
  for (const spec of PART_B_CRITERIA_2027) {
    if (evaluated.length > 0) {
      let earned = 0;
      let max = 0;
      for (const att of evaluated) {
        const found = att.feedback?.criteria.find((c) => c.code === spec.code);
        if (found) {
          earned += found.estimatedMarks;
          max += found.maxMarks;
        }
      }
      avgByCode.set(spec.code, max > 0 ? Math.round((earned / max) * 100) : 0);
    } else if (strongMap.has(spec.code)) {
      avgByCode.set(spec.code, strongMap.get(spec.code)!);
    } else if (weakMap.has(spec.code)) {
      avgByCode.set(spec.code, weakMap.get(spec.code)!);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-stone-500">
        <span>C1–C5 Official Rubric Weight &amp; Practice Avg</span>
        <span className="font-mono">100 marks total</span>
      </div>
      <div className="space-y-2.5">
        {PART_B_CRITERIA_2027.map((c) => {
          const scorePct = avgByCode.get(c.code);
          return (
            <div key={c.code} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1C1917] truncate">
                  {c.code}: {c.name}
                </span>
                <span className="font-mono text-[11px] font-bold text-[#EA580C] shrink-0">
                  {scorePct !== undefined ? `${scorePct}%` : `${c.marks} marks`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F3ECE1] overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    scorePct !== undefined ? 'bg-[#0D9488]' : 'bg-[#EA580C]/40'
                  )}
                  style={{ width: `${scorePct !== undefined ? scorePct : c.marks}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
