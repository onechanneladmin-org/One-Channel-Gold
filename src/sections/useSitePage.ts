import { useEffect, useState } from 'react';
import { codeSections, fetchSitePage, type SiteSection } from '@/lib/site-kit';
import { APP_LABEL, CLIENT_NAME, PRODUCT_BASE_URL } from '@/utils/constants';

/** Give up on the builder page after this long; the built-in page stays. */
const TIMEOUT_MS = 8000;

/**
 * Sections of the page published in the 1CA Website Builder for `slug`, read
 * once on mount. `undefined` until (and unless) a published page with code
 * sections arrives, so the caller shows its built-in content first and on any
 * error, timeout or missing page: the site never goes blank.
 *
 * site-kit strips the trailing slash of PRODUCT_BASE_URL itself.
 */
export function useSitePage(slug = '/'): SiteSection[] | undefined {
  const [sections, setSections] = useState<SiteSection[] | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    fetchSitePage(
      { bffBase: PRODUCT_BASE_URL, clientName: CLIENT_NAME, label: APP_LABEL },
      slug,
      { signal: controller.signal },
    )
      .then((page) => {
        if (alive && page && codeSections(page.document).length) setSections(page.document.sections);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug]);

  return sections;
}
