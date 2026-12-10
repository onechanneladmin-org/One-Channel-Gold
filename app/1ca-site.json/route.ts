import { manifest } from '@/sections/registry';

/**
 * The 1CA code-site manifest: the sections the Website Builder can place on
 * this site's pages and their fields. The 1CA backend fetches it when the
 * owner presses Refresh in Site design → Custom code.
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(manifest, {
    headers: {
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400',
    },
  });
}
