'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';
import { fetchBlogs } from '@/lib/api-client';
import { BlogPost } from '@/types/nsct';
import { cn } from '@/lib/cn';

export function BlogListClient({ initialBlogs }: { initialBlogs: BlogPost[] }) {
  const [blogs, setBlogs] = useState<BlogPost[]>(initialBlogs);
  const [loading, setLoading] = useState(initialBlogs.length === 0);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  useEffect(() => {
    if (initialBlogs.length > 0) return;
    fetchBlogs()
      .then((list) => setBlogs(list))
      .catch(() => setBlogs([]))
      .finally(() => setLoading(false));
  }, [initialBlogs.length]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(blogs.map((b) => b.category)));
    return ['All', ...unique];
  }, [blogs]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return blogs;
    return blogs.filter((b) => b.category === activeCategory);
  }, [blogs, activeCategory]);

  return (
    <>
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                activeCategory === cat
                  ? 'bg-[#EA580C] text-white'
                  : 'border border-[#E7E0D6] bg-white text-[#57534E] hover:border-[#EA580C]/50 hover:text-[#1C1917]'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-[#E7E0D6] bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-12 text-center space-y-3">
          <BookOpen className="mx-auto h-8 w-8 text-[#EA580C]" />
          <h2 className="text-lg font-bold text-[#1C1917]">No published articles yet</h2>
          <p className="text-sm text-[#57534E]">
            Check back soon for new NSCT preparation guides and topic cheat sheets.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-[#E7E0D6] bg-white p-6 hover:border-[#EA580C] hover:shadow-md transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 font-bold text-[#9A3412]">
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#57534E]">
                    <Clock className="h-3 w-3" /> {post.readTime}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-[#1C1917] group-hover:text-[#EA580C] transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="text-sm text-[#57534E] leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E7E0D6] flex items-center justify-between text-xs">
                <span className="text-[#57534E]">
                  {new Date(post.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#EA580C]">
                  Read Article <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
