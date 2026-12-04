import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/favicon.ico',
          '/favicon-48x48.png',
          '/logo-192x192.png',
          '/icon.svg',
          '/apple-icon',
          '/opengraph-image',
          '/llms.txt',
          '/llms-full.txt',
          '/learn',
          '/why-nsct',
          '/syllabus',
          '/practice',
          '/mock-test',
          '/prompt-practice',
          '/rankings',
          '/exam-guide',
          '/blog',
          '/contact',
          '/privacy',
        ],
        disallow: ['/admin', '/dashboard', '/login', '/signup', '/api/'],
      },
      {
        userAgent: [
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'Google-Extended',
          'PerplexityBot',
          'ClaudeBot',
        ],
        allow: [
          '/',
          '/llms.txt',
          '/llms-full.txt',
          '/learn',
          '/why-nsct',
          '/syllabus',
          '/practice',
          '/mock-test',
          '/prompt-practice',
          '/rankings',
          '/exam-guide',
          '/blog',
        ],
        disallow: ['/admin', '/dashboard', '/login', '/signup', '/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
