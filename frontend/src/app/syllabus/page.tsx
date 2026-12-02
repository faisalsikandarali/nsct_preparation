'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight, BookOpen } from 'lucide-react';
import { fetchSyllabus } from '@/lib/api-client';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { SubjectArea } from '@/types/nsct';
import { cn } from '@/lib/cn';

export default function SyllabusPage() {
  const [areas, setAreas] = useState<SubjectArea[]>(SUBJECT_AREAS);
  const [selectedAreaId, setSelectedAreaId] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSyllabus({
      area: selectedAreaId === 'all' ? undefined : selectedAreaId,
      q: query || undefined,
    })
      .then((res) => {
        if (active) setAreas(res.areas);
      })
      .catch(() => {
        if (active) setAreas(SUBJECT_AREAS);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAreaId, query]);

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E7E0D6]">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
            <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
            10 Areas · 149 Official Topics
          </span>
          <h1 className="h2-spec text-[#1C1917]">HEC NSCT Syllabus &amp; Weights</h1>
          <p className="text-base text-stone-600 leading-relaxed">
            Browse every official subject area, inspect its exact percentage weight in the paper, and jump straight into targeted topic practice.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics (e.g. Dijkstra, BCNF)..."
            aria-label="Search syllabus topics"
            className="w-full rounded-full border border-[#E7E0D6] bg-white pl-10 pr-4 py-2.5 text-sm text-[#1C1917] placeholder:text-stone-400 focus:border-[#EA580C] focus:outline-none"
          />
        </div>
      </div>

      {/* Area filter pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedAreaId('all')}
          className={cn(
            'rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition-colors',
            selectedAreaId === 'all'
              ? 'bg-[#EA580C] text-white border-[#EA580C]'
              : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
          )}
        >
          All Areas
        </button>
        {SUBJECT_AREAS.map((area) => (
          <button
            key={area.id}
            type="button"
            onClick={() => setSelectedAreaId(area.id)}
            className={cn(
              'rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition-colors',
              selectedAreaId === area.id
                ? 'bg-[#EA580C] text-white border-[#EA580C]'
                : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
            )}
          >
            {area.shortName} ({area.weight}%)
          </button>
        ))}
      </div>

      {loading && areas.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-10 text-center text-sm text-stone-500">
          Loading syllabus areas...
        </div>
      ) : areas.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-10 text-center space-y-3">
          <p className="font-heading text-xl font-bold text-[#1C1917]">No matching topics found</p>
          <p className="text-sm text-stone-600">Try clearing your search or selecting All Areas.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {areas.map((area) => (
            <article
              key={area.id}
              className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm hover:border-orange-300 hover:shadow-elevated transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-stone-400">
                      {area.topicCount} Topics · {area.mcqCount} MCQs
                    </p>
                    <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#1C1917]">
                      {area.name}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 font-mono text-sm font-bold text-[#9A3412]">
                    {area.weight}%
                  </span>
                </div>

                <p className="text-sm text-stone-600 leading-relaxed">{area.description}</p>

                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2.5">
                    Included Topics
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {area.topics.map((topic) => (
                      <li
                        key={topic}
                        className="rounded-lg border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-1 text-xs font-medium text-stone-700"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-500">
                  Paper allocation: ~{area.weight} / 100 questions
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/practice/${area.id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
                  >
                    <span>Topic Guide</span>
                  </Link>
                  <Link
                    href={`/practice?area=${area.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
                  >
                    <span>Practice area</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
