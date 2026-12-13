/**
 * Payment method marks for checkout (Malaysia). Drawn as inline SVG so they stay sharp
 * and need no network. To use a provider's official artwork instead, put its SVG in
 * /public/payments/ and render an <img> in place of the mark here.
 */

type MarkProps = { className?: string; title?: string };

const frame = 'h-[26px] w-[42px] shrink-0 rounded-[5px] border border-gray-200 bg-white';

export function VisaMark({ className = '', title = 'Visa' }: MarkProps) {
  return (
    <svg viewBox="0 0 42 26" className={`${frame} ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <text
        x="21"
        y="17.5"
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="12.5"
        fontWeight="900"
        fontStyle="italic"
        letterSpacing="-0.3"
        fill="#1A1F71"
      >
        VISA
      </text>
      <rect x="9" y="20" width="24" height="1.6" rx="0.8" fill="#F7B600" />
    </svg>
  );
}

export function MastercardMark({ className = '', title = 'Mastercard' }: MarkProps) {
  return (
    <svg viewBox="0 0 42 26" className={`${frame} ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <circle cx="17" cy="13" r="7.5" fill="#EB001B" />
      <circle cx="25" cy="13" r="7.5" fill="#F79E1B" />
      <path d="M21 6.8a7.5 7.5 0 0 1 0 12.4a7.5 7.5 0 0 1 0-12.4z" fill="#FF5F00" />
    </svg>
  );
}

export function TouchNGoMark({ className = '', title = "Touch 'n Go eWallet" }: MarkProps) {
  return (
    <svg viewBox="0 0 42 26" className={`h-[26px] w-[42px] shrink-0 rounded-[5px] ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <rect width="42" height="26" rx="5" fill="#005ABB" />
      <circle cx="9" cy="13" r="4.6" fill="#FFD400" />
      <path d="M7.1 13.1l1.4 1.4 2.6-2.8" stroke="#005ABB" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="26.5" y="12" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7.4" fontWeight="800" fill="#FFFFFF">
        Touch
      </text>
      <text x="26.5" y="20" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7.4" fontWeight="800" fill="#FFFFFF">
        &apos;n Go
      </text>
    </svg>
  );
}

export function AlipayMark({ className = '', title = 'Alipay' }: MarkProps) {
  return (
    <svg viewBox="0 0 42 26" className={`h-[26px] w-[42px] shrink-0 rounded-[5px] ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <rect width="42" height="26" rx="5" fill="#1677FF" />
      <rect x="3.5" y="7.5" width="11" height="11" rx="2.8" fill="#FFFFFF" />
      <text x="9" y="16.4" textAnchor="middle" fontFamily="'Microsoft YaHei', 'PingFang SC', sans-serif" fontSize="8.4" fontWeight="800" fill="#1677FF">
        支
      </text>
      <text x="27.5" y="16.3" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="800" fill="#FFFFFF" textLength="22" lengthAdjust="spacingAndGlyphs">
        Alipay
      </text>
    </svg>
  );
}

export function ToyyibPayMark({ className = '', title = 'ToyyibPay' }: MarkProps) {
  return (
    <svg viewBox="0 0 42 26" className={`${frame} ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <text x="21" y="12.2" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7.6" fontWeight="800" fill="#0F9D58">
        toyyib
        <tspan fill="#F57C00">Pay</tspan>
      </text>
      <rect x="9.5" y="15" width="23" height="7" rx="2" fill="#1D3C78" />
      <text x="21" y="20.6" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="5.6" fontWeight="800" fill="#FFFFFF" letterSpacing="0.4">
        FPX
      </text>
    </svg>
  );
}

/** Small strip of every accepted method, e.g. under a pay button or in the footer. */
export function AcceptedPaymentsStrip({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label="Accepted payment methods">
      <VisaMark />
      <MastercardMark />
      <TouchNGoMark />
      <AlipayMark />
      <ToyyibPayMark />
    </div>
  );
}
