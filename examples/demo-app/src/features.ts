import type { FeatureConfig } from '@releaseglow/react';

export const features: FeatureConfig[] = [
  {
    id: 'new-counter',
    version: '1.0.0',
    targetId: 'counter-button',
    title: 'New Counter Feature',
    description: 'Click the button to increment the counter. This is a new feature!',
  },
  {
    id: 'vite-logo',
    version: '1.0.0',
    targetId: 'vite-logo',
    title: 'Vite Integration',
    description: 'We now use Vite for fast development builds.',
  },
];
