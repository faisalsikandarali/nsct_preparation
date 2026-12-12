import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, User, PlayCircle } from 'lucide-react';
import { BlogPost } from '@/types/nsct';

export const revalidate = 300;

async function fetchBlogBySlugServer(slug: string): Promise<BlogPost | null> {
  if (!slug) return null;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${apiBase}/v1/blogs/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { blog?: BlogPost };
    return data.blog ?? null;
  } catch {
    return null;
  }
}

export default async function BlogDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const post = await fetchBlogBySlugServer(params.slug);

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-20 text-center space-y-4">
        <h1 className="text-3xl font-bold text-[#1C1917]">Article Not Found</h1>
        <p className="text-[#57534E]">
          This article may have been unpublished or moved.
        </p>
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
      </div>
    );
  }

  const paragraphs = post.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl px-5 sm:px-8 py-12 sm:py-16 space-y-8">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#EA580C] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> All Blog Articles
      </Link>

      <header className="space-y-4 border-b border-[#E7E0D6] pb-8">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-full bg-[#FFEDD5] px-3 py-1 font-bold text-[#9A3412]">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[#57534E]">
            <Clock className="h-3.5 w-3.5" /> {post.readTime}
          </span>
          <span className="inline-flex items-center gap-1 text-[#57534E]">
            <User className="h-3.5 w-3.5" /> {post.author}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] leading-tight">
          {post.title}
        </h1>
        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed">
          {post.excerpt}
        </p>
      </header>

      {post.slug === 'hec-nsct-2027-official-notice-poster-complete-guide-pakistan' && (
        <figure className="rounded-2xl overflow-hidden border border-[#E7E0D6] bg-white shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/nsct-2027-poster.png"
            alt="HEC NSCT 2027 Official Notice & Preparation Poster — Pakistan"
            className="w-full h-auto object-contain"
          />
        </figure>
      )}

      <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 sm:p-10 space-y-5">
        {paragraphs.map((para, idx) => (
          <p
            key={idx}
            className="text-base text-[#1C1917] leading-relaxed whitespace-pre-line"
          >
            {para}
          </p>
        ))}
      </div>

      <div className="rounded-2xl bg-[#1C1917] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-orange-300">
            Put Strategy Into Practice
          </p>
          <h2 className="text-xl font-bold">Ready for a Timed NSCT Practice Session?</h2>
        </div>
        <Link
          href="/practice"
          className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
        >
          <PlayCircle className="h-4 w-4" /> Start Practice
        </Link>
      </div>
    </article>
  );
}
