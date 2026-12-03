import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NSCT Preparation | HEC NSCT 2027 Pakistan',
    short_name: 'NSCT Prep',
    description:
      'Free HEC NSCT 2027 preparation platform: 10 Computing Core & 30 Domain Core courses, Part A CBT MCQs, Prompt Writing (C1–C5), and Top 10 rankings.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6F0',
    theme_color: '#EA580C',
    icons: [
      {
        src: '/favicon-48x48.png',
        sizes: '48x48',
        type: 'image/png',
      },
      {
        src: '/logo-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
