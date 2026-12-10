'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import HomePage from '@/components/HomePage';
import {
  PREVIEW_READY,
  PREVIEW_SELECT,
  codeSections,
  isAllowedBuilderOrigin,
  isPreviewDocumentMessage,
  type SiteSection,
} from '@/lib/site-kit';
import { sections as knownSections } from '@/sections/registry';

/** Largest draft the preview renders. */
const MAX_SECTIONS = 200;
const KNOWN = new Set(knownSections.map((section) => section.key));
const noop = () => {};

/**
 * Receives draft documents from the 1CA builder over postMessage, renders them
 * with the live site's HomePage and reports section clicks back. Messages from
 * any origin other than the configured builder origins are ignored, and
 * replies only ever go to those origins. Nothing is saved.
 */
export function PreviewClient({ origins }: { origins: string[] }) {
  const [sections, setSections] = useState<SiteSection[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const builderOrigin = useRef<string | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isAllowedBuilderOrigin(event.origin, origins)) return;
      if (!isPreviewDocumentMessage(event.data)) return;
      builderOrigin.current = event.origin;
      if (event.data.selectedId !== undefined) setSelectedId(event.data.selectedId ?? null);
      const list = event.data.document.sections;
      if (list.length > MAX_SECTIONS) {
        setError(`The document has more than ${MAX_SECTIONS} sections.`);
        return;
      }
      setError(null);
      setSections(
        list.filter(
          (section): section is SiteSection =>
            !!section && typeof section === 'object' && !Array.isArray(section),
        ),
      );
    };
    window.addEventListener('message', onMessage);

    // Tell the builder the preview is listening; one message per allowed
    // origin, so only the real parent (if it is one of them) receives it.
    if (window.parent !== window) {
      for (const origin of origins) {
        try {
          window.parent.postMessage({ type: PREVIEW_READY, manifestVersion: 1 }, origin);
        } catch {
          // Not this origin.
        }
      }
    }

    return () => window.removeEventListener('message', onMessage);
  }, [origins]);

  const select = useCallback((sectionId: string) => {
    setSelectedId(sectionId);
    const origin = builderOrigin.current;
    if (origin && window.parent !== window) {
      window.parent.postMessage({ type: PREVIEW_SELECT, sectionId }, origin);
    }
  }, []);

  // Inside the builder nothing navigates: a click on a section selects it
  // (and does nothing else), and links and forms elsewhere are inert.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const box = target?.closest<HTMLElement>('[data-1ca-section]');
      if (box) {
        event.preventDefault();
        event.stopPropagation();
        select(box.getAttribute('data-1ca-section') ?? '');
        return;
      }
      if (target?.closest('a[href], button[type=submit]')) event.preventDefault();
    };
    const onSubmit = (event: Event) => event.preventDefault();
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
    };
  }, [select]);

  // Mark the section picked in the builder and bring it into view.
  useEffect(() => {
    let picked: Element | null = null;
    document.querySelectorAll('[data-1ca-section]').forEach((box) => {
      const on = !!selectedId && box.getAttribute('data-1ca-section') === selectedId;
      box.toggleAttribute('data-1ca-selected', on);
      if (on) picked = box;
    });
    (picked as Element | null)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedId, sections]);

  // HomePage shows its built-in page when it gets no section it knows, so an
  // empty draft is answered here instead.
  const shown = sections
    ? codeSections({ sections }).filter((section) => KNOWN.has(section.component as string))
    : [];

  if (!sections || shown.length === 0) {
    return (
      <div className="grid min-h-[50vh] place-items-center px-5 py-20 text-center">
        <p className="text-[14px] text-[#9CA3AF]">
          {error ?? (sections ? 'This page has no sections yet.' : 'Waiting for the 1CA builder…')}
        </p>
      </div>
    );
  }

  return (
    <>
      <style>{`
        [data-1ca-section] { position: relative; cursor: pointer; outline: 2px solid transparent; outline-offset: -2px; transition: outline-color .15s; }
        [data-1ca-section]:hover { outline-color: rgba(200, 164, 93, 0.6); }
        [data-1ca-section][data-1ca-selected] { outline-color: #C8A45D; }
      `}</style>
      {error && (
        <p className="sticky top-0 z-50 bg-red-700 px-4 py-2 text-center text-[12px] text-white">{error}</p>
      )}
      <HomePage setCurrentTab={noop} setActiveWorkflow={noop} openAuth={noop} sections={sections} />
    </>
  );
}
