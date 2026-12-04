'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Megaphone,
  Trash2,
  Power,
  CheckCircle2,
  AlertCircle,
  Code2,
  PauseCircle,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import {
  adminCreateAd,
  adminCreateAdsterraAd,
  adminDeleteAd,
  adminDeleteAdsterraAd,
  adminToggleGlobalAds,
  adminUpdateAd,
  adminUpdateAdsterraAd,
  fetchAdminAdsterraConfig,
} from '@/lib/api-client';
import { emitAdsUpdated } from '@/components/ads/SiteAdSlot';
import {
  AdItem,
  AdPlacement,
  AdsterraAdUnit,
  AdsterraFormat,
  AdsterraPlacement,
  AdTheme,
} from '@/types/nsct';
import { cn } from '@/lib/cn';

const PLACEMENT_LABELS: Record<AdsterraPlacement, string> = {
  'home-banner': 'Homepage Bottom Banner',
  'practice-interstitial': 'Practice 20-MCQ Interstitial',
  'footer-native': 'Footer Native (Test Pages)',
  'top-banner': 'Top Banner (All Pages)',
  'practice-inline': 'Practice Page Inline',
  'global-head': 'Global Site Script (Popunder / Social Bar)',
};

function parseAdsterraSnippet(raw: string): {
  format?: AdsterraFormat;
  scriptSrc?: string;
  adKey?: string;
  width?: number;
  height?: number;
  containerId?: string;
} {
  const srcMatch = raw.match(/src\s*=\s*['"]([^'"]+)['"]/i);
  let scriptSrc = srcMatch?.[1]?.trim() || '';
  if (scriptSrc.startsWith('//')) scriptSrc = `https:${scriptSrc}`;

  const keyMatch = raw.match(/['"]?key['"]?\s*:\s*['"]([a-zA-Z0-9_-]+)['"]/i);
  const widthMatch = raw.match(/['"]?width['"]?\s*:\s*(\d+)/i);
  const heightMatch = raw.match(/['"]?height['"]?\s*:\s*(\d+)/i);
  const containerMatch = raw.match(/id\s*=\s*['"](container-[a-zA-Z0-9_-]+)['"]/i);

  if (keyMatch) {
    return {
      format: 'iframe-banner',
      scriptSrc: scriptSrc || undefined,
      adKey: keyMatch[1],
      width: widthMatch ? Number(widthMatch[1]) : 320,
      height: heightMatch ? Number(heightMatch[1]) : 50,
    };
  }
  if (containerMatch) {
    return {
      format: 'native-banner',
      scriptSrc: scriptSrc || undefined,
      containerId: containerMatch[1],
    };
  }
  if (scriptSrc) {
    return {
      format: 'script-tag',
      scriptSrc,
    };
  }
  return {};
}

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

  // Adsterra & Global Ads State
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [adsterraAds, setAdsterraAds] = useState<AdsterraAdUnit[]>([]);
  const [loadingAdsterra, setLoadingAdsterra] = useState(true);
  const [togglingGlobal, setTogglingGlobal] = useState(false);

  const [rawSnippet, setRawSnippet] = useState('');
  const [detectHint, setDetectHint] = useState<string | null>(null);
  const [adstName, setAdstName] = useState('');
  const [adstPlacement, setAdstPlacement] = useState<AdsterraPlacement>('home-banner');
  const [adstFormat, setAdstFormat] = useState<AdsterraFormat>('iframe-banner');
  const [adstScriptSrc, setAdstScriptSrc] = useState('');
  const [adstKey, setAdstKey] = useState('');
  const [adstWidth, setAdstWidth] = useState('320');
  const [adstHeight, setAdstHeight] = useState('50');
  const [adstContainerId, setAdstContainerId] = useState('');
  const [adstActive, setAdstActive] = useState(true);
  const [savingAdst, setSavingAdst] = useState(false);
  const [adstMsg, setAdstMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAdsterra = useCallback(async () => {
    setLoadingAdsterra(true);
    try {
      const cfg = await fetchAdminAdsterraConfig();
      setAdsEnabled(cfg.adsEnabled);
      setAdsterraAds(cfg.ads);
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoadingAdsterra(false);
    }
  }, []);

  useEffect(() => {
    loadAdsterra();
  }, [loadAdsterra]);

  const handleGlobalToggle = async () => {
    setTogglingGlobal(true);
    setAdstMsg(null);
    try {
      const res = await adminToggleGlobalAds(!adsEnabled);
      setAdsEnabled(res.adsEnabled);
      setAdsterraAds(res.ads);
      emitAdsUpdated();
      setAdstMsg({
        type: 'ok',
        text: res.adsEnabled
          ? 'All website ads are now ON and playing for users.'
          : 'All website ads are now OFF (skipped for all users).',
      });
    } catch (err) {
      setAdstMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to toggle global ads.',
      });
    } finally {
      setTogglingGlobal(false);
    }
  };

  const handleSnippetPaste = (value: string) => {
    setRawSnippet(value);
    const parsed = parseAdsterraSnippet(value);
    if (parsed.format) {
      setAdstFormat(parsed.format);
      if (parsed.scriptSrc) setAdstScriptSrc(parsed.scriptSrc);
      if (parsed.adKey) setAdstKey(parsed.adKey);
      if (parsed.width) setAdstWidth(String(parsed.width));
      if (parsed.height) setAdstHeight(String(parsed.height));
      if (parsed.containerId) setAdstContainerId(parsed.containerId);
      setDetectHint(`Auto-detected ${parsed.format} from pasted Adsterra code.`);
    } else {
      setDetectHint(null);
    }
  };

  const handleCreateAdsterra = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdstMsg(null);
    setSavingAdst(true);
    try {
      const res = await adminCreateAdsterraAd({
        name: adstName,
        placement: adstPlacement,
        format: adstFormat,
        scriptSrc: adstScriptSrc,
        ...(adstFormat === 'iframe-banner'
          ? {
              adKey: adstKey,
              width: Number(adstWidth) || 320,
              height: Number(adstHeight) || 50,
            }
          : {}),
        ...(adstFormat === 'native-banner' ? { containerId: adstContainerId } : {}),
        isActive: adstActive,
      });
      setAdsterraAds(res.config.ads);
      setAdsEnabled(res.config.adsEnabled);
      setRawSnippet('');
      setDetectHint(null);
      setAdstName('');
      setAdstScriptSrc('');
      setAdstKey('');
      setAdstContainerId('');
      emitAdsUpdated();
      setAdstMsg({
        type: 'ok',
        text: adstActive
          ? 'Adsterra ad code added and live on the website!'
          : 'Adsterra ad code saved as paused.',
      });
    } catch (err) {
      setAdstMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save Adsterra ad.',
      });
    } finally {
      setSavingAdst(false);
    }
  };

  const handleToggleAdsterraUnit = async (unit: AdsterraAdUnit) => {
    try {
      const res = await adminUpdateAdsterraAd(unit.id, { isActive: !unit.isActive });
      setAdsterraAds(res.config.ads);
      emitAdsUpdated();
    } catch (err) {
      setAdstMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update Adsterra ad.',
      });
    }
  };

  const handleDeleteAdsterraUnit = async (id: string) => {
    try {
      const res = await adminDeleteAdsterraAd(id);
      setAdsterraAds(res.config.ads);
      emitAdsUpdated();
    } catch (err) {
      setAdstMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete Adsterra ad.',
      });
    }
  };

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
    <div className="space-y-8">
      {/* Master Global Ads Switch */}
      <div
        className={cn(
          'rounded-[20px] border p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4',
          adsEnabled
            ? 'border-teal-200 bg-[#CCFBF1]/45'
            : 'border-red-200 bg-red-50/75'
        )}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider',
                adsEnabled
                  ? 'bg-[#0D9488] text-white'
                  : 'bg-[#DC2626] text-white'
              )}
            >
              {adsEnabled ? (
                <>
                  <PlayCircle className="h-3.5 w-3.5" />
                  Website Ads: ON (Playing)
                </>
              ) : (
                <>
                  <PauseCircle className="h-3.5 w-3.5" />
                  Website Ads: OFF (Skipped)
                </>
              )}
            </span>
          </div>
          <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
            Master Ads Control
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            {adsEnabled
              ? 'All active Adsterra scripts, banners, practice interstitials, and screen ads are currently live for students and visitors.'
              : 'All ads are paused globally. Visitors and students will not see any ads or 20-MCQ ad waits until you turn ads back ON.'}
          </p>
        </div>

        <button
          type="button"
          disabled={togglingGlobal}
          onClick={handleGlobalToggle}
          className={cn(
            'shrink-0 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors disabled:opacity-50',
            adsEnabled
              ? 'bg-[#1C1917] text-white hover:bg-stone-800'
              : 'bg-[#EA580C] text-white shadow-terracottaGlow hover:bg-[#C2410C]'
          )}
        >
          <Power className="h-4 w-4" />
          <span>
            {togglingGlobal
              ? 'Updating...'
              : adsEnabled
              ? 'Turn OFF / Skip All Ads'
              : 'Turn ON Website Ads'}
          </span>
        </button>
      </div>

      {/* Adsterra Code Manager */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreateAdsterra}
          className="lg:col-span-5 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4 h-fit"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C]">
              <Code2 className="h-3.5 w-3.5" />
              <span>Adsterra Code Injection</span>
            </div>
            <h2 className="font-heading text-xl font-bold text-[#1C1917]">
              Add New Adsterra Ad
            </h2>
            <p className="text-xs text-stone-500">
              Paste your Adsterra snippet below to auto-fill key, size, script URL, or container ID, then pick a website slot.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1C1917]">
              Paste Full Adsterra Code (Optional Auto-Detect)
            </label>
            <textarea
              rows={3}
              value={rawSnippet}
              onChange={(e) => handleSnippetPaste(e.target.value)}
              placeholder='<script>atOptions = { key: "...", height: 50, width: 320 ... }</script><script src="https://..."></script>'
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 font-mono text-[11px] text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
            {detectHint && (
              <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D9488]">
                <Sparkles className="h-3 w-3" />
                {detectHint}
              </p>
            )}
          </div>

          <input
            type="text"
            required
            value={adstName}
            onChange={(e) => setAdstName(e.target.value)}
            placeholder="Ad Label (e.g. Homepage Banner 320x50)"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-stone-500 mb-1">
                Website Slot
              </label>
              <select
                value={adstPlacement}
                onChange={(e) => setAdstPlacement(e.target.value as AdsterraPlacement)}
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-2 text-xs font-semibold text-[#1C1917]"
              >
                <option value="home-banner">Homepage Bottom Banner</option>
                <option value="practice-interstitial">Practice 20-MCQ Interstitial</option>
                <option value="footer-native">Footer Native (Test Pages)</option>
                <option value="top-banner">Top Banner (All Pages)</option>
                <option value="practice-inline">Practice Page Inline</option>
                <option value="global-head">Global Script (Popunder / Social Bar)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-stone-500 mb-1">
                Ad Format
              </label>
              <select
                value={adstFormat}
                onChange={(e) => setAdstFormat(e.target.value as AdsterraFormat)}
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-2 text-xs font-semibold text-[#1C1917]"
              >
                <option value="iframe-banner">Iframe Banner (atOptions)</option>
                <option value="native-banner">Native Banner (Container + Script)</option>
                <option value="script-tag">Direct Script (Social Bar / Popunder)</option>
              </select>
            </div>
          </div>

          <input
            type="url"
            required
            value={adstScriptSrc}
            onChange={(e) => setAdstScriptSrc(e.target.value)}
            placeholder="Script URL (https://...)"
            className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 font-mono text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
          />

          {adstFormat === 'iframe-banner' && (
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={adstKey}
                onChange={(e) => setAdstKey(e.target.value)}
                placeholder="Banner Key"
                className="col-span-1 rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 font-mono text-xs text-[#1C1917]"
              />
              <input
                type="number"
                required
                min={120}
                max={1200}
                value={adstWidth}
                onChange={(e) => setAdstWidth(e.target.value)}
                placeholder="Width"
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
              />
              <input
                type="number"
                required
                min={40}
                max={900}
                value={adstHeight}
                onChange={(e) => setAdstHeight(e.target.value)}
                placeholder="Height"
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1C1917]"
              />
            </div>
          )}

          {adstFormat === 'native-banner' && (
            <input
              type="text"
              required
              value={adstContainerId}
              onChange={(e) => setAdstContainerId(e.target.value)}
              placeholder="Container ID (e.g. container-e03b6d34...)"
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 font-mono text-xs text-[#1C1917]"
            />
          )}

          <label className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={adstActive}
              onChange={(e) => setAdstActive(e.target.checked)}
              className="h-4 w-4 accent-[#EA580C]"
            />
            <span>Play live on website immediately</span>
          </label>

          {adstMsg && (
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold',
                adstMsg.type === 'ok'
                  ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                  : 'border-red-200 bg-red-50 text-[#DC2626]'
              )}
            >
              {adstMsg.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{adstMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingAdst}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50"
          >
            <Code2 className="h-4 w-4" />
            <span>{savingAdst ? 'Saving Ad Code...' : 'Save & Implement Ad'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-bold text-[#1C1917]">
              Website Adsterra Ads ({adsterraAds.length})
            </h2>
            <span className="text-xs font-semibold text-stone-500">
              {adsterraAds.filter((a) => a.isActive).length} active
            </span>
          </div>

          {loadingAdsterra ? (
            <p className="text-sm text-stone-500">Loading Adsterra units...</p>
          ) : adsterraAds.length === 0 ? (
            <p className="text-sm text-stone-500">
              No Adsterra ad codes configured yet. Paste your first code on the left.
            </p>
          ) : (
            <div className="space-y-3">
              {adsterraAds.map((unit) => (
                <div
                  key={unit.id}
                  className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5',
                          !adsEnabled
                            ? 'bg-red-100 text-[#DC2626] border border-red-200'
                            : unit.isActive
                            ? 'bg-[#CCFBF1] text-[#115E59] border border-teal-200'
                            : 'bg-stone-200 text-stone-600'
                        )}
                      >
                        {!adsEnabled
                          ? 'GLOBAL OFF'
                          : unit.isActive
                          ? 'LIVE'
                          : 'PAUSED'}
                      </span>
                      <span className="rounded-full border border-[#E7E0D6] bg-white px-2.5 py-0.5 text-stone-700">
                        {PLACEMENT_LABELS[unit.placement] || unit.placement}
                      </span>
                      <span className="rounded-full border border-[#E7E0D6] bg-white px-2.5 py-0.5 font-mono text-stone-500">
                        {unit.format}
                        {unit.width && unit.height ? ` · ${unit.width}×${unit.height}` : ''}
                      </span>
                    </div>
                    <p className="font-heading text-base font-bold text-[#1C1917] truncate">
                      {unit.name}
                    </p>
                    <p className="font-mono text-[11px] text-stone-500 truncate">
                      {unit.scriptSrc}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleAdsterraUnit(unit)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors',
                        unit.isActive
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-white text-[#EA580C] border-orange-200 hover:border-[#EA580C]'
                      )}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{unit.isActive ? 'Pause' : 'Play'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdsterraUnit(unit.id)}
                      title="Delete Adsterra Ad"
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

      {/* Custom Screen Ads (Internal Banners & Popups) */}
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
    </div>
  );
}
