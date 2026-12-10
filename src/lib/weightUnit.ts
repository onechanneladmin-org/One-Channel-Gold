'use client';

import { useSyncExternalStore } from 'react';

/**
 * Weight unit for gold prices and weights (meeting of 2026-12-10):
 * grams by default, troy ounces selectable in the header. Saved in this browser.
 */
export const GRAMS_PER_TROY_OZ = 31.1035;

export type WeightUnit = 'g' | 'oz';

const STORAGE_KEY = 'onegold.weightUnit';
let unit: WeightUnit = 'g';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Load the saved choice after hydration (call once from the app root). */
export function initWeightUnitFromStorage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'oz' && unit !== 'oz') {
      unit = 'oz';
      listeners.forEach((l) => l());
    }
  } catch {
    /* storage unavailable */
  }
}

export function getWeightUnit(): WeightUnit {
  return unit;
}

export function setWeightUnit(next: WeightUnit) {
  if (next === unit) return;
  unit = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

/** Re-render when the weight unit changes. Returns the current unit. */
export function useWeightUnit(): WeightUnit {
  return useSyncExternalStore(subscribe, () => unit, () => 'g' as WeightUnit);
}

/** Gold price per selected unit, from a price per troy ounce. */
export function pricePerUnit(perOz: number, u: WeightUnit = unit): number {
  return u === 'g' ? perOz / GRAMS_PER_TROY_OZ : perOz;
}

export function unitLabel(u: WeightUnit = unit): string {
  return u === 'g' ? 'g' : 'oz';
}
