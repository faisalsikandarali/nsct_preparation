import React from 'react';
import Link from 'next/link';
import { HelpCircle, ArrowRight, ChevronDown } from 'lucide-react';

export const HOME_FAQS = [
  {
    question: 'What is the HEC National Skill Competency Test (NSCT 2027)?',
    answer:
      'The HEC National Skill Competency Test (NSCT 2027) is a standardized national computer-based test (CBT) conducted by the Higher Education Commission (HEC) Pakistan for 7th and 8th semester undergraduate computing students across 10 BS programmes, including BS Computer Science, Software Engineering, AI, Data Science, Cyber Security, Bioinformatics, Information Systems, Multimedia & Gaming, IT, and Computer Engineering.',
  },
  {
    question: 'NSCT test kya hai aur Pakistan ke students ke liye kyun zaroori hai?',
    answer:
      'HEC NSCT (National Skill Competency Test) Higher Education Commission Pakistan ka standardized computing skill test hai jo 7th aur 8th semester ke BS CS, SE, IT, AI, Data Science aur Cyber Security students ki programming, problem-solving aur AI prompt writing skills ko measure karta hai. Yeh 100% free hai aur graduates ko national skill benchmark aur industry readiness certificate deta hai.',
  },
  {
    question: 'NSCT test ki tayari kahan se aur kaise karein?',
    answer:
      'Aap HEC NSCT 2027 ki complete tayari free mein nsctpreparation.com se kar sakte hain: 1) Learning Center (/learn) mein sab 10 Computing Core aur 30 Domain Core courses step-by-step parhein, 2) Practice MCQs (/practice) se topic-wise concepts pakke karein, 3) Part A CBT Mock Test (/mock-test) mein 50–70 MCQs 120-minute timer ke sath solve karein, aur 4) Part B Prompt Writing Studio (/prompt-practice) mein 300–600 words ke C1–C5 rubric prompts ki practice karein.',
  },
  {
    question: 'What is the official HEC NSCT 2027 exam pattern and syllabus weightage?',
    answer:
      'The HEC NSCT 2027 exam lasts 2 hours 30 minutes and has two parts: Part A (2 hours, ~50–70 MCQs with no negative marking, weighted 75% across 10 Computing Core courses at 10% each and 25% across your BS programme’s 3 Domain Core courses) and Part B (30 minutes, scenario-based AI Prompt Writing of 300–600 words graded out of 100 marks across C1–C5 criteria).',
  },
  {
    question: 'NSCT 2027 registration kaise hoti hai, fee kitni hai aur eligibility kya hai?',
    answer:
      'HEC NSCT 2027 ki registration 100% free hai aur universities ke designated NSCT focal persons ke zariye hoti hai. Apne department ke focal person se enrollment verify karwayein aur roll number slip / CBT test center details ke liye official HEC portal nsct.hec.gov.pk check karein. 7th aur 8th semester ke eligible computing students January 2027 sitting aur improvement sitting mein appear ho sakte hain.',
  },
];

export function HomeFaqSection() {
  return (
    <section
      id="nsct-faq"
      aria-labelledby="nsct-faq-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 pb-10 sm:pb-14"
    >
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E7E0D6] pb-3.5">
          <div className="space-y-1 text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
              <HelpCircle className="h-3 w-3" /> Student FAQ &amp; Prep Guide
            </span>
            <h2 id="nsct-faq-heading" className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
              NSCT Test Kya Hai &amp; Tayari Kahan Se Karein?
            </h2>
          </div>
          <Link
            href="/why-nsct"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#EA580C] hover:text-[#C2410C] shrink-0 self-start sm:self-center"
          >
            <span>Full NSCT 2027 Overview</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#E7E0D6] rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/45">
          {HOME_FAQS.map((faq, idx) => (
            <details
              key={faq.question}
              open={idx === 0}
              className="group px-4 py-3 text-left"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm sm:text-base font-bold text-[#1C1917] select-none [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#EA580C] transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] sm:text-xs font-semibold">
          <Link href="/learn" className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-1 text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors">
            NSCT 2027 Learning Center
          </Link>
          <Link href="/syllabus" className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-1 text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors">
            Official 2027 Syllabus
          </Link>
          <Link href="/mock-test" className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-1 text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors">
            Part A CBT Mock Test
          </Link>
          <Link href="/prompt-practice" className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-1 text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors">
            Part B Prompt Writing Studio
          </Link>
        </div>
      </div>
    </section>
  );
}
