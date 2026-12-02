import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'nsctpreparation — HEC NSCT Preparation Pakistan',
    short_name: 'nsctpreparation',
    description:
      'Free HEC National Skill Competency Test (NSCT) preparation platform with subject-wise MCQs, weighted 100-MCQ timed mocks, 149 official syllabus topics, and Top 10 rankings.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6F0',
    theme_color: '#EA580C',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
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
