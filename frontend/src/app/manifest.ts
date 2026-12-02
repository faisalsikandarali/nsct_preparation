import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'nsctpreparation — HEC NSCT Preparation Pakistan',
    short_name: 'nsctpreparation',
    description:
      'Online HEC NSCT & Computer Science MCQs preparation platform for Pakistani university students.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6F0',
    theme_color: '#EA580C',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
