'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { adminSaveSitePage } from '@/lib/api-client';
import { PolicySection, SitePageDoc } from '@/types/nsct';
import { cn } from '@/lib/cn';

const FALLBACK_SECTIONS: PolicySection[] = [
  {
    heading: '1. Independent Study Platform',
    body: 'nsctpreparation is an independent study site built to help candidates prepare for the HEC National Skill Competency Test (NSCT).',
  },
];

export function PrivacyPolicyManager({
  initialPage,
  onRefresh,
}: {
  initialPage?: SitePageDoc;
  onRefresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState(initialPage?.title ?? 'Privacy Policy');
  const [subtitle, setSubtitle] = useState(
    initialPage?.subtitle ?? 'Last updated: December 2026'
  );
  const [sections, setSections] = useState<PolicySection[]>(
    initialPage?.sections?.length ? initialPage.sections : FALLBACK_SECTIONS
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!initialPage) return;
    setTitle(initialPage.title);
    setSubtitle(initialPage.subtitle);
    setSections(initialPage.sections.length ? initialPage.sections : FALLBACK_SECTIONS);
  }, [initialPage]);

  const updateSection = (idx: number, field: 'heading' | 'body', value: string) => {
    setSections((prev) =>
      prev.map((sec, i) => (i === idx ? { ...sec, [field]: value } : sec))
    );
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        heading: `${prev.length + 1}. New Policy Section`,
        body: '',
      },
    ]);
  };

  const removeSection = (idx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      await adminSaveSitePage('privacy', { title, subtitle, sections });
      setMsg({
        type: 'ok',
        text: 'Privacy Policy updated live on /privacy.',
      });
      await onRefresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save Privacy Policy.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#EA580C]" />
            Privacy Policy Editor
          </h2>
          <p className="text-sm text-[#57534E]">
            Customize the legal sections rendered live on the public Privacy Policy page.
          </p>
        </div>
        <Link
          href="/privacy"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]/50 hover:text-[#EA580C] transition-colors"
        >
          Preview /privacy <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {msg && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border p-3.5 text-sm',
            msg.type === 'ok'
              ? 'border-[#0D9488]/30 bg-[#CCFBF1]/40 text-[#0F766E]'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          )}
        >
          {msg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Page Heading
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Updated Label / Subtitle
            </label>
            <input
              type="text"
              required
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          {sections.map((sec, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#E7E0D6] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#EA580C]">
                  Section {idx + 1}
                </span>
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSection(idx)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                value={sec.heading}
                onChange={(e) => updateSection(idx, 'heading', e.target.value)}
                placeholder="Section heading"
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-bold text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
              <textarea
                rows={3}
                required
                value={sec.body}
                onChange={(e) => updateSection(idx, 'body', e.target.value)}
                placeholder="Policy details..."
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] leading-relaxed focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E0D6] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Section
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving Policy...' : 'Save Privacy Policy'}
          </button>
        </div>
      </form>
    </div>
  );
}
