import type { Metadata } from 'next';
import { builderOrigins } from '@/lib/site-kit';
import { PreviewClient } from './PreviewClient';

/**
 * Live preview for the 1CA Website Builder (docs/code-sites.md in
 * 1ca-website-os). The builder frames this page and posts the draft page
 * document; the page renders it with the same HomePage as the live site.
 * Framing is allowed for builder origins only (frame-ancestors in
 * next.config.ts). It sits outside the (main) route group on purpose: no
 * navigation, footer or App shell, only the root layout's providers.
 */
export const metadata: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  return <PreviewClient origins={builderOrigins(process.env.NEXT_PUBLIC_1CA_BUILDER_ORIGINS)} />;
}
