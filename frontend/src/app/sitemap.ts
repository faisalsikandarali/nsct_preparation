import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { BS_PROGRAMMES_2027 } from '@/lib/nsct-2027-data';
import { LEARNING_COURSES, getAllLessonParams } from '@/lib/learn-curriculum';

const DEFAULT_BLOG_SLUGS = [
  'what-is-hec-nsct-test-why-important-pakistan',
  'hec-nsct-rules-eligibility-what-if-you-dont-take-test',
  'how-to-score-85-plus-in-hec-nsct',
  'big-o-time-complexity-quick-reference',
  'sql-normalization-acid-transactions-guide',
  'hec-nsct-operating-systems-deadlocks-scheduling-notes',
  'hec-nsct-computer-networks-osi-tcp-subnetting-guide',
  'hec-nsct-oop-solid-principles-software-engineering-guide',
  'hec-nsct-2027-new-pattern-vs-old-pattern-part-a-part-b',
  'hec-it-test-vs-hec-nsct-vs-hat-i-complete-comparison-pakistan',
  'nsct-part-b-prompt-writing-examples-c1-c5-rubric-300-600-words',
  'hec-nsct-2027-official-notice-poster-complete-guide-pakistan',
];

async function getPublishedBlogSlugs(): Promise<string[]> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const res = await fetch(`${apiBase}/v1/blogs`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return DEFAULT_BLOG_SLUGS;
    const data = (await res.json()) as { blogs?: { slug?: string }[] };
    const slugs = (data.blogs ?? [])
      .map((b) => b.slug)
      .filter((s): s is string => typeof s === 'string' && s.length > 0);
    return slugs.length > 0 ? slugs : DEFAULT_BLOG_SLUGS;
  } catch {
    return DEFAULT_BLOG_SLUGS;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const blogSlugs = await getPublishedBlogSlugs();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/learn`, lastModified: now, changeFrequency: 'weekly', priority: 0.96 },
    { url: `${SITE_URL}/why-nsct`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${SITE_URL}/practice`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/mock-test`, lastModified: now, changeFrequency: 'daily', priority: 0.96 },
    { url: `${SITE_URL}/prompt-practice`, lastModified: now, changeFrequency: 'weekly', priority: 0.94 },
    { url: `${SITE_URL}/syllabus`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/exam-guide`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/rankings`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = SUBJECT_AREAS.map((area) => ({
    url: `${SITE_URL}/practice/${area.id}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.92,
  }));

  const blogRoutes: MetadataRoute.Sitemap = blogSlugs.map((slug) => ({
    url: `${SITE_URL}/blog/${slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const learnCourseRoutes: MetadataRoute.Sitemap = LEARNING_COURSES.map((c) => ({
    url: `${SITE_URL}/learn/${c.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const learnLessonRoutes: MetadataRoute.Sitemap = getAllLessonParams().map((p) => ({
    url: `${SITE_URL}/learn/${p.courseId}/${p.topicSlug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const learnProgrammeRoutes: MetadataRoute.Sitemap = BS_PROGRAMMES_2027.map((p) => ({
    url: `${SITE_URL}/learn/programmes/${p.code.toLowerCase()}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...learnCourseRoutes,
    ...learnLessonRoutes,
    ...learnProgrammeRoutes,
    ...categoryRoutes,
    ...blogRoutes,
  ];
}
