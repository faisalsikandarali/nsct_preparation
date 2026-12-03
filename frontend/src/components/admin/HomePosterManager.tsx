'use client';

import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Upload, RotateCcw, Save, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import {
  adminDeleteHomePoster,
  adminUpdateHomePoster,
  fetchHomePoster,
  HomePosterConfig,
} from '@/lib/api-client';

const DEFAULT_POSTER_URL = '/nsct-poster.png';

export function HomePosterManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [imageUrl, setImageUrl] = useState(DEFAULT_POSTER_URL);
  const [title, setTitle] = useState('NSCT 2027 Preparation Platform');
  const [targetUrl, setTargetUrl] = useState('/learn');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetchHomePoster()
      .then((res) => {
        const p: HomePosterConfig = res.poster;
        setEnabled(p.enabled);
        setImageUrl(p.imageUrl || DEFAULT_POSTER_URL);
        setTitle(p.title || 'NSCT 2027 Preparation Platform');
        setTargetUrl(p.targetUrl || '');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStatus(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus({ type: 'err', text: 'Please select a PNG, JPG, or WebP image file.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus({ type: 'err', text: 'Image must be smaller than 5 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!imageUrl.trim()) {
      setStatus({ type: 'err', text: 'Please upload an image or enter an image URL.' });
      return;
    }
    setSaving(true);
    try {
      const res = await adminUpdateHomePoster({
        enabled,
        imageUrl: imageUrl.trim(),
        title: title.trim() || 'NSCT 2027 Preparation Platform',
        targetUrl: targetUrl.trim(),
      });
      setImageUrl(res.poster.imageUrl);
      setStatus({ type: 'ok', text: 'Homepage poster updated successfully!' });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save homepage poster.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setEnabled(true);
    setImageUrl(DEFAULT_POSTER_URL);
    setTitle('NSCT 2027 Preparation Platform');
    setTargetUrl('/learn');
    setStatus(null);
  };

  const handleDeletePoster = async () => {
    setStatus(null);
    setSaving(true);
    try {
      await adminDeleteHomePoster();
      setEnabled(false);
      setImageUrl('');
      setTitle('');
      setTargetUrl('');
      setStatus({
        type: 'ok',
        text: 'Homepage poster deleted. No poster will appear on the homepage.',
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete homepage poster.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E0D6] pb-4">
          <div>
            <h2 className="text-xl font-bold text-[#1C1917] flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-[#EA580C]" />
              <span>Homepage Popup Poster Manager</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
              Control the full-screen blurred popup poster shown when visitors open nsctpreparation.com.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || !imageUrl}
              onClick={handleDeletePoster}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Poster</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E0D6] px-3.5 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#57534E]">Loading poster configuration...</p>
        ) : (
          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <label className="flex items-center justify-between rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-[#1C1917]">Show Poster on Homepage</p>
                  <p className="text-xs text-[#57534E]">Turn ON or OFF the homepage popup poster</p>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#EA580C]"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#57534E]">
                  Upload Poster Image (PNG / JPG / WebP)
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D6CFC4] bg-[#FAF6F0]/60 px-4 py-4 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] cursor-pointer transition-colors">
                  <Upload className="h-4 w-4 text-[#EA580C]" />
                  <span>Choose Image from Computer (Max 5MB)</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                  Or Image Path / URL
                </span>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/nsct-poster.png or https://..."
                  className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs font-mono text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                    Poster Title (Alt)
                  </span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                    Click Link (Optional)
                  </span>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="/learn or /mock-test"
                    className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-mono text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              {status && (
                <div
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                    status.type === 'ok'
                      ? 'bg-[#CCFBF1] text-[#115E59]'
                      : 'bg-red-50 text-[#DC2626]'
                  }`}
                >
                  {status.type === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{status.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving Poster...' : 'Save Homepage Poster'}</span>
              </button>
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-[#E7E0D6] bg-[#1C1917] p-4 flex flex-col items-center justify-center min-h-[300px]">
              <p className="text-[11px] font-mono uppercase tracking-wider text-stone-400 mb-3">
                Live Poster Preview ({enabled ? 'Visible on Home' : 'Hidden'})
              </p>
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={title}
                  className="max-h-[360px] w-auto max-w-full rounded-xl object-contain shadow-lg"
                />
              ) : (
                <p className="text-xs text-stone-400">No poster image selected</p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
