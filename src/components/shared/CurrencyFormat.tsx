'use client';

// react
import React, { useSyncExternalStore } from 'react';
// application
import { SITE_CURRENCY, SHOP_CURRENCIES, type ICurrency } from '@/adapters/Constants';

/*
 * The shop's currencies (RM and USD), as in Rangoli Canada's ICurrency / DropdownCurrency.
 * Prices are stored in RM; the selected currency's rate turns them into the shown amount.
 */
const STORAGE_KEY = 'onegold.currency';
let currencies: ICurrency[] = SHOP_CURRENCIES.map((c) => ({ ...c }));
let selected: ICurrency = currencies[0];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCurrencies(): ICurrency[] {
  return currencies;
}

export function getCurrency(): ICurrency {
  return selected;
}

/** Switch the shown currency by code ('MYR' or 'USD'); saved in this browser. */
export function setCurrency(code: string) {
  const next = currencies.find((c) => c.code === code);
  if (!next || next.code === selected.code) return;
  selected = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* storage unavailable */
  }
  emit();
}

/** Live rate from the gold price feed: how many units of `code` one ringgit buys. */
export function setCurrencyRate(code: string, rate: number) {
  if (!(rate > 0) || code === SITE_CURRENCY.code) return;
  currencies = currencies.map((c) => (c.code === code ? { ...c, rate } : c));
  selected = currencies.find((c) => c.code === selected.code) || currencies[0];
  emit();
}

/** Load the saved choice after hydration (call once from the app root). */
export function initCurrencyFromStorage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) setCurrency(saved);
  } catch {
    /* storage unavailable */
  }
}

/** Re-render when the currency or its rate changes. Returns the selected currency. */
export function useCurrency(): ICurrency {
  return useSyncExternalStore(subscribe, () => selected, () => SITE_CURRENCY);
}

/** Amount typed in the selected currency, back in ringgit. */
export function toSiteAmount(amount: number): number {
  return (Number(amount) || 0) / (selected.rate || 1);
}

/** Ringgit amount in the selected currency. */
export function fromSiteAmount(amount: number): number {
  return (Number(amount) || 0) * (selected.rate || 1);
}

type MoneyOptions = { decimals?: number; signed?: boolean; currency?: ICurrency };

/** Text form of a ringgit price in the selected currency: "RM 1,234.56" or "$297.69". */
export function money(value: number, opts: MoneyOptions = {}): string {
  const currency = opts.currency || selected;
  const amount = (Number(value) || 0) * (currency.rate || 1);
  const decimals = opts.decimals ?? 2;
  const abs = Math.abs(amount).toLocaleString('en-MY', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = amount < 0 ? '-' : opts.signed && amount > 0 ? '+' : '';
  return currency.code === 'MYR' ? `${sign}${currency.symbol} ${abs}` : `${sign}${currency.symbol}${abs}`;
}

interface Props {
  value: number;
  currency?: ICurrency;
}

function CurrencyFormat(props: Props) {
  const { value, currency } = props;
  return <React.Fragment>{money(value, { currency })}</React.Fragment>;
}

export default CurrencyFormat;
