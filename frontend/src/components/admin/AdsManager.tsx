'use client';

import React, { useState } from 'react';
import { Megaphone, Trash2, Power, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminCreateAd, adminDeleteAd, adminUpdateAd } from '@/lib/api-client';
import { emitAdsUpdated } from '@/components/ads/SiteAdSlot';
import { AdItem, AdPlacement, AdTheme } from '@/types/nsct';
import { cn } from '@/lib/cn';

export function AdsManager({
  ads,
  onRefresh,
}: {
  ads: AdItem[];
  onRefresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ctaText, setCtaText] = useState('Start Now');
  const [targetUrl, setTargetUrl] = useState('/practice');
  const [badge, setBadge] = useState('Sponsored');
  const [placement, setPlacement] = useState<AdPlacement>('top-banner');
  const [theme, setTheme] = useState<AdTheme>('lime');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      await adminCreateAd({
        title,
        description,
        ctaText,
        targetUrl,
        badge,
        placement,
        theme,
        isActive,
      });
      setMsg({
        type: 'ok',
        text: isActive
          ? 'Ad published! It is now live on the website screen.'
          : 'Ad saved as paused.',
      });
      setTitle('');
      setDescription('');
      await onRefresh();
      emitAdsUpdated();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to create ad.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (ad: AdItem) => {
    try {
      await adminUpdateAd(ad.id, { isActive: !ad.isActive });
      await onRefresh();
      emitAdsUpdated();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update ad.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteAd(id);
      await onRefresh();
      emitAdsUpdated();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete ad.',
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
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">
            Create &amp; Publish Screen Ad
          </h2>
          <p className="text-xs text-stone-500">
            Active ads appear immediately across live site screens in the selected placement.
          </p>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Company / Ad Headline (e.g. TechCorp Internship 2026)"
          className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
        />

        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short ad copy shown to students..."
          className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
            placeholder="Button text"
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs font-semibold text-[#1C1917]"
          />
          <input
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://company.com or /practice"
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1C1917]"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Company / Badge"
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
          />
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as AdPlacement)}
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-2 text-xs font-semibold text-[#1C1917]"
          >
            <option value="popup-interstitial">Website Open &amp; Test Popup</option>
            <option value="top-banner">Top Banner</option>
            <option value="practice-inline">Practice / Page Inline</option>
            <option value="footer-spotlight">Footer Spotlight</option>
          </select>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as AdTheme)}
            className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-2 text-xs font-semibold text-[#1C1917]"
          >
            <option value="lime">Terracotta Accent</option>
            <option value="dark">Deep Espresso</option>
            <option value="cream">Teal Soft</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[#EA580C]"
          />
          <span>Publish live on screen immediately</span>
        </label>

        {msg && (
          <div
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold',
              msg.type === 'ok'
                ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                : 'border-red-200 bg-red-50 text-[#DC2626]'
            )}
          >
            {msg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
        >
          <Megaphone className="h-4 w-4" />
          <span>{saving ? 'Publishing...' : 'Publish Ad'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-heading text-xl font-bold text-[#1C1917]">
          All Screen Ads ({ads.length})
        </h2>

        {ads.length === 0 ? (
          <p className="text-sm text-stone-500">No ads created yet.</p>
        ) : (
          <div className="space-y-3">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5',
                        ad.isActive
                          ? 'bg-[#CCFBF1] text-[#115E59] border border-teal-200'
                          : 'bg-stone-200 text-stone-600'
                      )}
                    >
                      {ad.isActive ? 'LIVE ON SCREEN' : 'PAUSED'}
                    </span>
                    <span className="rounded-full border border-[#E7E0D6] bg-white px-2.5 py-0.5 text-stone-600">
                      {ad.placement}
                    </span>
                  </div>
                  <p className="font-heading text-base font-bold text-[#1C1917]">{ad.title}</p>
                  <p className="text-xs text-stone-600">{ad.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(ad)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors',
                      ad.isActive
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#EA580C] border-orange-200 hover:border-[#EA580C]'
                    )}
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{ad.isActive ? 'Pause' : 'Go Live'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ad.id)}
                    title="Delete Ad"
                    className="rounded-lg p-2 text-stone-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
