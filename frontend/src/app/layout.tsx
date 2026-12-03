import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Syne, Work_Sans } from 'next/font/google';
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
    default: 'NSCT Preparation — Free HEC NSCT 2027 Mock Tests, Syllabus & Prompt Studio',
    template: '%s | NSCT Preparation — HEC NSCT 2027',
  },
  description:
    'Free HEC NSCT 2027 preparation platform for Pakistani computing students. Master all 10 Computing Core & 30 Domain Core courses, practice Part A CBT MCQs (50–70 Qs), train Part B Prompt Writing (C1–C5), and compete on Pakistan Top 10 rankings.',
  keywords: CORE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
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
    title: 'NSCT Preparation — Free HEC NSCT 2027 Mock Tests, Syllabus & Prompt Studio',
    description:
      'Prepare for the HEC National Skill Competency Test (NSCT 2027) in Pakistan with 10 Computing Core courses, 10 BS Domain Core tracks, Part A CBT mocks, Part B Prompt Writing Studio, and Top 10 rankings.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'nsctpreparation — HEC NSCT 2027 Preparation Platform Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NSCT Preparation — Free HEC NSCT 2027 Mock Tests, Syllabus & Prompt Studio',
    description:
      'Free HEC NSCT 2027 MCQs, Part A CBT mock tests, Part B Prompt Writing Studio, and Top 10 rankings for Pakistani computing students.',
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
      name: 'NSCT Preparation',
      alternateName: ['nsctpreparation', 'nsctpreparation.com', 'HEC NSCT 2027 Preparation Pakistan'],
      description:
        'HEC National Skill Competency Test (NSCT 2027) preparation platform for Pakistani university computing students.',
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
        'Independent online preparation platform for the HEC National Skill Competency Test (NSCT 2027) across 10 BS computing programmes in Pakistan.',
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
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WHSJXS67" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
          }}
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
