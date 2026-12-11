import {
  defineManifest,
  type CodeSectionDef,
  type CodeSiteManifest,
  type FieldDef,
  type SiteSection,
} from '@/lib/site-kit';

/**
 * The home page's sections as the 1CA Website Builder sees them
 * (docs/code-sites.md in 1ca-website-os). The markup lives in
 * src/components/HomePage.tsx; this file only lists what an owner can edit.
 *
 * Keys are stored on published pages: NEVER rename a key or a field key.
 * `defaults` must equal the copy hard-coded in HomePage.tsx.
 */

const text = (key: string, label: string, max = 120): FieldDef => ({ key, label, kind: 'text', max });
const textarea = (key: string, label: string, max = 400): FieldDef => ({ key, label, kind: 'textarea', max });
const eyebrow = text('eyebrow', 'Small label above the heading', 40);
const heading = text('heading', 'Heading', 120);

const titleAndText: FieldDef[] = [text('title', 'Title', 60), textarea('desc', 'Text', 200)];

const TRUST_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'partial', label: 'Partial' },
  { value: 'no', label: 'No' },
];
const trustColumn = (key: string, label: string): FieldDef => ({ key, label, kind: 'select', options: TRUST_OPTIONS });

export const sections: Array<CodeSectionDef & { defaults: Record<string, unknown> }> = [
  {
    key: 'gold-hero',
    label: 'Hero',
    description: 'Main heading, intro text, two buttons and the partner names.',
    fields: [
      text('headingLead', 'Heading (white part)'),
      text('headingAccent1', 'Heading (gold part 1)', 60),
      text('headingAccent2', 'Heading (gold part 2)', 60),
      textarea('text', 'Intro text'),
      text('primaryLabel', 'Main button label', 40),
      text('secondaryLabel', 'Second button label', 40),
      text('partnersTitle', 'Partner strip title', 80),
      { key: 'partners', label: 'Partner names', kind: 'list', itemTitleKey: 'name', item: [text('name', 'Name', 40)] },
    ],
    defaults: {
      headingLead: 'Buy, Sell, Pawn, and Auction',
      headingAccent1: 'Gold.',
      headingAccent2: 'One Platform.',
      text: 'Trade physical and paper gold with live market pricing, certified assaying, insured custody, and gold-backed loans — all orchestrated through OneChannelAdmin.',
      primaryLabel: 'Get Started',
      secondaryLabel: 'Watch Demo',
      partnersTitle: 'Trusted by industry leaders',
      partners: ['Bloomberg', 'Reuters', 'Forbes', 'LBMA', 'Kitco', 'WSJ'].map((name) => ({ name })),
    },
  },
  {
    key: 'gold-prices',
    label: 'Gold prices',
    description: 'Live price chart with the buy / sell box. Prices and the chart are not editable.',
    fields: [
      eyebrow,
      heading,
      text('buyTabLabel', 'Buy tab label', 40),
      text('sellTabLabel', 'Sell tab label', 40),
      text('buttonLabel', 'Button label', 40),
    ],
    defaults: {
      eyebrow: 'Live Market',
      heading: 'Gold Prices You Can See and Understand.',
      buyTabLabel: 'Buy Gold',
      sellTabLabel: 'Sell Gold',
      buttonLabel: 'Buy Gold',
    },
  },
  {
    key: 'gold-features',
    label: 'Platform features',
    description: 'Heading and the feature cards. Each card keeps the icon and link of its position.',
    fields: [
      eyebrow,
      heading,
      textarea('text', 'Text under the heading'),
      text('buttonLabel', 'Button label', 40),
      text('cardLinkLabel', 'Link label on each card', 40),
      {
        key: 'cards',
        label: 'Feature cards',
        kind: 'list',
        itemTitleKey: 'title',
        item: [text('tag', 'Tag', 30), ...titleAndText],
      },
    ],
    defaults: {
      eyebrow: 'Platform',
      heading: 'Every Gold Transaction. One Platform.',
      text: 'From bullion to jewelry, loans to auctions — everything runs on a single secure ledger.',
      buttonLabel: 'Explore capabilities',
      cardLinkLabel: 'Learn more',
      cards: [
        { tag: 'Sell', title: 'Instant Liquidity', desc: 'Convert physical gold to cash in hours with live spot-linked offers and insured settlement.' },
        { tag: 'Custody', title: 'Safe Storage', desc: 'Bank-grade vault custody with full insurance coverage and real-time inventory visibility.' },
        { tag: 'Logistics', title: 'Global Shipping', desc: 'Armored, insured logistics for bullion and jewelry with tracked end-to-end delivery.' },
        { tag: 'Auction', title: 'Live Auctions', desc: 'Bid on certified lots — estate jewelry, watches, and investment-grade gold bars.' },
        { tag: 'Loans', title: 'Gold-Backed Loans', desc: 'Unlock capital against your gold without selling. Keep ownership while your asset is secured.' },
        { tag: 'Pricing', title: 'Transparent Pricing', desc: 'See melt value, fees, and final payout before you commit — no hidden deductions.' },
        { tag: 'Assay', title: 'Verified Assaying', desc: 'XRF spectroscopy and certified metallurgy labs confirm purity before every payout.' },
        { tag: 'Craft', title: 'Custom Jewelry', desc: 'Design, restore, or remake heirlooms with CAD modeling and matching-purity craftsmanship.' },
        { tag: 'Compliance', title: 'Full Compliance', desc: 'AML-ready identity checks and audit trails on every transaction through OneChannelAdmin.' },
      ],
    },
  },
  {
    key: 'gold-auctions',
    label: 'Auctions',
    description: 'Heading above the three live auction lots. The lots are not editable.',
    fields: [
      eyebrow,
      heading,
      text('linkLabel', 'Link label', 40),
      text('badgeLabel', 'Badge on each lot', 20),
      text('bidLabel', 'Bid button label', 30),
    ],
    defaults: {
      eyebrow: 'Auctions',
      heading: 'Bid on Verified Gold and Jewelry.',
      linkLabel: 'View all auctions',
      badgeLabel: 'Live',
      bidLabel: 'Bid Now',
    },
  },
  {
    key: 'gold-sell',
    label: 'Sell gold',
    description: 'Selling pitch with three points and two buttons. The valuation receipt is not editable.',
    fields: [
      eyebrow,
      heading,
      textarea('text', 'Text'),
      { key: 'points', label: 'Points', kind: 'list', itemTitleKey: 'title', item: titleAndText },
      text('primaryLabel', 'Main button label', 40),
      text('secondaryLabel', 'Second button label', 40),
    ],
    defaults: {
      eyebrow: 'Sell Gold',
      heading: 'Sell Your Gold with Complete Transparency.',
      text: 'Know exactly what you will receive before you ship. Live spot rates, clear fees, and certified assay results — no surprises at payout.',
      points: [
        { title: 'Fair Market Value', desc: 'Offers tied directly to live LBMA spot pricing.' },
        { title: 'No Hidden Fees', desc: 'See refining, shipping, and service costs upfront.' },
        { title: 'Insured Shipping', desc: 'Free insured kits and armored pickup options.' },
      ],
      primaryLabel: 'Get a Quote',
      secondaryLabel: 'How it works',
    },
  },
  {
    key: 'gold-loans',
    label: 'Gold loans',
    description: 'Loan pitch with tags and a button, beside the loan calculator. The calculator is not editable.',
    fields: [
      eyebrow,
      heading,
      textarea('text', 'Text'),
      { key: 'tags', label: 'Tags', kind: 'list', itemTitleKey: 'label', item: [text('label', 'Tag', 40)] },
      text('buttonLabel', 'Button label', 40),
      text('calculatorTitle', 'Calculator title', 60),
      text('calculatorButtonLabel', 'Calculator button label', 40),
    ],
    defaults: {
      eyebrow: 'Gold Loans',
      heading: 'Use Your Gold, Keep Ownership.',
      text: 'Access liquidity against your gold without selling. Your collateral is vaulted, insured, and returned when you repay — no credit score required.',
      tags: ['No Credit Check', 'Up to 70% LTV', 'Flexible Terms', 'Fully Insured', 'Instant Funding'].map((label) => ({ label })),
      buttonLabel: 'Get a Loan',
      calculatorTitle: 'Loan Calculator',
      calculatorButtonLabel: 'Start Application',
    },
  },
  {
    key: 'gold-infrastructure',
    label: 'Infrastructure',
    description: 'Heading and the list of platform capabilities. The code sample is not editable.',
    fields: [
      eyebrow,
      heading,
      textarea('text', 'Text under the heading'),
      { key: 'items', label: 'Capabilities', kind: 'list', itemTitleKey: 'title', item: titleAndText },
    ],
    defaults: {
      eyebrow: 'Infrastructure',
      heading: 'The Gold Ecommerce Infrastructure Behind Every Transaction.',
      text: 'OneChannelAdmin powers pricing, custody, compliance, and settlement as a unified stack.',
      items: [
        { title: 'API Integration', desc: 'REST and webhook endpoints for inventory, pricing, and settlement.' },
        { title: 'Smart Contracts', desc: 'Programmable escrow for auctions, loans, and multi-party deals.' },
        { title: 'Real-time Audits', desc: 'Immutable ledgers for every assay, bid, and vault movement.' },
        { title: 'Compliance Rails', desc: 'Built-in AML, KYC, and jurisdictional reporting workflows.' },
      ],
    },
  },
  {
    key: 'gold-trust',
    label: 'Trust comparison',
    description: 'Comparison table: OneGold against traditional pawn shops and online buyers.',
    fields: [
      eyebrow,
      heading,
      text('featureHeader', 'Column 1 title', 40),
      text('traditionalHeader', 'Column 2 title', 40),
      text('onlineHeader', 'Column 3 title', 40),
      text('onegoldHeader', 'Column 4 title', 40),
      {
        key: 'rows',
        label: 'Rows',
        kind: 'list',
        itemTitleKey: 'feature',
        item: [
          text('feature', 'Feature', 80),
          trustColumn('traditional', 'Column 2'),
          trustColumn('online', 'Column 3'),
          trustColumn('onegold', 'Column 4'),
        ],
      },
    ],
    defaults: {
      eyebrow: 'Trust',
      heading: 'Built for Trust at Every Step.',
      featureHeader: 'Feature',
      traditionalHeader: 'Traditional Pawn',
      onlineHeader: 'Online Buyers',
      onegoldHeader: 'OneGold',
      rows: [
        { feature: 'Fully Insured Transit', traditional: 'no', online: 'partial', onegold: 'yes' },
        { feature: 'Live Spot Pricing', traditional: 'no', online: 'yes', onegold: 'yes' },
        { feature: 'Transparent Fee Breakdown', traditional: 'no', online: 'no', onegold: 'yes' },
        { feature: 'Certified Lab Assay', traditional: 'partial', online: 'no', onegold: 'yes' },
        { feature: 'Gold-Backed Loans', traditional: 'yes', online: 'no', onegold: 'yes' },
        { feature: 'Live Auctions', traditional: 'no', online: 'partial', onegold: 'yes' },
        { feature: 'Instant Settlement Options', traditional: 'no', online: 'partial', onegold: 'yes' },
        { feature: 'Vault Custody', traditional: 'no', online: 'no', onegold: 'yes' },
      ],
    },
  },
  {
    key: 'gold-security',
    label: 'Security',
    description: 'Heading and the security cards. Each card keeps the icon of its position.',
    fields: [
      eyebrow,
      heading,
      text('linkLabel', 'Link label', 40),
      { key: 'items', label: 'Security cards', kind: 'list', itemTitleKey: 'title', item: titleAndText },
    ],
    defaults: {
      eyebrow: 'Security',
      heading: 'Security is Built into Every Transaction.',
      linkLabel: 'Advanced Security',
      items: [
        { title: 'End-to-End Encryption', desc: 'All sessions and payment data are encrypted in transit and at rest.' },
        { title: 'Cold Storage Vaults', desc: 'Physical assets held in segregated, multi-site high-security facilities.' },
        { title: 'Identity Verification', desc: 'KYC and biometric checks protect every high-value transaction.' },
        { title: 'Multi-Factor Auth', desc: 'Hardware keys and MFA required for withdrawals and loan releases.' },
        { title: 'Real-Time Monitoring', desc: 'Continuous fraud detection across bids, payouts, and transfers.' },
        { title: "Lloyd's Insured", desc: 'Transit and vault coverage underwritten for full declared value.' },
      ],
    },
  },
  {
    key: 'gold-dashboard',
    label: 'Portal preview',
    description: 'Heading above the sample portal dashboard. The dashboard numbers are not editable.',
    fields: [
      eyebrow,
      heading,
      text('linkLabel', 'Link label', 40),
      text('buttonLabel', 'Button label inside the dashboard', 40),
    ],
    defaults: {
      eyebrow: 'Portal',
      heading: 'Manage Everything in One Place.',
      linkLabel: 'View All Features',
      buttonLabel: 'Open Portal',
    },
  },
];

/** The manifest served at /1ca-site.json. */
export const manifest: CodeSiteManifest = defineManifest({
  manifestVersion: 1,
  name: 'OneGold',
  previewPath: '/__1ca/preview',
  // `sections` (keys, in today's order) is the layout the builder starts an unpublished Home from.
  // site-kit's type does not list it yet; the builder's manifest schema accepts it.
  pages: [{ slug: '/', title: 'Home', sections: sections.map((section) => section.key) } as { slug: string; title: string }],
  sections,
});

/** The home page when the builder has no published page: today's layout on its defaults. */
export const defaultHomeSections: SiteSection[] = sections.map((section) => ({
  id: `default-${section.key}`,
  type: 'code',
  component: section.key,
  content: section.defaults,
}));
