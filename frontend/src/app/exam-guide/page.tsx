import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, FileText } from 'lucide-react';
import { SUBJECT_AREAS } from '@/lib/nsct-data';

export default function ExamGuidePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8 py-12 sm:py-16 space-y-12">
      <div className="space-y-4 pb-8 border-b border-[#E7E0D6]">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
          <FileText className="h-3.5 w-3.5 text-[#EA580C]" />
          Candidate Reference
        </span>
        <h1 className="h2-spec text-[#1C1917]">HEC NSCT Exam Guide</h1>
        <p className="text-base sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
          Everything you need to know about the National Skill Competency Test paper structure, subject weightings, pacing, and preparation workflow.
        </p>
      </div>

      {/* Format Cards */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-[20px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 text-[#FAF6F0] space-y-2 shadow-elevated">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
            Paper Length
          </p>
          <p className="font-heading text-3xl font-bold">100 MCQs</p>
          <p className="text-sm text-stone-300">
            Single-best-answer multiple choice questions sampled across 10 computing areas.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500 inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#EA580C]" /> Time Allowed
          </p>
          <p className="font-heading text-3xl font-bold text-[#1C1917]">120 Minutes</p>
          <p className="text-sm text-stone-600">
            72 seconds per question on average—leaving 15 minutes at the end to review flagged items.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Curriculum Scope
          </p>
          <p className="font-heading text-3xl font-bold text-[#EA580C]">149 Topics</p>
          <p className="text-sm text-stone-600">
            Spanning Problem Solving, Programming, Data Structures, Databases, OS, Networks, and more.
          </p>
        </div>
      </div>

      {/* Weighting Breakdown */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">Official Subject Weights</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                <th className="py-3 pr-4">Subject Area</th>
                <th className="py-3 pr-4">Weight</th>
                <th className="py-3 pr-4">Topics</th>
                <th className="py-3">Bank Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE1]">
              {SUBJECT_AREAS.map((area) => (
                <tr key={area.id}>
                  <td className="py-3.5 pr-4 font-semibold text-[#1C1917]">{area.name}</td>
                  <td className="py-3.5 pr-4">
                    <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-2.5 py-0.5 font-mono text-xs font-bold text-[#9A3412]">
                      {area.weight}%
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 font-mono tabular-nums text-stone-600">{area.topicCount}</td>
                  <td className="py-3.5 font-mono tabular-nums text-stone-600">{area.mcqCount} MCQs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strategy Checklist */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">High-Yield Study Strategy</h2>
        <ul className="space-y-3.5">
          {[
            'Prioritize the top 4 areas first (Problem Solving, Programming, Data Structures, Databases) — together they represent 59% of the paper.',
            'Practice in untimed Study Mode until your area accuracy exceeds 80%, reading every explanation even on lucky guesses.',
            'Switch to Weighted Timed Mocks two weeks before your test date to calibrate your 72-second per-question pace.',
            'Use the Dashboard coverage matrix to clear remaining zero-attempt topics out of the 149 official topics.',
          ].map((tip) => (
            <li key={tip} className="flex items-start gap-3 text-sm sm:text-base text-stone-700">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0D9488] mt-0.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="pt-4">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
          >
            <span>Start a Weighted Mock</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
