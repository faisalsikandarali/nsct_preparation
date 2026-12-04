'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileJson,
  Layers,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BulkMcqPayloadItem,
  adminBulkUploadMcqs,
  adminClearMcqs,
  adminDeduplicateMcqs,
  adminDeleteMcq,
  adminTrimMcqs,
} from '@/lib/api-client';
import { LEARNING_COURSES } from '@/lib/learn-curriculum';
import { Difficulty, MCQItem, SubjectArea } from '@/types/nsct';
import { cn } from '@/lib/cn';

const DOMAIN_PROGRAMMES: Array<{
  code: string;
  name: string;
  courses: Array<{ id: string; name: string }>;
}> = [
  {
    code: 'CS',
    name: 'Computer Science',
    courses: [
      { id: 'cs-compiler-construction', name: 'Compiler Construction' },
      { id: 'cs-computer-architecture', name: 'Computer Architecture' },
      { id: 'cs-parallel-distributed-computing', name: 'Parallel and Distributed Computing' },
    ],
  },
  {
    code: 'SE',
    name: 'Software Engineering',
    courses: [
      { id: 'se-software-design-architecture', name: 'Software Design & Architecture' },
      { id: 'se-software-quality-engineering', name: 'Software Quality Engineering' },
      { id: 'se-software-project-management', name: 'Software Project Management' },
    ],
  },
  {
    code: 'AI',
    name: 'Artificial Intelligence',
    courses: [
      { id: 'ai-machine-learning', name: 'Machine Learning' },
      { id: 'ai-computer-vision', name: 'Computer Vision' },
      { id: 'ai-knowledge-representation-reasoning', name: 'Knowledge Representation and Reasoning' },
    ],
  },
  {
    code: 'DS',
    name: 'Data Science',
    courses: [
      { id: 'ds-data-warehousing-bi', name: 'Data Warehousing & Business Intelligence' },
      { id: 'ds-data-mining', name: 'Data Mining' },
      { id: 'ds-big-data-analytics', name: 'Big Data Analytics' },
    ],
  },
  {
    code: 'CY',
    name: 'Cyber Security',
    courses: [
      { id: 'cy-network-security', name: 'Network Security' },
      { id: 'cy-information-assurance', name: 'Information Assurance' },
      { id: 'cy-digital-forensics', name: 'Digital Forensics' },
    ],
  },
  {
    code: 'BI',
    name: 'Bioinformatics',
    courses: [
      { id: 'bi-bioinformatics-algorithms', name: 'Bioinformatics Algorithms' },
      { id: 'bi-computational-genomics', name: 'Computational Genomics' },
      { id: 'bi-computational-biology', name: 'Computational Biology' },
    ],
  },
  {
    code: 'ISY',
    name: 'Information Systems',
    courses: [
      { id: 'isy-enterprise-systems', name: 'Enterprise Systems' },
      { id: 'isy-business-process-engineering', name: 'Business Process Engineering' },
      { id: 'isy-it-audit-control', name: 'IT Audit and Control' },
    ],
  },
  {
    code: 'MG',
    name: 'Multimedia & Gaming',
    courses: [
      { id: 'mg-computer-graphics', name: 'Computer Graphics' },
      { id: 'mg-game-design-development', name: 'Game Design and Development' },
      { id: 'mg-computer-animation', name: 'Computer Animation' },
    ],
  },
  {
    code: 'IT',
    name: 'Information Technology',
    courses: [
      { id: 'it-system-network-administration', name: 'System & Network Administration' },
      { id: 'it-cloud-computing', name: 'Cloud Computing' },
      { id: 'it-it-infrastructure', name: 'IT Infrastructure' },
    ],
  },
  {
    code: 'CE',
    name: 'Computer Engineering',
    courses: [
      { id: 'ce-digital-logic-design', name: 'Digital Logic Design' },
      { id: 'ce-computer-architecture', name: 'Computer Architecture' },
      { id: 'ce-embedded-systems', name: 'Embedded Systems' },
    ],
  },
];

const AREA_TO_COURSE_ID: Record<string, string> = {
  'programming-fundamentals': 'programming-fundamentals',
  'object-oriented-programming': 'object-oriented-programming',
  'database-systems': 'database-systems',
  'data-structures': 'data-structures',
  'analysis-of-algorithms': 'analysis-of-algorithms',
  'operating-systems': 'operating-systems',
  'computer-networks': 'computer-networks',
  'software-engineering': 'software-engineering',
  'information-security': 'information-security',
  'artificial-intelligence': 'artificial-intelligence',
  'problem-solving': 'analysis-of-algorithms',
  'databases': 'database-systems',
  'web-development': 'information-security',
  'cyber-security': 'information-security',
};

export function McqBulkManager({
  categories,
  mcqs,
  onRefresh,
}: {
  categories: SubjectArea[];
  mcqs: MCQItem[];
  onRefresh: () => Promise<void>;
}) {
  const defaultArea = categories[0]?.id || 'programming-fundamentals';
  const [section, setSection] = useState<'core' | 'domain'>('core');
  const [targetAreaId, setTargetAreaId] = useState<string>(defaultArea);
  const [programmeCode, setProgrammeCode] = useState<string>('CS');
  const [domainCourseId, setDomainCourseId] = useState<string>(
    DOMAIN_PROGRAMMES[0].courses[0].id
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [customTopic, setCustomTopic] = useState<string>('');
  const [defaultDifficulty, setDefaultDifficulty] = useState<Difficulty>('Easy');

  const [jsonText, setJsonText] = useState('');
  const [filterArea, setFilterArea] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState<Difficulty | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [saving, setSaving] = useState(false);
  const [deduping, setDeduping] = useState(false);
  const [trimming, setTrimming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const countByArea = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of mcqs) {
      map[q.areaId] = (map[q.areaId] ?? 0) + 1;
      if (q.courseId && q.courseId !== q.areaId) {
        map[q.courseId] = (map[q.courseId] ?? 0) + 1;
      }
    }
    return map;
  }, [mcqs]);

  const diffBreakdownByArea = useMemo(() => {
    const map: Record<string, { Easy: number; Moderate: number; Difficult: number }> = {};
    for (const q of mcqs) {
      const key = q.areaId;
      if (!map[key]) map[key] = { Easy: 0, Moderate: 0, Difficult: 0 };
      map[key][q.difficulty] = (map[key][q.difficulty] ?? 0) + 1;
    }
    return map;
  }, [mcqs]);

  const selectedProgramme =
    DOMAIN_PROGRAMMES.find((p) => p.code === programmeCode) ?? DOMAIN_PROGRAMMES[0];
  const selectedDomainCourse =
    selectedProgramme.courses.find((c) => c.id === domainCourseId) ??
    selectedProgramme.courses[0];

  const selectedCategory =
    categories.find((c) => c.id === targetAreaId) ?? categories[0];

  const activeCourseId =
    section === 'core'
      ? AREA_TO_COURSE_ID[targetAreaId] || targetAreaId
      : selectedDomainCourse.id;

  const topicOptions = useMemo(() => {
    if (section === 'domain') {
      return [{ id: selectedDomainCourse.id, title: selectedDomainCourse.name }];
    }
    const learnCourse = LEARNING_COURSES.find((c) => c.id === activeCourseId);
    if (learnCourse) {
      const lessonItems = learnCourse.lessons.map((l) => ({
        id: l.slug,
        title: l.title,
      }));
      const plannedItems = learnCourse.plannedTopics.map((t) => ({
        id: t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        title: t,
      }));
      return [...lessonItems, ...plannedItems];
    }
    return (selectedCategory?.topics ?? []).map((t) => ({
      id: t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: t,
    }));
  }, [section, activeCourseId, selectedDomainCourse, selectedCategory]);

  const resolvedTopicObj = useMemo(() => {
    if (customTopic.trim()) {
      return {
        topicId: customTopic
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
        topic: customTopic.trim(),
      };
    }
    const matched = topicOptions.find((t) => t.id === selectedTopicId) ?? topicOptions[0];
    return matched
      ? { topicId: matched.id, topic: matched.title }
      : { topicId: '', topic: 'General' };
  }, [customTopic, selectedTopicId, topicOptions]);

  const handleProgrammeChange = (nextCode: string) => {
    setProgrammeCode(nextCode);
    const prog = DOMAIN_PROGRAMMES.find((p) => p.code === nextCode);
    if (prog?.courses[0]) {
      setDomainCourseId(prog.courses[0].id);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.toLowerCase().endsWith('.csv')) {
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const dataLines = lines[0]?.toLowerCase().startsWith('areaid')
        ? lines.slice(1)
        : lines;
      const parsed: BulkMcqPayloadItem[] = dataLines.map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        return {
          areaId: section === 'core' ? targetAreaId : selectedDomainCourse.id,
          topic: cols[1] || resolvedTopicObj.topic,
          difficulty: (cols[2] as Difficulty) || defaultDifficulty,
          question: cols[3] || '',
          optionA: cols[4] || '',
          optionB: cols[5] || '',
          optionC: cols[6] || '',
          optionD: cols[7] || '',
          correctLabel: ((cols[8] || 'A').toUpperCase() as 'A' | 'B' | 'C' | 'D'),
          explanation: cols[9] || '',
        };
      });
      setJsonText(JSON.stringify(parsed, null, 2));
    } else {
      setJsonText(text);
    }
  };

  const loadSampleJson = () => {
    const sample = {
      questions: [
        {
          question: `Sample ${defaultDifficulty} question for ${resolvedTopicObj.topic}?`,
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          answer: 'Option A',
          difficulty: defaultDifficulty,
          topic: resolvedTopicObj.topic,
          explanation: 'Short clear explanation for why Option A is correct.',
        },
      ],
    };
    setJsonText(JSON.stringify(sample, null, 2));
    setFeedback(null);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Invalid JSON syntax. Please verify brackets and quotes.',
      });
      return;
    }

    const itemsArray: BulkMcqPayloadItem[] = Array.isArray(parsed)
      ? parsed
      : parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { questions?: unknown[] }).questions)
      ? ((parsed as { questions: BulkMcqPayloadItem[] }).questions)
      : parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { items?: unknown[] }).items)
      ? ((parsed as { items: BulkMcqPayloadItem[] }).items)
      : [];

    if (itemsArray.length === 0) {
      setFeedback({
        type: 'err',
        text: 'Provide a JSON array or { "questions": [...] } with at least 1 MCQ.',
      });
      return;
    }

    const effectiveAreaId =
      section === 'core' ? targetAreaId : selectedDomainCourse.id;

    setSaving(true);
    try {
      const res = await adminBulkUploadMcqs(itemsArray, effectiveAreaId, {
        targetCourseId: activeCourseId,
        targetTopicId: resolvedTopicObj.topicId || undefined,
        targetTopic: resolvedTopicObj.topic,
        defaultDifficulty,
      });
      const skippedText =
        res.duplicateCount > 0 ? ` (${res.duplicateCount} duplicates skipped)` : '';
      setFeedback({
        type: 'ok',
        text: `Uploaded ${res.insertedCount} ${defaultDifficulty} MCQ(s) into "${resolvedTopicObj.topic}"${skippedText}. Live bank: ${res.totalMcqs} MCQs.`,
      });
      setJsonText('');
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Bulk upload failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTrimTo100 = async () => {
    if (
      !window.confirm(
        'Trim every Computing Core category to 100 MCQs max (balanced across Easy, Moderate, Difficult — ~1,000 total)? Extra MCQs will be deleted permanently.'
      )
    ) {
      return;
    }
    setTrimming(true);
    setFeedback(null);
    try {
      const res = await adminTrimMcqs(100);
      setFeedback({
        type: 'ok',
        text: `Trimmed ${res.removedCount} extra MCQ(s). Live bank now has ${res.totalMcqs} MCQs (max 100 per category).`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Trim failed.',
      });
    } finally {
      setTrimming(false);
    }
  };

  const handleDeduplicate = async () => {
    setDeduping(true);
    setFeedback(null);
    try {
      const res = await adminDeduplicateMcqs(filterArea);
      setFeedback({
        type: 'ok',
        text:
          res.removedCount > 0
            ? `Removed ${res.removedCount} duplicate MCQ(s). Live bank: ${res.totalMcqs} MCQs.`
            : `No duplicate MCQs found (${res.totalMcqs} live).`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Deduplication failed.',
      });
    } finally {
      setDeduping(false);
    }
  };

  const handleClear = async () => {
    const label =
      filterArea === 'all'
        ? 'ALL MCQs across all categories'
        : `all MCQs in "${filterArea}"`;
    if (!window.confirm(`Permanently delete ${label}?`)) return;
    setClearing(true);
    setFeedback(null);
    try {
      const res = await adminClearMcqs(filterArea);
      setFeedback({
        type: 'ok',
        text: `Deleted ${res.removedCount} MCQ(s). Remaining: ${res.totalMcqs} MCQs.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Clear failed.',
      });
    } finally {
      setClearing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteMcq(id);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete MCQ.',
      });
    }
  };

  const filteredMcqs = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return mcqs.filter((q) => {
      if (filterArea !== 'all' && q.areaId !== filterArea && q.courseId !== filterArea) {
        return false;
      }
      if (filterDifficulty !== 'All' && q.difficulty !== filterDifficulty) {
        return false;
      }
      if (
        qLower &&
        !q.question.toLowerCase().includes(qLower) &&
        !q.topic.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [mcqs, filterArea, filterDifficulty, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Bank Health & 1,000-MCQ Trim Bar */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-0.5 font-mono text-[11px] font-bold text-[#9A3412]">
              Total Bank: {mcqs.length} MCQs
            </span>
            <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
              Easy: {mcqs.filter((m) => m.difficulty === 'Easy').length} · Moderate:{' '}
              {mcqs.filter((m) => m.difficulty === 'Moderate').length} · Difficult:{' '}
              {mcqs.filter((m) => m.difficulty === 'Difficult').length}
            </span>
          </div>
          <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
            Pro MCQ Control Center (Computing Core + Domain Core + Topic-Wise)
          </h2>
          <p className="text-xs text-stone-600">
            Upload MCQs by Section, Course/BS Programme, Sub-Category/Topic, and Difficulty, or trim the Core bank to 100 MCQs/category (1,000 total).
          </p>
        </div>

        <button
          type="button"
          disabled={trimming}
          onClick={handleTrimTo100}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors disabled:opacity-50"
        >
          <Scissors className="h-3.5 w-3.5" />
          <span>
            {trimming ? 'Trimming...' : 'Trim Core Bank to 100/Category (1,000)'}
          </span>
        </button>
      </div>

      {/* Section II BS Programme Readiness Strip */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-bold text-[#1C1917] flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#EA580C]" />
            <span>BS Domain Core Coverage (Section II · Target 15+ MCQs per Programme)</span>
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {DOMAIN_PROGRAMMES.map((prog) => {
            const totalForProg = prog.courses.reduce(
              (sum, c) => sum + (countByArea[c.id] ?? 0),
              0
            );
            return (
              <button
                key={prog.code}
                type="button"
                onClick={() => {
                  setSection('domain');
                  handleProgrammeChange(prog.code);
                }}
                className={cn(
                  'rounded-xl border p-2.5 text-center transition-colors',
                  totalForProg >= 15
                    ? 'border-teal-200 bg-[#CCFBF1]/50 text-[#115E59]'
                    : 'border-[#E7E0D6] bg-[#FAF6F0] text-[#1C1917] hover:border-[#EA580C]'
                )}
              >
                <p className="font-mono text-xs font-bold">{prog.code}</p>
                <p className="font-mono text-[11px]">{totalForProg}/15</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 4-Level Upload Form */}
        <form
          onSubmit={handleBulkSubmit}
          className="lg:col-span-5 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-heading text-lg font-bold text-[#1C1917]">
                Topic &amp; Difficulty MCQ Uploader
              </h3>
              <p className="text-xs text-stone-500">
                Up to 200 MCQs per batch (JSON or CSV).
              </p>
            </div>
            <button
              type="button"
              onClick={loadSampleJson}
              className="rounded-lg border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-1.5 text-[11px] font-bold text-[#1C1917] hover:border-[#EA580C]"
            >
              Load Sample
            </button>
          </div>

          {/* 1. Section Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSection('core')}
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                section === 'core'
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6]'
              )}
            >
              Sec I: Computing Core
            </button>
            <button
              type="button"
              onClick={() => setSection('domain')}
              className={cn(
                'rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                section === 'domain'
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6]'
              )}
            >
              Sec II: BS Domain Core
            </button>
          </div>

          {/* 2. Course / Programme Selector */}
          {section === 'core' ? (
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-600">
                1. Computing Core Course
              </label>
              <select
                value={targetAreaId}
                onChange={(e) => {
                  setTargetAreaId(e.target.value);
                  setSelectedTopicId('');
                }}
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2.5 text-sm font-semibold text-[#1C1917]"
              >
                {categories.map((c) => {
                  const d = diffBreakdownByArea[c.id];
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} ({countByArea[c.id] ?? 0} MCQs
                      {d ? ` — E:${d.Easy}/M:${d.Moderate}/D:${d.Difficult}` : ''})
                    </option>
                  );
                })}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600">
                  1. BS Programme
                </label>
                <select
                  value={programmeCode}
                  onChange={(e) => handleProgrammeChange(e.target.value)}
                  className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2.5 text-xs font-bold text-[#1C1917]"
                >
                  {DOMAIN_PROGRAMMES.map((p) => (
                    <option key={p.code} value={p.code}>
                      BS {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-600">
                  2. Domain Course
                </label>
                <select
                  value={domainCourseId}
                  onChange={(e) => setDomainCourseId(e.target.value)}
                  className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2.5 text-xs font-bold text-[#1C1917]"
                >
                  {selectedProgramme.courses.map((dc) => (
                    <option key={dc.id} value={dc.id}>
                      {dc.name} ({countByArea[dc.id] ?? 0})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 3. Sub-Category / Topic Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-600">
              Sub-Category / Learning Topic
            </label>
            <select
              value={selectedTopicId || topicOptions[0]?.id || ''}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                setCustomTopic('');
              }}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
            >
              {topicOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Or type custom sub-category/topic (optional)..."
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1C1917]"
            />
          </div>

          {/* 4. Default Difficulty */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-600">
              Default Difficulty (applied if JSON omits difficulty)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Easy', 'Moderate', 'Difficult'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDefaultDifficulty(d)}
                  className={cn(
                    'rounded-xl border py-2 text-xs font-bold transition-colors',
                    defaultDifficulty === d
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6]'
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* File + JSON Paste */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#E7E0D6] bg-[#FAF6F0] p-3">
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <FileJson className="h-4 w-4 text-[#EA580C]" />
              <span>Import JSON or CSV</span>
            </div>
            <input
              type="file"
              accept=".json,.csv"
              onChange={handleFileImport}
              className="text-xs text-stone-600 file:mr-2 file:rounded-full file:border-0 file:bg-[#1C1917] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white cursor-pointer"
            />
          </div>

          <textarea
            rows={8}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='Paste { "questions": [...] } or JSON array here...'
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3 font-mono text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          {feedback && (
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold',
                feedback.type === 'ok'
                  ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                  : 'border-red-200 bg-red-50 text-[#DC2626]'
              )}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !jsonText.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>
              {saving
                ? 'Uploading...'
                : `Upload ${defaultDifficulty} MCQs to ${resolvedTopicObj.topic}`}
            </span>
          </button>
        </form>

        {/* Right: Filterable Bank */}
        <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-bold text-[#1C1917]">
              Live Question Bank ({filteredMcqs.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={deduping || mcqs.length === 0}
                onClick={handleDeduplicate}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-[#CCFBF1]/60 px-3 py-1.5 text-xs font-bold text-[#115E59] hover:bg-[#CCFBF1] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{deduping ? 'Cleaning...' : 'Remove Duplicates'}</span>
              </button>
              <button
                type="button"
                disabled={clearing || mcqs.length === 0}
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearing ? 'Clearing...' : 'Clear Filtered'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
            >
              <option value="all">All Categories &amp; Domains ({mcqs.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({countByArea[c.id] ?? 0})
                </option>
              ))}
              {DOMAIN_PROGRAMMES.flatMap((p) =>
                p.courses.map((dc) => (
                  <option key={dc.id} value={dc.id}>
                    [{p.code}] {dc.name} ({countByArea[dc.id] ?? 0})
                  </option>
                ))
              )}
            </select>

            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value as Difficulty | 'All')}
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Moderate">Moderate</option>
              <option value="Difficult">Difficult</option>
            </select>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or question..."
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1C1917]"
            />
          </div>

          <div className="max-h-[540px] overflow-y-auto space-y-2.5 pr-1">
            {filteredMcqs.slice(0, 120).map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="rounded-full bg-[#FFEDD5] px-2 py-0.5 text-[#9A3412]">
                      {q.areaName}
                    </span>
                    <span className="rounded-full bg-white border border-[#E7E0D6] px-2 py-0.5 text-stone-700">
                      {q.topic}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 border',
                        q.difficulty === 'Easy'
                          ? 'bg-[#CCFBF1] text-[#115E59] border-teal-200'
                          : q.difficulty === 'Difficult'
                          ? 'bg-red-50 text-[#DC2626] border-red-200'
                          : 'bg-white text-stone-600 border-[#E7E0D6]'
                      )}
                    >
                      {q.difficulty}
                    </span>
                    <span className="font-mono text-[#0D9488]">Ans: {q.correctLabel}</span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#1C1917] leading-snug">
                    {q.question}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(q.id)}
                  title="Delete MCQ"
                  className="rounded-lg p-1.5 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {filteredMcqs.length > 120 && (
              <p className="text-center text-xs text-stone-500 py-2">
                Showing first 120 of {filteredMcqs.length} matching MCQs. Use filters above to narrow down.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
