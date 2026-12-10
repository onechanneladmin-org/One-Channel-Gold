/**
 * Islamic (Ar-Rahnu) pawn rule for Malaysia, agreed in the meeting of 2026-12-10:
 * if the customer does not pay the fee (ujrah) for 6 months, the item is NOT auctioned at once.
 * An 18-month waiting period must follow; only after it can the item go to auction.
 *
 * The dates are counted from when payments stopped. The demo data has no payment history,
 * so the pledge date stands in for it until the backend sends the real "unpaid since" date.
 */

export const UNPAID_MONTHS_BEFORE_WAITING = 6;
export const WAITING_PERIOD_MONTHS = 18;

export type AuctionStage = 'paying' | 'unpaid' | 'waiting' | 'auction-eligible';

function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

const fmt = (d: Date) =>
  d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });

export function auctionTimeline(unpaidSince: string | Date, now: Date = new Date()) {
  const start = new Date(unpaidSince);
  const waitingFrom = addMonths(start, UNPAID_MONTHS_BEFORE_WAITING);
  const auctionFrom = addMonths(waitingFrom, WAITING_PERIOD_MONTHS);
  const stage: AuctionStage =
    now >= auctionFrom ? 'auction-eligible' : now >= waitingFrom ? 'waiting' : 'unpaid';
  return {
    waitingFrom,
    auctionFrom,
    stage,
    waitingFromLabel: fmt(waitingFrom),
    auctionFromLabel: fmt(auctionFrom),
  };
}

export const AUCTION_RULE_TEXT =
  `Under Islamic pawn (Ar-Rahnu) rules, an item is never auctioned as soon as payments stop. ` +
  `After ${UNPAID_MONTHS_BEFORE_WAITING} months of unpaid fees, a further waiting period of ${WAITING_PERIOD_MONTHS} months begins. ` +
  `Only items that complete the full waiting period can enter auction.`;
