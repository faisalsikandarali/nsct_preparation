'use client';

import React, { useState } from 'react';
import { FolderPlus, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import { adminCreateCategory, adminDeleteCategory } from '@/lib/api-client';
import { SubjectArea } from '@/types/nsct';

export function CategoryManager({
  categories,
  onRefresh,
}: {
  categories: SubjectArea[];
  onRefresh: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [weight, setWeight] = useState('5');
  const [description, setDescription] = useState('');
  const [topicsRaw, setTopicsRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const topics = topicsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await adminCreateCategory({
        name,
        shortName: shortName || name,
        weight: Number(weight) || 5,
        description,
        topics: topics.length > 0 ? topics : ['Core Concepts'],
      });
      setMessage({
        type: 'ok',
        text: `Category "${res.category.name}" created and synced to Syllabus & Practice.`,
      });
      setName('');
      setShortName('');
      setDescription('');
      setTopicsRaw('');
      await onRefresh();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to create category.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setMessage(null);
    try {
      await adminDeleteCategory(id);
      await onRefresh();
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete category.',
      });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-5 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4 h-fit"
      >
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">Add New Category</h2>
          <p className="text-xs text-stone-500">
            Categories appear immediately in Bulk MCQ Upload, Syllabus, and Practice filters.
          </p>
        </div>

        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category Name (e.g. Cloud & DevOps)"
          className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            placeholder="Short label"
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />
          <input
            type="number"
            min={1}
            max={100}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="Weight %"
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />
        </div>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description..."
          className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
        />

        <input
          type="text"
          value={topicsRaw}
          onChange={(e) => setTopicsRaw(e.target.value)}
          placeholder="Topics (comma-separated, e.g. Docker, Kubernetes, CI/CD)"
          className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
        />

        {message && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
              message.type === 'ok'
                ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                : 'border-red-200 bg-red-50 text-[#DC2626]'
            }`}
          >
            {message.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
        >
          <FolderPlus className="h-4 w-4" />
          <span>{saving ? 'Creating...' : 'Create Category'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-heading text-xl font-bold text-[#1C1917]">
          All Categories ({categories.length})
        </h2>
        <div className="divide-y divide-[#F3ECE1]">
          {categories.map((cat) => (
            <div key={cat.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="font-semibold text-sm text-[#1C1917]">{cat.name}</p>
                <p className="text-xs text-stone-500">
                  Slug: <code>{cat.id}</code> · {cat.topicCount} topics
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-2.5 py-0.5 font-mono text-xs font-bold text-[#9A3412]">
                  {cat.weight}%
                </span>
                <span className="rounded-full border border-[#E7E0D6] px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                  {cat.liveMcqCount ?? 0} live MCQs
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  title="Delete category"
                  className="rounded-lg p-1.5 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
