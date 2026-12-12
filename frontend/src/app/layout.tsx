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
    default: 'NSCT Preparation | National Skill Competency Test 2027',
    template: '%s | NSCT Preparation',
  },
  description:
    'Free HEC NSCT 2027 preparation: 10 Computing Core & 30 Domain Core courses, Part A CBT MCQs (50–70 Qs), Prompt Writing (300–600 words, C1–C5), and Top 10 rankings.',
  keywords: CORE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  verification: {
    google: 'EyCSa03ki9DBdrsU1e30_O0-8lvxPGL5D1Imn4m8Pbc',
  },
  icons: {
    icon: [
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/logo-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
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
    siteName: 'NSCT Preparation',
    title: 'NSCT Preparation | National Skill Competency Test 2027',
    description:
      'Free HEC NSCT 2027 preparation: 10 Computing Core courses, 10 BS Domain Core tracks, Part A CBT mocks, Prompt Writing (C1–C5), and Top 10 rankings.',
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'NSCT Preparation | HEC NSCT 2027 Preparation Platform Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NSCT Preparation | National Skill Competency Test 2027',
    description:
      'Free HEC NSCT 2027 MCQs, Part A CBT mock tests, Prompt Writing Studio (C1–C5), and Top 10 rankings for Pakistani computing students.',
    images: [`${SITE_URL}/opengraph-image`],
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
      name: 'NSCT Preparation',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo-192x192.png`,
        width: 192,
        height: 192,
      },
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
