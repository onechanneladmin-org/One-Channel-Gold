'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Series                                                              */
/* ------------------------------------------------------------------ */

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  label: string;
}

export interface PriceSeries {
  /** Price at each input point (what the line hovers on). */
  points: { price: number; label: string }[];
  /** Dense intraperiod path: `perSegment` ticks between each pair of points. */
  ticks: number[];
  perSegment: number;
  /** One candle per segment (point i → point i+1); OHLC taken from its ticks. */
  candles: Candle[];
  open: number;
  high: number;
  low: number;
}

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Turns a coarse price history into a trading series: a dense tick path between the
 * given points (a Brownian bridge, so every given point is hit exactly) and OHLC candles
 * built from those ticks. Deterministic per `seedKey` so the chart never jumps on re-render.
 */
export function buildPriceSeries(data: { price: number; day: string }[], seedKey: string): PriceSeries {
  const rand = mulberry32(hashString(seedKey));
  const gauss = () => {
    const u = 1 - rand();
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const prices = data.map((d) => d.price);
  const n = prices.length;
  const span = Math.max(...prices) - Math.min(...prices) || prices[0] * 0.01;
  const m = Math.max(4, Math.round(160 / Math.max(1, n - 1)));
  const step = (span * 0.09) / Math.sqrt(m);

  const ticks: number[] = [prices[0]];
  const candles: Candle[] = [];

  for (let i = 0; i < n - 1; i++) {
    const a = prices[i];
    const b = prices[i + 1];
    const walk = [0];
    for (let k = 1; k <= m; k++) walk.push(walk[k - 1] + gauss() * step);
    const seg = [a];
    for (let k = 1; k <= m; k++) {
      const f = k / m;
      seg.push(k === m ? b : a + (b - a) * f + (walk[k] - f * walk[m]));
    }
    ticks.push(...seg.slice(1));
    const vol = 0.35 + rand() * 0.45 + (Math.abs(b - a) / span) * 0.9;
    candles.push({
      open: a,
      close: b,
      high: Math.max(...seg),
      low: Math.min(...seg),
      volume: vol,
      label: data[i + 1].day,
    });
  }

  return {
    points: data.map((d) => ({ price: d.price, label: d.day })),
    ticks,
    perSegment: m,
    candles,
    open: prices[0],
    high: Math.max(...candles.map((c) => c.high)),
    low: Math.min(...candles.map((c) => c.low)),
  };
}

/* ------------------------------------------------------------------ */
/* Chart                                                               */
/* ------------------------------------------------------------------ */

export type ChartMode = 'line' | 'candles';
export interface ChartHover {
  price: number;
  label: string;
}

interface TradingChartProps {
  series: PriceSeries;
  mode: ChartMode;
  /** Formats a raw series value (as stored in the series) for display. */
  format: (value: number) => string;
  /** Changes whenever the drawing should replay its intro (range switch). */
  animationKey: string;
  onHover?: (hover: ChartHover | null) => void;
  height?: number;
}

const GOLD = '#C8A45D';
const GOLD_LIGHT = '#E3C27A';
const UP = '#2F9D70';
const DOWN = '#E5484D';
const AXIS_W = 84;
const X_AXIS_H = 26;
const VOL_H = 44;
const TOP = 14;
const SIDE = 6;
const DURATION = 1100;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function niceTicks(min: number, max: number, count: number) {
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const stepSize = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / stepSize) * stepSize; v <= max; v += stepSize) out.push(v);
  return out;
}

export default function TradingChart({
  series,
  mode,
  format,
  animationKey,
  onHover,
  height = 330,
}: TradingChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [progress, setProgress] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Responsive width (no stretched viewBox: text and strokes stay crisp).
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Intro animation: draw-in on every range / mode switch.
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    setProgress(0);
    const tick = (now: number) => {
      const t = clamp((now - start) / DURATION, 0, 1);
      setProgress(easeOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animationKey, mode]);

  useEffect(() => {
    setHoverIdx(null);
    onHover?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animationKey, mode]);

  const H = height;
  const plotL = SIDE;
  const plotR = Math.max(plotL + 10, width - AXIS_W);
  const plotW = plotR - plotL;
  const priceBottom = H - X_AXIS_H - VOL_H - 10;
  const volTop = H - X_AXIS_H - VOL_H;
  const volBottom = H - X_AXIS_H;

  const { points, ticks, perSegment, candles, open } = series;
  const n = points.length;
  const segW = plotW / Math.max(1, n - 1);

  const geo = useMemo(() => {
    const pad = (series.high - series.low) * 0.12 || series.high * 0.005;
    const lo = series.low - pad;
    const hi = series.high + pad;
    const y = (v: number) => TOP + (1 - (v - lo) / (hi - lo)) * (priceBottom - TOP);
    const xTick = (j: number) => plotL + (j / perSegment) * segW;
    const linePts = ticks.map((v, j) => [xTick(j), y(v)] as const);
    const lineD = linePts.map(([x, yy], j) => `${j ? 'L' : 'M'}${x.toFixed(2)},${yy.toFixed(2)}`).join('');
    const areaD = `${lineD}L${plotR.toFixed(2)},${priceBottom}L${plotL},${priceBottom}Z`;
    const maxVol = Math.max(...candles.map((c) => c.volume));
    return { y, lo, hi, linePts, lineD, areaD, maxVol, yTicks: niceTicks(lo, hi, 5) };
  }, [series, priceBottom, plotL, plotR, segW, perSegment, ticks, candles]);

  const up = points[n - 1].price >= open;
  const trendColor = up ? UP : DOWN;

  // X-axis labels: evenly spaced, edge labels anchored inward.
  const xLabels = useMemo(() => {
    const count = clamp(Math.floor(plotW / 120), 2, n - 1);
    const idx = new Set<number>();
    for (let k = 0; k <= count; k++) idx.add(Math.round((k * (n - 1)) / count));
    return [...idx];
  }, [plotW, n]);

  if (!width) {
    return <div ref={wrapRef} style={{ height: H }} className="w-full" />;
  }

  const revealX = plotL + progress * plotW;
  const done = progress >= 0.999;

  // Head of the line while drawing.
  const headJ = progress * (ticks.length - 1);
  const j0 = Math.floor(headJ);
  const j1 = Math.min(ticks.length - 1, j0 + 1);
  const f = headJ - j0;
  const headX = geo.linePts[j0][0] + (geo.linePts[j1][0] - geo.linePts[j0][0]) * f;
  const headY = geo.linePts[j0][1] + (geo.linePts[j1][1] - geo.linePts[j0][1]) * f;

  const last = points[n - 1].price;
  const lastY = geo.y(last);

  // Hover target.
  const candleSlot = plotW / Math.max(1, candles.length);
  let hover: { x: number; y: number; price: number; label: string; candle?: Candle } | null = null;
  if (hoverIdx !== null) {
    if (mode === 'line') {
      const p = points[hoverIdx];
      hover = { x: plotL + hoverIdx * segW, y: geo.y(p.price), price: p.price, label: p.label };
    } else {
      const c = candles[hoverIdx];
      hover = { x: plotL + (hoverIdx + 0.5) * candleSlot, y: geo.y(c.close), price: c.close, label: c.label, candle: c };
    }
  }

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x > plotR + 4) return;
    const idx =
      mode === 'line'
        ? clamp(Math.round((x - plotL) / segW), 0, n - 1)
        : clamp(Math.floor((x - plotL) / candleSlot), 0, candles.length - 1);
    if (idx !== hoverIdx) {
      setHoverIdx(idx);
      const target = mode === 'line' ? points[idx] : { price: candles[idx].close, label: candles[idx].label };
      onHover?.({ price: target.price, label: target.label });
    }
  };
  const handleLeave = () => {
    setHoverIdx(null);
    onHover?.(null);
  };

  const bodyW = clamp(candleSlot * 0.62, 2, 16);
  const stagger = (i: number, total: number) => clamp((progress * (total + 8) - i) / 8, 0, 1);

  const pill = (y: number, text: string, bg: string, fg: string) => (
    <g transform={`translate(${plotR + 6}, ${clamp(y, 10, priceBottom) - 10})`}>
      <rect width={AXIS_W - 10} height={20} rx={5} fill={bg} />
      <text x={(AXIS_W - 10) / 2} y={14} textAnchor="middle" fontSize={11} fontWeight={600} fill={fg} className="tabular-nums">
        {text}
      </text>
    </g>
  );

  return (
    <div ref={wrapRef} className="relative w-full select-none" style={{ height: H }}>
      <svg
        width={width}
        height={H}
        className="block touch-pan-y"
        onPointerMove={handleMove}
        onPointerDown={handleMove}
        onPointerLeave={handleLeave}
        role="img"
        aria-label={`Price chart, ${points[0].label} to ${points[n - 1].label}, from ${format(open)} to ${format(last)}`}
      >
        <defs>
          <linearGradient id={`fill${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0.32" />
            <stop offset="60%" stopColor={GOLD} stopOpacity="0.08" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`stroke${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0.55" />
            <stop offset="100%" stopColor={GOLD_LIGHT} />
          </linearGradient>
          <radialGradient id={`glow${uid}`}>
            <stop offset="0%" stopColor={GOLD_LIGHT} stopOpacity="0.9" />
            <stop offset="100%" stopColor={GOLD_LIGHT} stopOpacity="0" />
          </radialGradient>
          <clipPath id={`reveal${uid}`}>
            <rect x={0} y={0} width={revealX} height={H} />
          </clipPath>
          <clipPath id={`past${uid}`}>
            <rect x={0} y={0} width={hover && mode === 'line' ? hover.x : revealX} height={H} />
          </clipPath>
          <clipPath id={`future${uid}`}>
            <rect x={hover && mode === 'line' ? hover.x : plotR} y={0} width={Math.max(0, revealX - (hover?.x ?? plotR))} height={H} />
          </clipPath>
        </defs>

        {/* Grid + price axis */}
        {geo.yTicks.map((v) => {
          const yy = geo.y(v);
          if (yy < TOP - 2 || yy > priceBottom + 2) return null;
          return (
            <g key={v}>
              <line x1={plotL} x2={plotR} y1={yy} y2={yy} stroke="white" strokeOpacity={0.05} />
              <text x={plotR + 10} y={yy + 4} fontSize={11} fill="#6B7280" className="tabular-nums">
                {format(v)}
              </text>
            </g>
          );
        })}
        <line x1={plotR} x2={plotR} y1={TOP - 6} y2={volBottom} stroke="white" strokeOpacity={0.06} />
        <line x1={plotL} x2={plotR} y1={volBottom} y2={volBottom} stroke="white" strokeOpacity={0.06} />

        {/* Range-open baseline */}
        <line
          x1={plotL}
          x2={plotR}
          y1={geo.y(open)}
          y2={geo.y(open)}
          stroke="#9CA3AF"
          strokeOpacity={0.28}
          strokeDasharray="2 4"
          opacity={progress}
        />

        {/* Volume */}
        {candles.map((c, i) => {
          const t = stagger(i, candles.length);
          const h = (c.volume / geo.maxVol) * (VOL_H - 4) * t;
          const cx = plotL + (i + 0.5) * candleSlot;
          const isUp = c.close >= c.open;
          const active = mode === 'candles' && hoverIdx === i;
          return (
            <rect
              key={i}
              x={cx - bodyW / 2}
              y={volBottom - h}
              width={bodyW}
              height={h}
              rx={1}
              fill={isUp ? UP : DOWN}
              opacity={active ? 0.7 : 0.28}
            />
          );
        })}
        <text x={plotR + 10} y={volTop + 14} fontSize={10} fill="#4B5563" letterSpacing="0.08em">
          VOL
        </text>

        {mode === 'line' ? (
          <g>
            <g clipPath={`url(#reveal${uid})`}>
              <path d={geo.areaD} fill={`url(#fill${uid})`} />
            </g>
            {/* soft glow under the line */}
            <g clipPath={`url(#past${uid})`}>
              <path d={geo.lineD} fill="none" stroke={GOLD} strokeOpacity={0.18} strokeWidth={7} strokeLinejoin="round" />
              <path d={geo.lineD} fill="none" stroke={`url(#stroke${uid})`} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
            {/* after the hovered point: dimmed */}
            <g clipPath={`url(#future${uid})`}>
              <path d={geo.lineD} fill="none" stroke={GOLD} strokeOpacity={0.3} strokeWidth={2} strokeLinejoin="round" />
            </g>
            {!done && (
              <g>
                <circle cx={headX} cy={headY} r={14} fill={`url(#glow${uid})`} />
                <circle cx={headX} cy={headY} r={3.5} fill={GOLD_LIGHT} />
              </g>
            )}
          </g>
        ) : (
          <g>
            {candles.map((c, i) => {
              const t = easeOutCubic(stagger(i, candles.length));
              if (t <= 0) return null;
              const cx = plotL + (i + 0.5) * candleSlot;
              const isUp = c.close >= c.open;
              const color = isUp ? UP : DOWN;
              const yO = geo.y(c.open);
              const yC = geo.y(c.close);
              const mid = (yO + yC) / 2;
              const top = Math.min(yO, yC);
              const bh = Math.max(1.2, Math.abs(yC - yO));
              const active = hoverIdx === i;
              return (
                <g
                  key={i}
                  transform={`translate(0 ${mid}) scale(1 ${t}) translate(0 ${-mid})`}
                  opacity={hoverIdx === null || active ? 1 : 0.55}
                >
                  {active && (
                    <rect x={cx - candleSlot / 2} y={TOP} width={candleSlot} height={volBottom - TOP} fill="white" fillOpacity={0.035} />
                  )}
                  <line x1={cx} x2={cx} y1={geo.y(c.high)} y2={geo.y(c.low)} stroke={color} strokeWidth={1.2} />
                  <rect x={cx - bodyW / 2} y={top} width={bodyW} height={bh} rx={1.5} fill={color} />
                </g>
              );
            })}
          </g>
        )}

        {/* Last price: dashed guide, live pulse and axis tag */}
        {done && (
          <g>
            <line x1={plotL} x2={plotR} y1={lastY} y2={lastY} stroke={trendColor} strokeOpacity={0.45} strokeDasharray="3 4" />
            {mode === 'line' && (
              <g>
                <circle cx={plotR} cy={lastY} r={4} fill={GOLD_LIGHT}>
                  <animate attributeName="r" values="4;14" dur="1.8s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.45;0" dur="1.8s" repeatCount="indefinite" />
                </circle>
                <circle cx={plotR} cy={lastY} r={4} fill={GOLD_LIGHT} stroke="#111111" strokeWidth={2} />
              </g>
            )}
            {pill(lastY, format(last), trendColor, '#FFFFFF')}
          </g>
        )}

        {/* X axis */}
        {xLabels.map((k, idx) => {
          const x = plotL + k * segW;
          const anchor = idx === 0 ? 'start' : idx === xLabels.length - 1 ? 'end' : 'middle';
          return (
            <text key={k} x={x} y={H - 8} fontSize={11} fill="#6B7280" textAnchor={anchor}>
              {points[k].label}
            </text>
          );
        })}

        {/* Crosshair */}
        {hover && (
          <g pointerEvents="none">
            <line x1={hover.x} x2={hover.x} y1={TOP - 6} y2={volBottom} stroke="#D1D5DB" strokeOpacity={0.35} strokeDasharray="3 3" />
            <line x1={plotL} x2={plotR} y1={hover.y} y2={hover.y} stroke="#D1D5DB" strokeOpacity={0.25} strokeDasharray="3 3" />
            {mode === 'line' && (
              <g>
                <circle cx={hover.x} cy={hover.y} r={10} fill={GOLD} fillOpacity={0.18} />
                <circle cx={hover.x} cy={hover.y} r={4.5} fill={GOLD_LIGHT} stroke="#111111" strokeWidth={2} />
              </g>
            )}
            {pill(hover.y, format(hover.price), '#262626', '#F9FAFB')}
            <g transform={`translate(${clamp(hover.x, plotL + 40, plotR - 40) - 40}, ${H - 22})`}>
              <rect width={80} height={20} rx={5} fill="#262626" />
              <text x={40} y={14} fontSize={11} fontWeight={600} fill="#F9FAFB" textAnchor="middle">
                {hover.label}
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Tooltip */}
      {hover && (
        <div
          className="pointer-events-none absolute z-10 min-w-[168px] rounded-xl border border-white/10 bg-[#161616]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur"
          style={{
            // Keep clear of the cursor: flip sides near the right edge, and drop below when the point is high.
            ...(width < 560
              ? hover.x > plotW / 2
                ? { left: plotL + 4 }
                : { right: AXIS_W + 4 }
              : hover.x > plotW * 0.55
                ? { right: width - hover.x + 16 }
                : { left: hover.x + 16 }),
            ...(hover.y < (TOP + priceBottom) / 2 ? { bottom: H - priceBottom } : { top: TOP }),
          }}
        >
          <p className="mb-1.5 text-[11px] uppercase tracking-[0.14em] text-[#6B7280]">{hover.label}</p>
          {hover.candle ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] tabular-nums">
              {(
                [
                  ['O', hover.candle.open],
                  ['H', hover.candle.high],
                  ['L', hover.candle.low],
                  ['C', hover.candle.close],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 whitespace-nowrap">
                  <span className="text-[#6B7280]">{k}</span>
                  <span className="whitespace-nowrap font-semibold text-white">{format(v)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[15px] font-semibold text-white tabular-nums">{format(hover.price)}</p>
          )}
          {(() => {
            const diff = hover.price - open;
            const pct = (diff / open) * 100;
            return (
              <p className={`mt-1.5 text-[12px] font-medium tabular-nums ${diff >= 0 ? 'text-[#2F9D70]' : 'text-[#E5484D]'}`}>
                {diff >= 0 ? '▲' : '▼'} {pct >= 0 ? '+' : ''}
                {pct.toFixed(2)}% vs open
              </p>
            );
          })()}
        </div>
      )}
    </div>
  );
}
