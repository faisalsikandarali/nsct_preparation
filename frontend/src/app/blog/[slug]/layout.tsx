import type { Metadata } from 'next';
import { buildPageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';

async function fetchBlogMeta(slug: string) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${apiBase}/v1/blogs/${encodeURIComponent(slug)}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      blog?: {
        title?: string;
        excerpt?: string;
        category?: string;
        author?: string;
        createdAt?: string;
      };
    };
    return data.blog ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const blog = await fetchBlogMeta(params.slug);
  if (blog?.title) {
    return buildPageMetadata({
      title: blog.title,
      description:
        blog.excerpt ||
        'HEC NSCT preparation article and study guide for Pakistani computing students.',
      path: `/blog/${params.slug}`,
      keywords: blog.category ? [blog.category, 'HEC NSCT blog'] : ['HEC NSCT blog'],
    });
  }

  return buildPageMetadata({
    title: 'HEC NSCT 2027 Study Guide | Exam Notes & Tips',
    description:
      'Read detailed HEC National Skill Competency Test (NSCT) preparation guides and exam strategies on nsctpreparation.',
    path: `/blog/${params.slug}`,
  });
}

export default async function BlogSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  const blog = await fetchBlogMeta(params.slug);
  const blogUrl = `${SITE_URL}/blog/${params.slug}`;

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: blog?.title || 'Article', item: blogUrl },
        ],
      },
      {
        '@type': 'BlogPosting',
        headline: blog?.title || 'HEC NSCT Study Guide Article',
        description:
          blog?.excerpt ||
          'HEC National Skill Competency Test (NSCT) preparation guide for Pakistani computing students.',
        url: blogUrl,
        datePublished: blog?.createdAt || undefined,
        author: {
          '@type': 'Organization',
          name: blog?.author || SITE_NAME,
        },
        publisher: {
          '@type': 'EducationalOrganization',
          name: SITE_NAME,
          url: SITE_URL,
          logo: `${SITE_URL}/icon`,
        },
        inLanguage: 'en-PK',
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {children}
    </>
  );
}
