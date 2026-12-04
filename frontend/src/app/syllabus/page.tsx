'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
  Layers,
  Search,
} from 'lucide-react';
import {
  BS_PROGRAMMES_2027,
  COMPUTING_CORE_2027,
  OFFICIAL_HEC_2027_PDF_URL,
} from '@/lib/nsct-2027-data';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { cn } from '@/lib/cn';

export default function SyllabusPage() {
  const [selectedProgrammeCode, setSelectedProgrammeCode] = useState<string>('CS');
  const [expandedCoreIds, setExpandedCoreIds] = useState<Record<string, boolean>>({});
  const [expandedDomainIdx, setExpandedDomainIdx] = useState<Record<number, boolean>>({ 0: true });
  const [query, setQuery] = useState('');

  const selectedProgramme = useMemo(
    () =>
      BS_PROGRAMMES_2027.find((p) => p.code === selectedProgrammeCode) ||
      BS_PROGRAMMES_2027[0],
    [selectedProgrammeCode]
  );

  const filteredCore = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMPUTING_CORE_2027;
    return COMPUTING_CORE_2027.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.outline.toLowerCase().includes(q)
    );
  }, [query]);

  const toggleCore = (id: string) => {
    setExpandedCoreIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleDomain = (idx: number) => {
    setExpandedDomainIdx((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E7E0D6]">
        <div className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
            <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
            Upcoming HEC NSCT 2027 Framework
          </span>
          <h1 className="h2-spec text-[#1C1917]">
            HEC NSCT 2027 Syllabus — Computing Core &amp; Domain Courses
          </h1>
          <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
            Part A (MCQs, 2 hours) is split into <strong className="text-[#1C1917]">Section I: 10 Computing Core courses (75% of Part A)</strong> common to all candidates, and <strong className="text-[#1C1917]">Section II: 3 Domain Core courses (25% of Part A)</strong> based on your BS programme.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={OFFICIAL_HEC_2027_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-white px-4 py-1.5 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
            >
              <span>Official HEC NSCT 2027 PDF</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/exam-guide"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors"
            >
              <span>View Part A &amp; Part B Exam Guide</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Core courses or topics..."
            aria-label="Search NSCT 2027 syllabus"
            className="w-full rounded-full border border-[#E7E0D6] bg-white pl-10 pr-4 py-2.5 text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:outline-none"
          />
        </div>
      </div>

      {/* SECTION I: COMPUTING CORE */}
      <section className="space-y-6" aria-labelledby="section-1-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[20px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 text-[#FAF6F0]">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
              Part A · Section I (Common to All Candidates)
            </p>
            <h2 id="section-1-heading" className="font-heading text-2xl sm:text-3xl font-bold">
              10 Computing Core Courses
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              Equal weight across all 10 courses: 10% within Section I (equivalent to 7.5% of Part A each).
            </p>
          </div>
          <div className="shrink-0 rounded-2xl bg-white/10 border border-white/15 px-5 py-3 text-center">
            <p className="font-mono text-2xl font-bold text-orange-300">75%</p>
            <p className="text-[11px] uppercase tracking-wider text-stone-300">of Part A</p>
          </div>
        </div>

        {filteredCore.length === 0 ? (
          <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center text-sm text-stone-600">
            No Computing Core courses matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredCore.map((course) => {
              const isOpen = Boolean(expandedCoreIds[course.id]);
              return (
                <article
                  key={course.id}
                  className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm hover:border-orange-300 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-bold uppercase tracking-wider text-stone-400">
                          Core #{course.number} · Cr Hr {course.creditHours} · Pre-req: {course.prerequisites}
                        </p>
                        <h3 className="mt-1 font-heading text-xl font-bold text-[#1C1917]">
                          {course.name}
                        </h3>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="inline-block rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-mono text-xs font-bold text-[#9A3412]">
                          {course.sectionWeightPct}% Sec I
                        </span>
                        <p className="mt-1 font-mono text-[11px] font-semibold text-[#0D9488]">
                          {course.partAWeightPct}% of Part A
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCore(course.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] hover:text-[#C2410C]"
                    >
                      <span>{isOpen ? 'Hide official outline' : 'View official outline'}</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {isOpen && (
                      <p className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3.5 text-xs sm:text-sm text-stone-700 leading-relaxed">
                        {course.outline}
                      </p>
                    )}
                  </div>

                  {course.practiceAreaId && (
                    <div className="pt-3 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-stone-500">
                        Supplementary practice bank
                      </span>
                      <Link
                        href={`/practice?area=${course.practiceAreaId}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
                      >
                        <span>{course.practiceAreaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION II: DOMAIN CORE */}
      <section className="space-y-6" aria-labelledby="section-2-heading">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0D9488] inline-flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4" />
              Part A · Section II (25% of Part A)
            </p>
            <h2 id="section-2-heading" className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Programme-Specific Domain Core Courses
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              Select your BS programme (confirmed by your university at registration) to view its exact 3 Domain Core courses (~8.33% of Part A each, 25% total).
            </p>
          </div>

          <div className="w-full md:w-72 shrink-0 space-y-1.5">
            <label
              htmlFor="programme-selector"
              className="block text-xs font-bold uppercase tracking-wider text-stone-500"
            >
              Select BS Programme
            </label>
            <select
              id="programme-selector"
              value={selectedProgrammeCode}
              onChange={(e) => {
                setSelectedProgrammeCode(e.target.value);
                setExpandedDomainIdx({ 0: true });
              }}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2.5 text-sm font-bold text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            >
              {BS_PROGRAMMES_2027.map((prog) => (
                <option key={prog.code} value={prog.code}>
                  BS {prog.name} ({prog.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Programme Quick Pills */}
        <div className="flex flex-wrap gap-2">
          {BS_PROGRAMMES_2027.map((prog) => (
            <button
              key={prog.code}
              type="button"
              onClick={() => {
                setSelectedProgrammeCode(prog.code);
                setExpandedDomainIdx({ 0: true });
              }}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors',
                selectedProgramme.code === prog.code
                  ? 'bg-[#0D9488] text-white border-[#0D9488]'
                  : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#0D9488]'
              )}
            >
              {prog.code} · {prog.name}
            </button>
          ))}
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-[#FAF6F0] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold text-[#0D9488]">
                {selectedProgramme.appendix} · Paper Code: {selectedProgramme.code}
              </p>
              <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#1C1917]">
                BS {selectedProgramme.name} — 3 Domain Core Courses
              </h3>
            </div>
            <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3.5 py-1 font-mono text-xs font-bold text-[#115E59]">
              25% of Part A (~8.33% each)
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {selectedProgramme.courses.map((course, idx) => {
              const isOpen = Boolean(expandedDomainIdx[idx]);
              return (
                <article
                  key={course.name}
                  className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-stone-400">
                        Domain #{idx + 1}
                      </span>
                      <span className="rounded-full bg-[#CCFBF1] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
                        {course.partAWeightPct} Part A
                      </span>
                    </div>
                    <h4 className="font-heading text-lg font-bold text-[#1C1917]">
                      {course.name}
                    </h4>
                    <p className="font-mono text-[11px] text-stone-500">
                      Cr Hr: {course.creditHours} · Pre-req: {course.prerequisites}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleDomain(idx)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:underline"
                    >
                      <span>{isOpen ? 'Hide course outline' : 'View course outline'}</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3 text-xs text-stone-700 leading-relaxed">
                        {course.outline}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SUPPLEMENTARY PRACTICE CATEGORIES (EXISTING QUESTION BANK) */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-stone-500 inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#EA580C]" />
            Supplementary Practice Bank (Legacy 2026 Categories)
          </p>
          <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
            Practice MCQs Mapped to 2027 Computing Core
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Our existing MCQ bank remains available for topic-by-topic practice as supplementary preparation. Note: the percentages below are not official NSCT 2027 weights—official 2027 weights are 75% Computing Core (10% per course) and 25% Domain Core.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUBJECT_AREAS.map((area) => (
            <Link
              key={area.id}
              href={`/practice?area=${area.id}`}
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 hover:border-[#EA580C] transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1C1917] truncate">{area.name}</p>
                <p className="text-xs text-stone-500">
                  {area.mcqCount} supplementary practice MCQs
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#EA580C]" />
            </Link>
          ))}
        </div>
      </section>

      {/* Disclaimer */}
      <p className="text-xs text-stone-500 text-center">
        Disclaimer: NSCTPreparation.com is an independent preparation platform and is not affiliated with the Higher Education Commission (HEC). Syllabus details are sourced from the{' '}
        <a
          href={OFFICIAL_HEC_2027_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-[#EA580C]"
        >
          official HEC NSCT 2027 Framework, Design and Specification PDF
        </a>
        .
      </p>
    </div>
  );
}
