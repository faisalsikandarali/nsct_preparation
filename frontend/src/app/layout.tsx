import type { Metadata, Viewport } from 'next';
import { Syne, Work_Sans, JetBrains_Mono } from 'next/font/google';
import '@/styles/globals.css';
import '@/styles/animations.css';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { AppChromeShell } from '@/components/layout/AppChromeShell';
import { CORE_KEYWORDS, SITE_NAME, SITE_URL } from '@/lib/seo';

const syne = Syne({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-syne',
  display: 'swap',
});

const workSans = Work_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-work-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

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
        url: '/og-image.svg',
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
    images: ['/og-image.svg'],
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
      description:
        'HEC National Skill Competency Test (NSCT) preparation platform for Pakistani university students.',
      inLanguage: 'en-PK',
    },
    {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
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
            text: 'The HEC National Skill Competency Test (NSCT) is a standardized assessment for final-year Computing, Computer Science, Software Engineering, and IT students in Pakistan covering 10 core subject areas and 149 official topics.',
          },
        },
        {
          '@type': 'Question',
          name: 'How many MCQs and minutes are in the HEC NSCT exam?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The HEC NSCT paper consists of 100 multiple-choice questions to be solved in 120 minutes, weighted across 10 core computing areas led by Problem Solving & Algorithms (20%) and Programming Fundamentals (15%).',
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
    <html
      lang="en"
      className={`${syne.variable} ${workSans.variable} ${jetbrainsMono.variable}`}
    >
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
