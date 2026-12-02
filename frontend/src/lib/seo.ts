import type { Metadata } from 'next';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://nsctpreparation.com';
export const SITE_NAME = 'nsctpreparation';

export const CORE_KEYWORDS = [
  'HEC NSCT',
  'National Skill Competency Test',
  'HEC NSCT preparation',
  'HEC NSCT MCQs',
  'HEC NSCT mock test',
  'HEC NSCT syllabus 2026',
  'HEC NSCT exam pattern',
  'HEC computing test Pakistan',
  'HEC IT test preparation',
  'online MCQs preparation Pakistan',
  'computer science MCQs online test',
  'Problem Solving and Algorithms MCQs',
  'Programming Fundamentals MCQs',
  'Data Structures MCQs',
  'Database Systems DBMS SQL MCQs',
  'Software Engineering MCQs',
  'Operating Systems MCQs',
  'Computer Networks MCQs',
  'Object Oriented Programming OOP MCQs',
  'Information Security and Web MCQs',
  'Discrete Mathematics MCQs',
  'BS CS HEC NSCT',
  'BS Software Engineering NSCT',
  'NUST FAST COMSATS UET PUCIT NSCT',
  'nsctpreparation',
];

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  const canonicalUrl = `${SITE_URL}${path}`;
  return {
    title,
    description,
    keywords: [...CORE_KEYWORDS, ...keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        },
    openGraph: {
      type: 'website',
      locale: 'en_PK',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        {
          url: '/og-image.svg',
          width: 1200,
          height: 630,
          alt: `${title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og-image.svg'],
    },
  };
}
