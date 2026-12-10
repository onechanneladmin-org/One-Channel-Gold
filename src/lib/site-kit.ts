// Synced from 1ca-website-os packages/site-kit (SITE_KIT_VERSION 0.1.0). Do not edit here.
/**
 * @1ca/site-kit — what a 1CA code site needs to be edited in the builder (docs/code-sites.md).
 *
 * No dependencies and one file on purpose: a code site that cannot install the workspace package
 * copies this file (scripts/sync-site-kit.mjs) and keeps the header's version line.
 *
 * The canonical zod validation of the same contract lives in @1ca/website-schema (codeSite.ts);
 * tests/codeSite.test.ts checks the two stay in step.
 */

export const SITE_KIT_VERSION = "0.1.0";

/* -------------------------------------------------------------------------- manifest */

export type FieldKind = "text" | "textarea" | "url" | "image" | "number" | "boolean" | "select" | "color" | "cta" | "list";

/** Same shape as FieldDef in @1ca/website-schema: drives the builder's labelled form. */
export type FieldDef = {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
  max?: number;
  min?: number;
  options?: Array<{ value: string; label: string }>;
  item?: FieldDef[];
  itemTitleKey?: string;
  placeholder?: string;
};

export type CodeSectionDef = {
  key: string;
  label: string;
  description?: string;
  fields: FieldDef[];
  defaults?: Record<string, unknown>;
  pages?: string[];
};

export type CodeSiteManifest = {
  manifestVersion: 1;
  name: string;
  previewPath?: string;
  pages?: Array<{ slug: string; title: string }>;
  sections: CodeSectionDef[];
  /** The site also renders the builder's built-in sections, so pages may mix them with code sections. */
  blocks?: boolean;
};

export const CODE_SITE_MANIFEST_PATH = "/1ca-site.json";
export const DEFAULT_PREVIEW_PATH = "/__1ca/preview";

/** Typed helper for the site's manifest module. */
export function defineManifest(manifest: CodeSiteManifest): CodeSiteManifest {
  return { previewPath: DEFAULT_PREVIEW_PATH, pages: [], ...manifest };
}

/* -------------------------------------------------------------------------- pages */

export type CtaValue = { label?: string; action?: string; href?: string; phone?: string };

export type SiteSection = {
  id: string;
  type: string;
  component?: string;
  variant?: string;
  content?: Record<string, unknown>;
  visibility?: { desktop?: boolean; tablet?: boolean; mobile?: boolean };
};

export type SitePageDocument = {
  schemaVersion?: number;
  seo?: { title?: string; description?: string; canonical?: string; ogTitle?: string; ogDescription?: string; ogImage?: string };
  sections: SiteSection[];
};

export type SitePage = {
  pageId: string;
  websiteId: string;
  slug: string;
  title?: string;
  revisionId: string;
  publishedAt: string | null;
  document: SitePageDocument;
};

export type SiteTenant = {
  /** BFF base URL, e.g. https://backend.oneauto.us */
  bffBase: string;
  /** Org id (`clientname` header). */
  clientName: string;
  /** Builder website label (`label` header). */
  label: string;
};

function bffUrl(base: string, path: string): string {
  return `${String(base).replace(/\/+$/, "")}${path}`;
}

/**
 * Published builder page of this site, or null when the page does not exist, is not published or
 * the BFF is unreachable. Callers render their built-in default content on null, so a site never
 * goes blank because of the builder.
 */
export async function fetchSitePage(
  tenant: SiteTenant,
  slug: string,
  init?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } }
): Promise<SitePage | null> {
  try {
    const res = await fetch(bffUrl(tenant.bffBase, `/prod/website-page?slug=${encodeURIComponent(slug)}`), {
      ...init,
      headers: { Accept: "application/json", clientname: tenant.clientName, label: tenant.label, ...(init?.headers || {}) },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Partial<SitePage> & { error?: boolean };
    if (json.error || !json.document || !Array.isArray(json.document.sections)) return null;
    return json as SitePage;
  } catch {
    return null;
  }
}

/** Sections the site renders: code sections, in order, minus ones hidden on every device. */
export function codeSections(doc: SitePageDocument | null | undefined): SiteSection[] {
  const list = Array.isArray(doc?.sections) ? doc!.sections : [];
  return list.filter((s) => {
    if (!s || s.type !== "code" || typeof s.component !== "string") return false;
    const v = s.visibility;
    return !(v && v.desktop === false && v.tablet === false && v.mobile === false);
  });
}

/** Read a content value with a fallback (content from the builder is untyped JSON). */
export function str(content: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const v = content?.[key];
  return typeof v === "string" && v.trim() ? v : fallback;
}

export function list<T = Record<string, unknown>>(content: Record<string, unknown> | undefined, key: string): T[] {
  const v = content?.[key];
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as T[]) : [];
}

export function cta(content: Record<string, unknown> | undefined, key: string): CtaValue | null {
  const v = content?.[key];
  if (!v || typeof v !== "object") return null;
  const c = v as CtaValue;
  return c.label ? c : null;
}

/** href of a builder button (NAVIGATE / EXTERNAL / CALL). */
export function ctaHref(c: CtaValue | null | undefined, fallback = "/"): string {
  if (!c) return fallback;
  if (c.action === "CALL" && c.phone) return `tel:${c.phone.replace(/[^\d+]/g, "")}`;
  const href = String(c.href || "").trim();
  if (!href) return fallback;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return /^https?:\/\//i.test(href) ? href : fallback;
}

/* -------------------------------------------------------------------------- live preview */

export const PREVIEW_DOCUMENT = "1ca:preview:document";
export const PREVIEW_READY = "1ca:preview:ready";
export const PREVIEW_SELECT = "1ca:preview:select";

export const DEFAULT_BUILDER_ORIGINS = ["https://admin.onechanneladmin.com"];

/** Builder origins allowed to drive the preview page ("," separated env value, or the default). */
export function builderOrigins(envValue?: string | null): string[] {
  const list = String(envValue || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((s) => /^https?:\/\/[^/]+$/i.test(s));
  return list.length ? list : DEFAULT_BUILDER_ORIGINS;
}

export function isAllowedBuilderOrigin(origin: string, allowed: string[]): boolean {
  return allowed.includes(String(origin || "").replace(/\/+$/, ""));
}

export type PreviewDocumentMessage = { type: typeof PREVIEW_DOCUMENT; slug: string; document: SitePageDocument; selectedId?: string | null };

export function isPreviewDocumentMessage(data: unknown): data is PreviewDocumentMessage {
  const d = data as PreviewDocumentMessage | null;
  return !!d && d.type === PREVIEW_DOCUMENT && typeof d.slug === "string" && !!d.document && Array.isArray(d.document.sections);
}
