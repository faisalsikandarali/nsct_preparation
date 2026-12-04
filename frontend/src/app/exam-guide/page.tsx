import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  PenTool,
  ShieldCheck,
} from 'lucide-react';
import {
  OFFICIAL_HEC_2027_PDF_URL,
  PART_B_BANDS_2027,
  PART_B_CRITERIA_2027,
} from '@/lib/nsct-2027-data';
import { SITE_URL } from '@/lib/seo';

const EXAM_GUIDE_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'NSCT 2027 Exam Guide', item: `${SITE_URL}/exam-guide` },
      ],
    },
    {
      '@type': 'HowTo',
      name: 'How to Prepare for HEC NSCT 2027 in Pakistan',
      description:
        'Step-by-step preparation workflow for the HEC National Skill Competency Test (NSCT 2027) covering Part A (Computing Core + BS Domain Core MCQs) and Part B (Prompt Writing).',
      totalTime: 'P6W',
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Review Official Syllabus & Domain Core Weights',
          url: `${SITE_URL}/syllabus`,
          text: 'Check the 10 Computing Core courses (75% of Part A) and your BS programme’s 3 Domain Core courses (25% of Part A).',
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Study Core Lessons in the Learning Center',
          url: `${SITE_URL}/learn`,
          text: 'Master high-yield concepts, code snippets, and formulas across all 10 Computing Core subjects.',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Drill Subject-Wise & Difficulty-Filtered MCQs',
          url: `${SITE_URL}/practice`,
          text: 'Practice Easy, Moderate, and Difficult MCQs with instant verified explanations.',
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Attempt Weighted 2-Hour CBT Mock Exams',
          url: `${SITE_URL}/mock-test`,
          text: 'Simulate the real Virtual University CBT exam environment tailored to your BS degree programme.',
        },
        {
          '@type': 'HowToStep',
          position: 5,
          name: 'Practice Part B Prompt Writing (C1–C5 Rubric)',
          url: `${SITE_URL}/prompt-practice`,
          text: 'Write 300–600 word technical engineering prompts in 30 minutes and review instant C1–C5 feedback.',
        },
      ],
    },
  ],
};

export default function ExamGuidePage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(EXAM_GUIDE_SCHEMA) }}
      />
      {/* Header */}
      <div className="space-y-4 pb-8 border-b border-[#E7E0D6]">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
          <FileText className="h-3.5 w-3.5 text-[#EA580C]" />
          Upcoming HEC NSCT 2027 Blueprint
        </span>
        <h1 className="h2-spec text-[#1C1917]">
          HEC NSCT 2027 Exam Guide — Part A, Part B &amp; Paper Pattern
        </h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-3xl leading-relaxed">
          Everything 7th and 8th semester computing students need to know about the official NSCT 2027 two-part specification: total sitting duration, Part A MCQ split, Part B prompt-writing rubric, and preparation workflow.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={OFFICIAL_HEC_2027_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
          >
            <span>Read Official HEC 2027 PDF</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/syllabus"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors"
          >
            <span>Explore 2027 Syllabus</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-[20px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 text-[#FAF6F0] space-y-2 shadow-elevated">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Total Sitting
          </p>
          <p className="font-heading text-3xl font-bold">2h 30m</p>
          <p className="text-sm text-stone-300">
            Taken in one sitting: Part A (2 hours) followed by Part B (30 minutes).
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
            Part A · MCQs (2 Hours)
          </p>
          <p className="font-heading text-3xl font-bold text-[#1C1917]">~50–70 MCQs</p>
          <p className="text-sm text-stone-600">
            Four options (A–D), one correct answer, equal marks, no negative marking (CBT).
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488] inline-flex items-center gap-1.5">
            <PenTool className="h-3.5 w-3.5" /> Part B · Prompt Writing
          </p>
          <p className="font-heading text-3xl font-bold text-[#1C1917]">30 Min · 100 Marks</p>
          <p className="text-sm text-stone-600">
            One realistic scenario; write a detailed prompt (300–600 words soft guidance).
          </p>
        </div>
      </div>

      {/* Exam Timeline */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
          Single-Sitting Exam Timeline (2 Hours 30 Minutes)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-5 space-y-1.5">
            <p className="font-mono text-xs font-bold text-[#EA580C]">0:00 – 1:30 (Approx.)</p>
            <h3 className="font-heading text-lg font-bold text-[#1C1917]">
              Part A · Section I (75%)
            </h3>
            <p className="text-xs sm:text-sm text-stone-600">
              10 Computing Core courses (10% each in Section I). Common to all BS computing candidates.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-5 space-y-1.5">
            <p className="font-mono text-xs font-bold text-[#0D9488]">Up to 2:00</p>
            <h3 className="font-heading text-lg font-bold text-[#1C1917]">
              Part A · Section II (25%)
            </h3>
            <p className="text-xs sm:text-sm text-stone-600">
              3 Domain Core courses (~8.33% of Part A each) matching your registered BS programme.
            </p>
          </div>
          <div className="rounded-2xl border border-teal-200 bg-[#CCFBF1]/45 p-5 space-y-1.5">
            <p className="font-mono text-xs font-bold text-[#115E59]">Final 30 Minutes</p>
            <h3 className="font-heading text-lg font-bold text-[#1C1917]">
              Part B · Prompt Writing
            </h3>
            <p className="text-xs sm:text-sm text-stone-700">
              Typed plain-text prompt on a locked-down exam client (no internet or AI access).
            </p>
          </div>
        </div>
      </div>

      {/* Part A Details */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
          Part A — MCQ Assessment Specifications
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-[#F3ECE1]">
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917] w-48">Duration</th>
                <td className="py-3 text-stone-700">2 hours (Computer-Based Test)</td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Number of Questions</th>
                <td className="py-3 text-stone-700">Approximately 50–70 MCQs (single best answer, options A–D)</td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Marking</th>
                <td className="py-3 text-stone-700">Equal marks per question; no negative marking</td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Section I (75%)</th>
                <td className="py-3 text-stone-700">
                  10 Computing Core courses — 10% weight each in Section I (7.5% of Part A each)
                </td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Section II (25%)</th>
                <td className="py-3 text-stone-700">
                  3 Domain Core courses of your BS programme (~8.33% of Part A each; confirmed at registration)
                </td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Code &amp; Tools</th>
                <td className="py-3 text-stone-700">
                  C/C++, Java, Python, and standard SQL only. Calculators are not allowed and not needed.
                </td>
              </tr>
              <tr>
                <th className="py-3 pr-4 font-semibold text-[#1C1917]">Cognitive Mix</th>
                <td className="py-3 text-stone-700">
                  Understand (25%), Apply (30%), Analyze (25%), Evaluate (20%) across Seoul Accord GA2–GA5.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Part B Prompt Writing & Rubric */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-2">
          <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
            Part B — Prompt-Writing Task &amp; Evaluation Rubric (100 Marks)
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Candidates receive one realistic, deliberately messy computing scenario and 30 minutes to write a detailed prompt instructing an AI assistant. <strong className="text-[#1C1917]">Your written prompt is evaluated—not an AI answer.</strong> There is no internet or AI access during the exam. Expected length is 300–600 words as soft guidance; marks are awarded for coverage, not word count.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                <th className="py-3 pr-4">Criterion</th>
                <th className="py-3 pr-4">GA</th>
                <th className="py-3 pr-4">Marks</th>
                <th className="py-3">What Examiners Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE1]">
              {PART_B_CRITERIA_2027.map((c) => (
                <tr key={c.code}>
                  <td className="py-3.5 pr-4 font-bold text-[#1C1917]">
                    {c.code}. {c.name}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-[#0D9488] font-bold">{c.ga}</td>
                  <td className="py-3.5 pr-4">
                    <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-2.5 py-0.5 font-mono text-xs font-bold text-[#9A3412]">
                      {c.marks}
                    </span>
                  </td>
                  <td className="py-3.5 text-stone-600">{c.focus}</td>
                </tr>
              ))}
              <tr className="bg-[#FAF6F0] font-bold">
                <td className="py-3 pr-4 text-[#1C1917]" colSpan={2}>
                  Total Part B Score
                </td>
                <td className="py-3 pr-4 font-mono text-[#EA580C]">100</td>
                <td className="py-3 text-xs text-stone-500 font-normal">
                  Recorded separately from Part A
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="font-heading text-lg font-bold text-[#1C1917]">
            Published Part B Performance Bands
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PART_B_BANDS_2027.map((b) => (
              <div
                key={b.band}
                className={`rounded-xl border p-3.5 text-center space-y-1 ${b.tone}`}
              >
                <p className="font-mono text-lg font-bold">{b.range}</p>
                <p className="text-xs font-bold uppercase tracking-wider">{b.band}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-stone-500">
            Note: These four bands apply specifically to the published Part B prompt-writing rubric. HEC has not published a separate fixed Part A pass mark in this specification.
          </p>
        </div>
      </div>

      {/* 2026 vs 2027 Quick Comparison */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
          Key Updates: NSCT 2026 vs NSCT 2027
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                <th className="py-3 pr-4">Aspect</th>
                <th className="py-3 pr-4">Previous Format</th>
                <th className="py-3">Official NSCT 2027 Format</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE1]">
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1C1917]">Duration</td>
                <td className="py-3 pr-4 text-stone-500">2 hours (MCQs only)</td>
                <td className="py-3 font-semibold text-[#0D9488]">2 hours 30 minutes (Part A 2h + Part B 30m)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1C1917]">Part A MCQs</td>
                <td className="py-3 pr-4 text-stone-500">Single unified paper</td>
                <td className="py-3 font-semibold text-[#0D9488]">~50–70 MCQs (75% Computing Core + 25% Domain Core)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1C1917]">Core Weights</td>
                <td className="py-3 pr-4 text-stone-500">Unequal topic weights</td>
                <td className="py-3 font-semibold text-[#0D9488]">Equal 10% across 10 Core courses (includes AI)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#1C1917]">Part B</td>
                <td className="py-3 pr-4 text-stone-500">Not included</td>
                <td className="py-3 font-semibold text-[#0D9488]">30-min Prompt Writing (100 marks, C1–C5 rubric)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Preparation Tips */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
          Preparation Strategy for NSCT 2027
        </h2>
        <ul className="space-y-3.5">
          {[
            'Cover all 10 Computing Core courses equally—each carries 10% of Section I (7.5% of Part A), including Artificial Intelligence and Information Security.',
            'Verify your registered BS programme on the Syllabus page and revise its 3 Domain Core courses thoroughly (25% of Part A).',
            'Practice reading short C/C++, Java, Python, and SQL snippets by hand without relying on a calculator or IDE.',
            'For Part B, practice framing messy real-world problems into structured prompts covering sub-systems, root causes, stakeholder conflicts, degraded modes, and tool limitations (300–600 words).',
          ].map((tip) => (
            <li key={tip} className="flex items-start gap-3 text-sm sm:text-base text-stone-700">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0D9488] mt-0.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div className="pt-4 flex flex-wrap gap-3">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
          >
            <span>Practice Core MCQs</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/syllabus"
            className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC4] bg-[#FAF6F0] px-6 py-3 text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
          >
            <span>View 2027 Syllabus</span>
          </Link>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 text-xs text-stone-600 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
        <p>
          <strong>Disclaimer:</strong> NSCTPreparation.com is an independent preparation platform and is not affiliated with the Higher Education Commission (HEC). All 2027 exam specifications are referenced from the{' '}
          <a
            href={OFFICIAL_HEC_2027_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-[#EA580C] font-semibold"
          >
            official HEC NSCT 2027 Framework, Design and Specification PDF
          </a>
          .
        </p>
      </div>
    </div>
  );
}
