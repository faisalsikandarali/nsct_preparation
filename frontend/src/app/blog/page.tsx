import React from 'react';
import { Sparkles } from 'lucide-react';
import { BlogListClient } from '@/components/blog/BlogListClient';
import { BlogPost } from '@/types/nsct';

export const revalidate = 300;

async function fetchInitialBlogs(): Promise<BlogPost[]> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${apiBase}/v1/blogs`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { blogs?: BlogPost[] };
    return Array.isArray(data.blogs) ? data.blogs : [];
  } catch {
    return [];
  }
}

export default async function BlogIndexPage() {
  const blogs = await fetchInitialBlogs();

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      <section className="space-y-4 max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#9A3412]">
          <Sparkles className="h-3.5 w-3.5" /> Study Guides & Notes
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#1C1917]">
          NSCT Preparation Blog
        </h1>
        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed">
          High-yield computing notes, exam pacing strategies, and concept breakdowns written specifically for HEC National Skill Competency Test candidates.
        </p>
      </section>

      <BlogListClient initialBlogs={blogs} />
    </div>
  );
}
