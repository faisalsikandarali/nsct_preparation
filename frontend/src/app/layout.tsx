import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import '@/styles/animations.css';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { AppChromeShell } from '@/components/layout/AppChromeShell';
import { CORE_KEYWORDS, SITE_NAME, SITE_URL } from '@/lib/seo';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#EA580C',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'nsctpreparation — HEC NSCT Preparation, MCQs, Weighted Mocks & Syllabus Pakistan',
    template: '%s | nsctpreparation — HEC NSCT Pakistan',
  },
  description:
    'Free HEC National Skill Competency Test (NSCT) preparation platform for Pakistani CS, SE & IT students. Practice subject-wise MCQs, attempt 100-MCQ weighted timed mocks, track all 149 official topics, and compete on Pakistan Top 10 rankings.',
  keywords: CORE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: SITE_URL,
  },
  verification: {
    google: 'EyCSa03ki9DBdrsU1e30_O0-8lvxPGL5D1Imn4m8Pbc',
  },
  icons: {
    icon: '/icon',
    apple: '/apple-icon',
  },
  robots: {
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
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'nsctpreparation — HEC NSCT Preparation, MCQs & Weighted Mocks Pakistan',
    description:
      'Prepare for the HEC National Skill Competency Test (NSCT) in Pakistan with subject-wise MCQs, weighted timed mocks, 149 official syllabus topics, and Top 10 rankings.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'nsctpreparation — HEC NSCT Preparation Platform Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'nsctpreparation — HEC NSCT Preparation, MCQs & Weighted Mocks Pakistan',
    description:
      'Free HEC NSCT MCQs, weighted timed mocks, 149 official topics, and Top 10 speed & accuracy rankings for Pakistani computing students.',
    images: ['/opengraph-image'],
  },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ['NSCT Preparation', 'HEC NSCT Preparation Pakistan'],
      description:
        'HEC National Skill Competency Test (NSCT) preparation platform for Pakistani university students.',
      inLanguage: 'en-PK',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/practice?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon`,
      areaServed: 'PK',
      description:
        'Independent online preparation platform for the HEC National Skill Competency Test (NSCT) in Computer Science, Software Engineering, and IT across Pakistan.',
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is the HEC National Skill Competency Test (NSCT)?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The HEC National Skill Competency Test (NSCT) is a standardized national assessment for undergraduate Computing, Computer Science (BS CS), Software Engineering (BS SE), BS IT, AI, and Data Science students in Pakistan covering 10 core subject areas and 149 official topics.',
          },
        },
        {
          '@type': 'Question',
          name: 'NSCT test kya hai aur Pakistan ke students ke liye kyun zaroori hai?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'HEC NSCT (National Skill Competency Test) Higher Education Commission Pakistan ka standardized computing test hai jo BS CS, BS SE, BS IT, AI aur Data Science students ki core technical skills ko measure karta hai aur graduates ko national benchmark provide karta hai.',
          },
        },
        {
          '@type': 'Question',
          name: 'How many MCQs and minutes are in the HEC NSCT exam?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The HEC NSCT paper consists of 100 multiple-choice questions (MCQs) to be solved in 120 minutes, weighted across 10 core computing areas led by Problem Solving & Algorithms (20%) and Programming Fundamentals (15%).',
          },
        },
        {
          '@type': 'Question',
          name: 'What is the official HEC NSCT syllabus and subject weightage?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The HEC NSCT syllabus covers 149 topics across 10 areas: Problem Solving & Algorithms (20%), Programming Fundamentals (15%), Data Structures (12%), Database Systems (12%), Software Engineering (10%), Operating Systems (8%), Computer Networks (8%), OOP (6%), Information Security & Web (5%), and Discrete Mathematics (4%).',
          },
        },
        {
          '@type': 'Question',
          name: 'Who is eligible for the HEC NSCT test?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Students enrolled in 7th or 8th semester (and recent graduates) of HEC-recognized BS Computer Science, Software Engineering, Information Technology, Artificial Intelligence, Data Science, and Cyber Security programs across Pakistani universities are eligible for the HEC NSCT.',
          },
        },
        {
          '@type': 'Question',
          name: 'How can I prepare for HEC NSCT online for free?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'You can prepare for HEC NSCT free on nsctpreparation.com with subject-wise MCQs, full 100-MCQ weighted timed mocks, detailed explanations, 149-topic progress tracking, and Pakistan Top 10 speed-and-accuracy rankings.',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WHSJXS67" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Syne:wght@500;600;700;800&family=Work+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#1C1917] antialiased selection:bg-[#EA580C] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <AuthProvider>
          <AppChromeShell>{children}</AppChromeShell>
        </AuthProvider>
      </body>
    </html>
  );
}
