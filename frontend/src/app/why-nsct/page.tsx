'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { OFFICIAL_HEC_2027_PDF_URL } from '@/lib/nsct-2027-data';
import { cn } from '@/lib/cn';

interface TestCenterCity {
  city: string;
  province: 'ICT' | 'Punjab' | 'Sindh' | 'KPK' | 'Balochistan' | 'AJK & GB';
  hubNote: string;
}

const NSCT_TEST_CITIES: TestCenterCity[] = [
  { city: 'Islamabad', province: 'ICT', hubNote: 'HEC / VU & Federal University CBT Labs' },
  { city: 'Rawalpindi', province: 'Punjab', hubNote: 'VU Regional Campuses & Designated HEIs' },
  { city: 'Lahore', province: 'Punjab', hubNote: 'Multiple VU & Public/Private University Labs' },
  { city: 'Karachi', province: 'Sindh', hubNote: 'VU Campuses & Major Engineering/CS Universities' },
  { city: 'Peshawar', province: 'KPK', hubNote: 'VU Peshawar Campuses & Partner HEI Labs' },
  { city: 'Quetta', province: 'Balochistan', hubNote: 'VU Quetta Campus & Designated University Labs' },
  { city: 'Faisalabad', province: 'Punjab', hubNote: 'VU Regional Centers & Partner Universities' },
  { city: 'Multan', province: 'Punjab', hubNote: 'VU Multan Campuses & Designated HEIs' },
  { city: 'Gujranwala', province: 'Punjab', hubNote: 'VU & Regional University CBT Centers' },
  { city: 'Sialkot', province: 'Punjab', hubNote: 'VU Campus & Designated Computing Labs' },
  { city: 'Bahawalpur', province: 'Punjab', hubNote: 'VU & Public University CBT Centers' },
  { city: 'Sargodha', province: 'Punjab', hubNote: 'VU Sargodha & Partner University Labs' },
  { city: 'Gujrat', province: 'Punjab', hubNote: 'VU & Regional HEI CBT Centers' },
  { city: 'Sahiwal', province: 'Punjab', hubNote: 'VU & Partner Campus CBT Labs' },
  { city: 'Hyderabad', province: 'Sindh', hubNote: 'VU Hyderabad & Designated University Labs' },
  { city: 'Sukkur', province: 'Sindh', hubNote: 'VU Sukkur & Regional University Centers' },
  { city: 'Larkana', province: 'Sindh', hubNote: 'VU Campus & Regional CBT Centers' },
  { city: 'Jamshoro', province: 'Sindh', hubNote: 'Public University & VU CBT Labs' },
  { city: 'Abbottabad', province: 'KPK', hubNote: 'VU Abbottabad & Partner University Labs' },
  { city: 'Mardan', province: 'KPK', hubNote: 'VU & Regional University CBT Centers' },
  { city: 'Swat / Mingora', province: 'KPK', hubNote: 'VU Campus & Designated CBT Labs' },
  { city: 'Kohat', province: 'KPK', hubNote: 'VU & Regional HEI CBT Centers' },
  { city: 'D.I. Khan', province: 'KPK', hubNote: 'VU & Public University CBT Labs' },
  { city: 'Gwadar', province: 'Balochistan', hubNote: 'Designated Regional CBT Center' },
  { city: 'Turbat', province: 'Balochistan', hubNote: 'Designated Regional CBT Center' },
  { city: 'Khuzdar', province: 'Balochistan', hubNote: 'Designated Regional CBT Center' },
  { city: 'Muzaffarabad', province: 'AJK & GB', hubNote: 'VU & AJK University CBT Labs' },
  { city: 'Mirpur (AJK)', province: 'AJK & GB', hubNote: 'VU & Regional HEI CBT Labs' },
  { city: 'Gilgit', province: 'AJK & GB', hubNote: 'VU Gilgit & Designated CBT Center' },
  { city: 'Skardu', province: 'AJK & GB', hubNote: 'Designated Regional CBT Center' },
];

const PROVINCES = ['All', 'ICT', 'Punjab', 'Sindh', 'KPK', 'Balochistan', 'AJK & GB'] as const;

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What is the HEC National Skill Competency Test (NSCT 2027)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'NSCT 2027 is a mandatory, nationwide 2-hour 30-minute Computer-Based Test (Part A: ~50–70 MCQs in 2 hours across Computing Core & BS Domain Core; Part B: 30-minute Prompt-Writing Task) launched by HEC Pakistan with MoITT, PSEB, P@SHA, and NCEAC for 7th and 8th semester computing students.',
      },
    },
    {
      '@type': 'Question',
      name: 'Who is eligible for HEC NSCT 2027 and when is it held?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'All 7th and 8th semester students across 10 BS computing programmes (CS, SE, AI, DS, CY, BI, ISY, MG, IT, CE) at HEC-recognized universities must take the test. It is held twice a year: a mandatory January sitting and a second sitting later in the year to improve scores.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where are HEC NSCT test centers located in Pakistan?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'HEC and Virtual University of Pakistan conduct NSCT across 112+ cities and 165+ computer-based test centers nationwide (serving 33,000+ students in 2026 and 100,000+ expected under mandatory NSCT 2027).',
      },
    },
  ],
};

export default function WhyNsctPage() {
  const [cityQuery, setCityQuery] = useState('');
  const [province, setProvince] = useState<(typeof PROVINCES)[number]>('All');

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    return NSCT_TEST_CITIES.filter((item) => {
      const matchProvince = province === 'All' || item.province === province;
      const matchQuery =
        !q ||
        item.city.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q) ||
        item.hubNote.toLowerCase().includes(q);
      return matchProvince && matchQuery;
    });
  }, [cityQuery, province]);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />

      {/* Hero Header */}
      <header className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-8 sm:p-12 text-[#FAF6F0] shadow-elevated space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-bold text-white">
            Upcoming HEC NSCT 2027 · Mandatory
          </span>
          <span className="rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-teal-300">
            2 Sittings/Year · 2h 30m CBT · 112+ Cities
          </span>
        </div>

        <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] max-w-4xl">
          Why HEC NSCT 2027? Eligibility, Sittings, Benefits &amp; Test Centers
        </h1>
        <p className="text-base sm:text-lg text-stone-300 max-w-3xl leading-relaxed">
          The <strong className="text-white">National Skill Competency Test (NSCT)</strong> is now{' '}
          <strong className="text-white">mandatory</strong> for every 7th and 8th semester BS computing student across Pakistan (100,000+ candidates expected annually), benchmarking industry readiness and Seoul Accord Graduate Attributes before graduation.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/learn"
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
          >
            <span>Open NSCT 2027 Learning Center</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={OFFICIAL_HEC_2027_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-[#FAF6F0] hover:border-orange-300 transition-colors"
          >
            <span>Official HEC 2027 PDF</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </header>

      {/* Key Facts Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Calendar,
            label: 'Sittings & Format',
            value: '2h 30m · 2 Sittings',
            note: 'Part A (2h, ~50–70 MCQs) + Part B (30m Prompt Writing). Jan main + 2nd sitting.',
          },
          {
            icon: GraduationCap,
            label: 'Mandatory Scope',
            value: '7th & 8th Semester',
            note: '10 BS programmes: CS, SE, AI, DS, CY, BI, ISY, MG, IT, CE (100,000+ expected).',
          },
          {
            icon: ShieldCheck,
            label: 'Paper Split',
            value: '75% Core + 25% BS',
            note: '10 Computing Core courses (75%) + 3 BS Domain Core courses (25%) + Part B.',
          },
          {
            icon: MapPin,
            label: 'Test Centers',
            value: '112+ Cities · 165+ Labs',
            note: '33,000+ tested in 2026 across 165 centers nationwide via VU & HEIs.',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-2"
          >
            <card.icon className="h-5 w-5 text-[#EA580C]" />
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              {card.label}
            </p>
            <p className="font-heading text-xl font-bold text-[#1C1917]">{card.value}</p>
            <p className="text-xs text-stone-600 leading-relaxed">{card.note}</p>
          </div>
        ))}
      </section>

      {/* Benefits vs Drawbacks */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[20px] border border-teal-200 bg-[#CCFBF1]/45 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#115E59]">
            <Award className="h-5 w-5 text-[#0D9488]" />
            <h2 className="font-heading text-2xl font-bold">
              Why NSCT is Necessary &amp; Its Benefits
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-[#1C1917]">
            {[
              'Nationally recognized industry-readiness skills profile shareable with Pakistani & global tech employers.',
              'Measures attainment of Seoul Accord Graduate Attributes (GA2–GA5) and 10 industry competencies for accreditation.',
              'Assesses real-world problem solving, including reviewing AI-generated code/queries and Part B prompt writing.',
              'Two equated sittings per year: January main sitting plus a second sitting to improve your score.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[20px] border border-orange-200 bg-[#FFEDD5]/55 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#9A3412]">
            <AlertTriangle className="h-5 w-5 text-[#EA580C]" />
            <h2 className="font-heading text-2xl font-bold">
              Drawbacks If You Don’t Take or Miss NSCT
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-[#1C1917]">
            {[
              'Mandatory for every 7th & 8th semester student in BS computing programmes so results are ready before 8th-semester graduation.',
              'Missing the January main sitting leaves you reliant on the second sitting before graduation.',
              'University-wise & bottom-20% institutional performance reports mean universities enforce strict participation.',
              'You miss out on a verified HEC/NCEAC competency profile & GA attainment record for employers.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Interactive City-Wise Test Centers Finder */}
      <section
        id="test-centers"
        className="rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
              <MapPin className="h-3.5 w-3.5 text-[#EA580C]" />
              100+ Cities Nationwide (HEC + Virtual University CBT Network)
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
              Find Your HEC NSCT Test Center City
            </h2>
            <p className="text-sm text-stone-600">
              Search your city or filter by province. Your exact campus address and shift timing appear on your Roll Number Slip at{' '}
              <a
                href="https://nsct.hec.gov.pk"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#EA580C] underline"
              >
                nsct.hec.gov.pk
              </a>
              .
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="search"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Search city (e.g. Lahore, Karachi)..."
              className="w-full rounded-full border border-[#E7E0D6] bg-[#FAF6F0] pl-10 pr-4 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PROVINCES.map((prov) => (
            <button
              key={prov}
              type="button"
              onClick={() => setProvince(prov)}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-bold border transition-colors',
                province === prov
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
              )}
            >
              {prov}
            </button>
          ))}
        </div>

        {filteredCities.length === 0 ? (
          <p className="text-sm text-stone-500 py-4">
            No matching city in this quick list—HEC conducts NSCT in 100+ cities via Virtual University campuses. Check your preferred city directly on{' '}
            <a
              href="https://nsct.hec.gov.pk"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#EA580C] underline"
            >
              nsct.hec.gov.pk
            </a>
            .
          </p>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredCities.map((item) => (
              <div
                key={item.city}
                className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-heading text-base font-bold text-[#1C1917]">{item.city}</p>
                  <p className="text-xs text-stone-600">{item.hubNote}</p>
                </div>
                <span className="rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 text-[11px] font-bold text-stone-600 shrink-0">
                  {item.province}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
