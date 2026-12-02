'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
} from 'lucide-react';
import { adminCreateBlog, adminDeleteBlog, adminUpdateBlog } from '@/lib/api-client';
import { BlogPost } from '@/types/nsct';
import { cn } from '@/lib/cn';

const BLOG_CATEGORIES = [
  'Exam Strategy',
  'Algorithms & Logic',
  'Programming',
  'Data Structures',
  'Databases',
  'Operating Systems',
  'Computer Networks',
  'Announcements',
];

export function BlogManager({
  blogs,
  onRefresh,
}: {
  blogs: BlogPost[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Exam Strategy');
  const [readTime, setReadTime] = useState('5 min read');
  const [author, setAuthor] = useState('nsctpreparation Editorial');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory('Exam Strategy');
    setReadTime('5 min read');
    setAuthor('nsctpreparation Editorial');
    setExcerpt('');
    setContent('');
    setIsPublished(true);
  };

  const startEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setCategory(post.category);
    setReadTime(post.readTime);
    setAuthor(post.author);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setIsPublished(post.isPublished);
    setMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      if (editingId) {
        await adminUpdateBlog(editingId, {
          title,
          slug: slug.trim() || undefined,
          category,
          readTime,
          author,
          excerpt,
          content,
          isPublished,
        });
        setMsg({ type: 'ok', text: 'Blog post updated and saved.' });
      } else {
        await adminCreateBlog({
          title,
          slug: slug.trim() || undefined,
          category,
          readTime: readTime.trim() || undefined,
          author: author.trim() || undefined,
          excerpt,
          content,
          isPublished,
        });
        setMsg({ type: 'ok', text: 'New blog post created.' });
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save blog post.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (post: BlogPost) => {
    setBusyId(post.id);
    setMsg(null);
    try {
      await adminUpdateBlog(post.id, { isPublished: !post.isPublished });
      setMsg({
        type: 'ok',
        text: !post.isPublished ? 'Post published to /blog.' : 'Post moved to Drafts.',
      });
      await onRefresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    setBusyId(post.id);
    setMsg(null);
    try {
      await adminDeleteBlog(post.id);
      if (editingId === post.id) resetForm();
      setMsg({ type: 'ok', text: `Deleted "${post.title}".` });
      await onRefresh();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete blog post.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1C1917]">Blog & Study Articles</h2>
          <p className="text-sm text-[#57534E]">
            Publish NSCT exam guides, cheat sheets, and announcements visible on the public blog.
          </p>
        </div>
        <Link
          href="/blog"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]/50 hover:text-[#EA580C] transition-colors"
        >
          Open Public Blog <ExternalLink className="h-3.5 w-3.5" />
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

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#1C1917] flex items-center gap-2">
              {editingId ? (
                <>
                  <Edit3 className="h-4 w-4 text-[#EA580C]" />
                  Edit Blog Post
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 text-[#EA580C]" />
                  Write New Blog Post
                </>
              )}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E7E0D6] px-2.5 py-1 text-xs font-semibold text-[#57534E] hover:bg-[#FAF6F0]"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Article Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Top 20 Dynamic Programming Patterns for NSCT"
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                Read Time
              </label>
              <input
                type="text"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                placeholder="5 min read"
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                Custom Slug (optional)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated"
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-mono text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="nsctpreparation Editorial"
                className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Short Excerpt *
            </label>
            <textarea
              rows={2}
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="One-line summary displayed on blog cards..."
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Article Content *
            </label>
            <textarea
              rows={7}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write paragraphs separated by blank lines..."
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] leading-relaxed focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 rounded border-[#E7E0D6] accent-[#EA580C]"
            />
            Publish immediately on public `/blog`
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#EA580C] px-4 py-3 text-sm font-bold text-white hover:bg-[#C2410C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : editingId
              ? 'Update Blog Post'
              : 'Publish Blog Post'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1C1917]">
              All Articles ({blogs.length})
            </h3>
            <span className="text-xs font-mono text-[#57534E]">
              {blogs.filter((b) => b.isPublished).length} published
            </span>
          </div>

          {blogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#57534E]">
              No blog posts yet. Write your first NSCT article on the left.
            </div>
          ) : (
            <div className="space-y-3">
              {blogs.map((post) => (
                <div
                  key={post.id}
                  className={cn(
                    'rounded-2xl border bg-white p-5 transition-all',
                    editingId === post.id
                      ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20'
                      : 'border-[#E7E0D6]'
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
                          {post.category}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            post.isPublished
                              ? 'bg-[#CCFBF1] text-[#0F766E]'
                              : 'bg-stone-100 text-stone-600'
                          )}
                        >
                          {post.isPublished ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-xs font-mono text-[#57534E]">{post.readTime}</span>
                      </div>
                      <h4 className="text-base font-bold text-[#1C1917] leading-snug">
                        {post.title}
                      </h4>
                      <p className="text-xs text-[#57534E] line-clamp-2">{post.excerpt}</p>
                      <p className="text-[11px] font-mono text-stone-400">
                        /blog/{post.slug} • {new Date(post.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {post.isPublished && (
                        <Link
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          title="Read live article"
                          className="rounded-lg border border-[#E7E0D6] p-2 text-[#57534E] hover:border-[#EA580C] hover:text-[#EA580C]"
                        >
                          <FileText className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(post)}
                        title="Edit article"
                        className="rounded-lg border border-[#E7E0D6] p-2 text-[#1C1917] hover:bg-[#FAF6F0]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => handleTogglePublish(post)}
                        title={post.isPublished ? 'Unpublish' : 'Publish'}
                        className="rounded-lg border border-[#E7E0D6] p-2 text-[#57534E] hover:bg-[#FAF6F0]"
                      >
                        {post.isPublished ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4 text-[#0D9488]" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => handleDelete(post)}
                        title="Delete article"
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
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
