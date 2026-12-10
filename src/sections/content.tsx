import { Fragment, type ReactNode } from 'react';
import { codeSections, str, type SiteSection } from '@/lib/site-kit';
import { defaultHomeSections } from '@/sections/registry';

/**
 * Readers for 1CA builder content, used by HomePage.tsx. Content is untyped
 * JSON and every field is optional: a missing, empty or non-text value falls
 * back to the copy hard-coded in the page. Text is only ever rendered as text.
 */

/** A text field of a builder section, or `fallback`. */
export function tx(section: SiteSection | undefined, field: string, fallback: string): string {
  return str(section?.content, field, fallback);
}

function listOf(section: SiteSection | undefined, field: string): Record<string, unknown>[] | null {
  const raw = section?.content?.[field];
  if (!Array.isArray(raw)) return null;
  return raw.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object');
}

/**
 * A list field whose items carry text (`textKeys`) next to things that stay
 * code (icon, link target). Without a builder list the defaults are returned
 * as they are. With one, item N keeps the icon/link of default N and takes the
 * builder's text; an emptied text falls back to default N's.
 */
export function rows<T extends Record<string, unknown>>(
  section: SiteSection | undefined,
  field: string,
  defaults: T[],
  textKeys: Array<keyof T & string>,
): T[] {
  const list = listOf(section, field);
  if (!list || !defaults.length) return defaults;
  return list.map((item, index) => {
    const row: Record<string, unknown> = { ...defaults[index % defaults.length] };
    for (const key of textKeys) {
      const fallback = index < defaults.length ? defaults[index][key] : '';
      row[key] = str(item, key, typeof fallback === 'string' ? fallback : '');
    }
    return row as T;
  });
}

/** A list of plain labels (`itemKey` of each item), or the defaults. Empty labels are skipped. */
export function labels(
  section: SiteSection | undefined,
  field: string,
  itemKey: string,
  defaults: string[],
): string[] {
  const list = listOf(section, field);
  if (!list) return defaults;
  return list.map((item) => str(item, itemKey).trim()).filter(Boolean);
}

type TrustValue = boolean | string;
type TrustRow = { feature: string; traditional: TrustValue; online: TrustValue; onegold: TrustValue };

function trustValue(raw: unknown, fallback: TrustValue): TrustValue {
  if (raw === 'yes') return true;
  if (raw === 'no') return false;
  if (raw === 'partial') return 'partial';
  return fallback;
}

/** Trust-comparison rows: feature text plus yes / partial / no per column. */
export function trustRowsOf(section: SiteSection | undefined, defaults: TrustRow[]): TrustRow[] {
  const list = listOf(section, 'rows');
  if (!list) return defaults;
  return list.map((item, index) => {
    const base = defaults[index];
    return {
      feature: str(item, 'feature', base?.feature ?? ''),
      traditional: trustValue(item.traditional, base?.traditional ?? false),
      online: trustValue(item.online, base?.online ?? false),
      onegold: trustValue(item.onegold, base?.onegold ?? false),
    };
  });
}

/** Tailwind classes hiding a section on the devices the builder turned off. */
function visibilityClass(visibility: SiteSection['visibility']): string | undefined {
  if (!visibility) return undefined;
  const hidden = [
    visibility.mobile === false ? 'max-md:hidden' : '',
    visibility.tablet === false ? 'md:max-lg:hidden' : '',
    visibility.desktop === false ? 'lg:hidden' : '',
  ].filter(Boolean);
  return hidden.length ? hidden.join(' ') : undefined;
}

export type HomeBlocks = Record<string, (section?: SiteSection) => ReactNode>;

/**
 * The home page's sections. Without builder sections (or when none of them is
 * a code section this site knows): every block in today's order, with no
 * wrapper, exactly as before the builder. With builder sections: only those,
 * in the builder's order, each in a `data-1ca-section` box so the live preview
 * can report clicks, hidden per device as set in the builder.
 */
export function renderHomeSections(blocks: HomeBlocks, sections?: SiteSection[]): ReactNode[] {
  const listed = codeSections({ sections: Array.isArray(sections) ? sections : [] }).filter(
    (section) => typeof blocks[section.component as string] === 'function',
  );
  if (!listed.length) {
    return defaultHomeSections.map((section) => (
      <Fragment key={section.id}>{blocks[section.component as string]?.()}</Fragment>
    ));
  }
  const seen = new Set<string>();
  return listed.map((section, index) => {
    let id = typeof section.id === 'string' && section.id ? section.id : `section-${index}`;
    if (seen.has(id)) id = `${id}-${index}`;
    seen.add(id);
    return (
      <div
        key={id}
        data-1ca-section={id}
        data-component={section.component}
        className={visibilityClass(section.visibility)}
      >
        {blocks[section.component as string](section)}
      </div>
    );
  });
}
