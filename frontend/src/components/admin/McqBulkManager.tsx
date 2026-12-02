'use client';

import React, { useMemo, useState } from 'react';
import { Trash2, Upload, FileJson, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import {
  BulkMcqPayloadItem,
  adminBulkUploadMcqs,
  adminClearMcqs,
  adminDeduplicateMcqs,
  adminDeleteMcq,
} from '@/lib/api-client';
import { Difficulty, MCQItem, SubjectArea } from '@/types/nsct';
import { cn } from '@/lib/cn';

export function McqBulkManager({
  categories,
  mcqs,
  onRefresh,
}: {
  categories: SubjectArea[];
  mcqs: MCQItem[];
  onRefresh: () => Promise<void>;
}) {
  const defaultArea = categories[0]?.id || 'problem-solving';
  const [targetAreaId, setTargetAreaId] = useState<string>(defaultArea);
  const [jsonText, setJsonText] = useState('');
  const [filterArea, setFilterArea] = useState('all');
  const [saving, setSaving] = useState(false);
  const [deduping, setDeduping] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const countByArea = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of mcqs) {
      map[q.areaId] = (map[q.areaId] ?? 0) + 1;
    }
    return map;
  }, [mcqs]);

  const selectedCategory = categories.find((c) => c.id === targetAreaId) ?? categories[0];
  const selectedCategoryCount = selectedCategory ? countByArea[selectedCategory.id] ?? 0 : 0;

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.toLowerCase().endsWith('.csv')) {
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const dataLines = lines[0]?.toLowerCase().startsWith('areaid') ? lines.slice(1) : lines;
      const parsed: BulkMcqPayloadItem[] = dataLines.map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        return {
          areaId: targetAreaId,
          topic: cols[1] || selectedCategory?.topics[0] || 'General',
          difficulty: (cols[2] as Difficulty) || 'Moderate',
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
          id: 1,
          question: 'Which keyword is used to define a function in Python?',
          options: ['function', 'def', 'fun', 'define'],
          answer: 'def',
        },
        {
          id: 2,
          question: 'Which data type is used to store True or False?',
          options: ['int', 'str', 'bool', 'float'],
          answer: 'bool',
        },
      ],
    };
    setJsonText(JSON.stringify(sample, null, 2));
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const parsed = JSON.parse(jsonText);
      const items: BulkMcqPayloadItem[] = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.questions)
        ? parsed.questions
        : null;
      if (!items) {
        throw new Error('JSON must be an array of MCQs or an object with a "questions" array.');
      }
      const res = await adminBulkUploadMcqs(items, targetAreaId);
      const dupText =
        res.duplicateCount > 0 ? ` (${res.duplicateCount} duplicate(s) skipped)` : '';
      setFeedback({
        type: 'ok',
        text: `Uploaded ${res.insertedCount} MCQ(s) into ${selectedCategory?.name ?? targetAreaId}${dupText}. Total live questions: ${res.totalMcqs}.`,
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

  const handleRemoveDuplicates = async () => {
    setFeedback(null);
    setDeduping(true);
    try {
      const res = await adminDeduplicateMcqs(filterArea);
      setFeedback({
        type: 'ok',
        text:
          res.removedCount > 0
            ? `Removed ${res.removedCount} duplicate MCQ(s). Total live questions: ${res.totalMcqs}.`
            : 'No duplicate MCQs found.',
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to remove duplicates.',
      });
    } finally {
      setDeduping(false);
    }
  };

  const handleDeleteMcq = async (id: string) => {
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

  const handleClearCategoryMcqs = async (areaIdToClear: string, countToClear: number) => {
    const label =
      areaIdToClear === 'all'
        ? `ALL ${countToClear} MCQs across all categories`
        : `${countToClear} MCQs in ${categories.find((c) => c.id === areaIdToClear)?.name ?? areaIdToClear}`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) {
      return;
    }
    setFeedback(null);
    setClearing(true);
    try {
      const res = await adminClearMcqs(areaIdToClear);
      setFeedback({
        type: 'ok',
        text: `Deleted ${res.removedCount} MCQ(s). Total live questions: ${res.totalMcqs}.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete MCQs.',
      });
    } finally {
      setClearing(false);
    }
  };

  const visibleMcqs =
    filterArea === 'all' ? mcqs : mcqs.filter((q) => q.areaId === filterArea);

  return (
    <div className="space-y-8">
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-[#F3ECE1] pb-4 space-y-1">
          <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
            Bulk Upload MCQs
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Select the target category first, then upload MCQs in bulk via JSON or CSV. Duplicate questions are automatically skipped.
          </p>
        </div>

        <form onSubmit={handleBulkSubmit} className="space-y-5">
          {/* Step 1: Category Selection + Count */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label
                htmlFor="bulk-target-category"
                className="text-xs font-bold uppercase tracking-wider text-stone-600"
              >
                1. Which category are you uploading MCQs to?
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-mono text-xs font-bold text-[#9A3412] w-fit">
                  {selectedCategory?.shortName}: {selectedCategoryCount} / 200 MCQs
                </span>
                <button
                  type="button"
                  onClick={() => handleClearCategoryMcqs(targetAreaId, selectedCategoryCount)}
                  disabled={clearing || selectedCategoryCount === 0}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Category MCQs ({selectedCategoryCount})</span>
                </button>
              </div>
            </div>
            <select
              id="bulk-target-category"
              value={targetAreaId}
              onChange={(e) => setTargetAreaId(e.target.value)}
              className="w-full rounded-xl border border-[#E7E0D6] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({countByArea[c.id] ?? 0} / 200 MCQs)
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: JSON / CSV Bulk Input */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 text-xs font-bold text-[#1C1917] cursor-pointer hover:border-[#EA580C]">
                <FileJson className="h-4 w-4 text-[#EA580C]" />
                <span>Import .json / .csv file</span>
                <input
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={loadSampleJson}
                className="text-xs font-bold text-[#EA580C] underline underline-offset-4"
              >
                Load 2-MCQ Sample Template
              </button>
            </div>
            <textarea
              rows={10}
              required
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              placeholder='{"questions":[{"id":1,"question":"Which keyword is used to define a function in Python?","options":["function","def","fun","define"],"answer":"def"}]}'
              className="w-full rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 font-mono text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          {feedback && (
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold',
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
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-7 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>{saving ? 'Uploading...' : `Upload Bulk MCQs to ${selectedCategory?.shortName ?? 'Category'}`}</span>
          </button>
        </form>
      </div>

      {/* Live Question Bank Table */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-heading text-xl font-bold text-[#1C1917]">
            Live Question Bank ({visibleMcqs.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRemoveDuplicates}
              disabled={deduping || visibleMcqs.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-[#FFEDD5] px-4 py-2 text-xs font-bold text-[#9A3412] hover:bg-[#EA580C] hover:text-white transition-colors disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{deduping ? 'Checking...' : 'Delete Duplicates'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleClearCategoryMcqs(filterArea, visibleMcqs.length)}
              disabled={clearing || visibleMcqs.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{clearing ? 'Deleting...' : `Delete All (${visibleMcqs.length})`}</span>
            </button>
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 text-xs font-semibold text-[#1C1917]"
            >
              <option value="all">All Categories ({mcqs.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName} ({countByArea[c.id] ?? 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        {visibleMcqs.length === 0 ? (
          <p className="text-sm text-stone-500 py-4">
            No MCQs in this category yet. Use Bulk Upload above to add questions.
          </p>
        ) : (
          <div className="divide-y divide-[#F3ECE1]">
            {visibleMcqs.map((q) => (
              <div key={q.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[#9A3412]">
                      {q.areaName}
                    </span>
                    <span className="rounded-full border border-[#E7E0D6] px-2.5 py-0.5 text-stone-600">
                      {q.difficulty}
                    </span>
                    <span className="font-mono text-stone-400">Answer: {q.correctLabel}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#1C1917]">{q.question}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMcq(q.id)}
                  title="Delete MCQ"
                  className="rounded-lg p-1.5 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
