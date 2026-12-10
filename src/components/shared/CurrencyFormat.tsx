// react
import React from 'react';
// application
import { SITE_CURRENCY, type ICurrency } from '@/adapters/Constants';

type MoneyOptions = { decimals?: number; signed?: boolean; currency?: ICurrency };

/** Text form of a price in the site currency: "RM 1,234.56" ("-RM 87.63", "+RM 10.00" when signed). */
export function money(value: number, opts: MoneyOptions = {}): string {
  const currency = opts.currency || SITE_CURRENCY;
  const amount = (Number(value) || 0) * (currency.rate || 1);
  const decimals = opts.decimals ?? 2;
  const abs = Math.abs(amount).toLocaleString('en-MY', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = amount < 0 ? '-' : opts.signed && amount > 0 ? '+' : '';
  return `${sign}${currency.symbol} ${abs}`;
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
