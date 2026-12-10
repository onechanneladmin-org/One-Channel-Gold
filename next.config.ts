import type { NextConfig } from 'next';
import { DEFAULT_PREVIEW_PATH, builderOrigins } from './src/lib/site-kit';

// 1CA builder origins allowed to frame the live preview (docs: README, "1CA Website Builder").
const BUILDER_ORIGINS = builderOrigins(process.env.NEXT_PUBLIC_1CA_BUILDER_ORIGINS);

const nextConfig: NextConfig = {
  // Only the 1CA builder preview may be framed, and only by the builder.
  // Other pages keep their framing behaviour (no framing headers are set).
  async headers() {
    return [
      {
        source: DEFAULT_PREVIEW_PATH,
        headers: [
          { key: 'Content-Security-Policy', value: `frame-ancestors ${BUILDER_ORIGINS.join(' ')}` },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
      },
    ],
  },
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
