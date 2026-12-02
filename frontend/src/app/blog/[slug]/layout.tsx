import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${apiBase}/v1/blogs/${encodeURIComponent(params.slug)}`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        blog?: { title?: string; excerpt?: string; category?: string };
      };
      if (data.blog?.title) {
        return buildPageMetadata({
          title: data.blog.title,
          description:
            data.blog.excerpt ||
            'HEC NSCT preparation article and study guide for Pakistani computing students.',
          path: `/blog/${params.slug}`,
          keywords: data.blog.category ? [data.blog.category, 'HEC NSCT blog'] : ['HEC NSCT blog'],
        });
      }
    }
  } catch {
    // Fallback below if backend is offline during build
  }

  return buildPageMetadata({
    title: 'HEC NSCT Study Guide Article',
    description:
      'Read detailed HEC National Skill Competency Test (NSCT) preparation guides and exam strategies on nsctpreparation.',
    path: `/blog/${params.slug}`,
  });
}

export default function BlogSlugLayout({ children }: { children: React.ReactNode }) {
  return children;
}
