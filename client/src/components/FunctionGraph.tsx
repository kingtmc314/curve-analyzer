/**
 * FunctionGraph — Enhanced graph with all curve feature overlays.
 * Design: Professional Slate-Navy Engineering Dashboard
 *
 * Overlays:
 *  - f(x) curve (sky-blue)
 *  - f'(x) dashed (amber)
 *  - f''(x) dotted (purple)
 *  - Local maxima (green dots)
 *  - Local minima (blue dots)
 *  - Inflection points (orange dots)
 *  - Tangent line at selected point (violet dashed)
 *  - Horizontal asymptotes (red dashed)
 *  - Vertical asymptotes (red dotted reference lines)
 *  - Oblique asymptotes (orange dashed)
 *  - Concavity shading (subtle background bands)
 */
import { useMemo } from 'react';
import {
  ComposedChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine,
  ReferenceArea, Scatter, ScatterChart,
} from 'recharts';
import * as math from 'mathjs';
import type { CurveFeatures } from '@/lib/curveAnalysis';

/* ── Colour tokens ──────────────────────────────────────────── */
const C = {
  fx:        '#38bdf8',  // sky-400
  fpx:       '#fbbf24',  // amber-400
  fppx:      '#a78bfa',  // violet-400
  max:       '#34d399',  // emerald-400
  min:       '#60a5fa',  // blue-400
  inflect:   '#fb923c',  // orange-400
  tangent:   '#e879f9',  // fuchsia-400
  horizAsymp:'#f87171',  // red-400
  obliqueAsymp:'#fb923c',// orange-400
  vertAsymp: '#f87171',  // red-400
  concaveUp:   'rgba(56,189,248,0.06)',
  concaveDown: 'rgba(251,146,60,0.06)',
  grid:      'oklch(0.35 0.025 250)',
  axis:      'oklch(0.45 0.025 250)',
  tick:      'oklch(0.60 0.02 240)',
};

/* ── Helpers ────────────────────────────────────────────────── */
function evalSafe(expr: string, x: number): number | null {
  try {
    const v = math.evaluate(expr, { x });
    if (typeof v !== 'number' || !isFinite(v) || isNaN(v)) return null;
    if (Math.abs(v) > 1e5) return null; // clip extreme values
    return v;
  } catch { return null; }
}

interface Props {
  fx: string;
  fpx?: string;
  fppx?: string;
  features?: CurveFeatures;
  xMin?: number;
  xMax?: number;
  showDerivatives?: boolean;
  tangentX?: number;
}

/* ── Custom dot renderers ───────────────────────────────────── */
const MaxDot = (props: any) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={6} fill={C.max} stroke="#1e2535" strokeWidth={2} />;
};
const MinDot = (props: any) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={6} fill={C.min} stroke="#1e2535" strokeWidth={2} />;
};
const InflectDot = (props: any) => {
  const { cx, cy } = props;
  return <polygon
    points={`${cx},${cy - 7} ${cx + 6},${cy + 4} ${cx - 6},${cy + 4}`}
    fill={C.inflect} stroke="#1e2535" strokeWidth={1.5}
  />;
};

/* ── Tooltip ────────────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'oklch(0.27 0.03 250)',
      border: '1px solid oklch(0.35 0.025 250)',
      borderRadius: 8, padding: '8px 12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      fontFamily: 'JetBrains Mono, monospace', fontSize: 12,
    }}>
      <p style={{ color: 'oklch(0.60 0.02 240)', marginBottom: 4 }}>x = {Number(label).toFixed(4)}</p>
      {payload.map((p: any) => (
        p.value != null && (
          <p key={p.dataKey} style={{ color: p.color, margin: '2px 0' }}>
            {p.name} = {Number(p.value).toFixed(6)}
          </p>
        )
      ))}
    </div>
  );
};

/* ── Main component ─────────────────────────────────────────── */
export function FunctionGraph({
  fx, fpx, fppx, features, xMin = -5, xMax = 5,
  showDerivatives = true, tangentX,
}: Props) {

  /* Build plot data */
  const data = useMemo(() => {
    const pts: Record<string, number | null>[] = [];
    const steps = 400;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const pt: Record<string, number | null> = { x: Math.round(x * 1e4) / 1e4 };
      pt.fx   = fx  ? evalSafe(fx,  x) : null;
      if (showDerivatives) {
        pt.fpx  = fpx  ? evalSafe(fpx,  x) : null;
        pt.fppx = fppx ? evalSafe(fppx, x) : null;
      }
      // Tangent line
      if (features?.tangentPoint) {
        const tp = features.tangentPoint;
        const tanY = tp.slope * (x - tp.x) + tp.y;
        if (Math.abs(tanY) < 1e5) pt.tangent = Math.round(tanY * 1e6) / 1e6;
      }
      // Oblique asymptotes
      features?.asymptotes.filter(a => a.kind === 'oblique').forEach((a, i) => {
        const y = (a.slope ?? 0) * x + (a.intercept ?? 0);
        if (Math.abs(y) < 1e5) pt[`oblique_${i}`] = Math.round(y * 1e6) / 1e6;
      });
      pts.push(pt);
    }
    return pts;
  }, [fx, fpx, fppx, xMin, xMax, showDerivatives, features]);

  /* Y-axis domain */
  const allY = data.flatMap(d =>
    Object.entries(d).filter(([k]) => k !== 'x').map(([, v]) => v)
  ).filter((v): v is number => v !== null);
  const rawMin = allY.length ? Math.min(...allY) : -10;
  const rawMax = allY.length ? Math.max(...allY) : 10;
  const pad = Math.max((rawMax - rawMin) * 0.15, 1);
  const yMin = Math.floor(rawMin - pad);
  const yMax = Math.ceil(rawMax + pad);

  /* Scatter data for special points */
  const maxPts  = features?.criticalPoints.filter(p => p.kind === 'local_max').map(p => ({ x: p.x, y: p.y })) ?? [];
  const minPts  = features?.criticalPoints.filter(p => p.kind === 'local_min').map(p => ({ x: p.x, y: p.y })) ?? [];
  const inflPts = features?.inflectionPoints.map(p => ({ x: p.x, y: p.y })) ?? [];

  const obliqueAsymptotes = features?.asymptotes.filter(a => a.kind === 'oblique') ?? [];

  return (
    <div style={{
      borderRadius: 12, border: '1px solid oklch(0.35 0.025 250)',
      background: 'oklch(0.27 0.03 250)', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '10px 16px', borderBottom: '1px solid oklch(0.35 0.025 250)',
        background: 'oklch(0.30 0.03 250)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: C.fx }} />
        <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: 14, color: 'oklch(0.92 0.008 220)' }}>
          Graph
        </span>
        <span style={{ marginLeft: 'auto', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: C.tick }}>
          x ∈ [{xMin}, {xMax}]
        </span>
      </div>

      {/* Legend for special points */}
      {features && (maxPts.length > 0 || minPts.length > 0 || inflPts.length > 0 || features.asymptotes.length > 0) && (
        <div style={{
          padding: '6px 16px', borderBottom: '1px solid oklch(0.35 0.025 250)',
          display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 11,
          fontFamily: 'JetBrains Mono, monospace', color: C.tick,
        }}>
          {maxPts.length > 0   && <span><span style={{ color: C.max }}>●</span> Local Max</span>}
          {minPts.length > 0   && <span><span style={{ color: C.min }}>●</span> Local Min</span>}
          {inflPts.length > 0  && <span><span style={{ color: C.inflect }}>▲</span> Inflection</span>}
          {features.tangentPoint && <span><span style={{ color: C.tangent }}>─ ─</span> Tangent</span>}
          {features.asymptotes.some(a => a.kind === 'horizontal') && <span><span style={{ color: C.horizAsymp }}>─ ─</span> H. Asymptote</span>}
          {features.asymptotes.some(a => a.kind === 'vertical')   && <span><span style={{ color: C.vertAsymp }}>│</span> V. Asymptote</span>}
          {features.asymptotes.some(a => a.kind === 'oblique')    && <span><span style={{ color: C.obliqueAsymp }}>─ ─</span> Oblique Asymptote</span>}
        </div>
      )}

      <div style={{ padding: 16 }}>
        <ResponsiveContainer width="100%" height={360}>
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid stroke={C.grid} strokeDasharray="3 3" strokeOpacity={0.5} />
            <XAxis
              dataKey="x" type="number" domain={[xMin, xMax]}
              stroke={C.axis}
              tick={{ fill: C.tick, fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
            />
            <YAxis
              domain={[yMin, yMax]}
              stroke={C.axis}
              tick={{ fill: C.tick, fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickLine={false} width={44}
            />
            <Tooltip content={<CustomTooltip />} />

            {/* Concavity shading */}
            {features?.concavityIntervals.map((ci, i) => (
              <ReferenceArea
                key={`ci-${i}`}
                x1={Math.max(ci.xStart, xMin)} x2={Math.min(ci.xEnd, xMax)}
                fill={ci.direction === 'up' ? C.concaveUp : C.concaveDown}
                fillOpacity={1} stroke="none"
              />
            ))}

            {/* Axes */}
            <ReferenceLine y={0} stroke={C.axis} strokeWidth={1} />
            <ReferenceLine x={0} stroke={C.axis} strokeWidth={1} />

            {/* Horizontal asymptotes */}
            {features?.asymptotes.filter(a => a.kind === 'horizontal').map((a, i) => (
              <ReferenceLine
                key={`ha-${i}`} y={a.value}
                stroke={C.horizAsymp} strokeDasharray="6 4" strokeWidth={1.5}
                label={{ value: `y=${a.value}`, fill: C.horizAsymp, fontSize: 10, fontFamily: 'JetBrains Mono' }}
              />
            ))}

            {/* Vertical asymptotes */}
            {features?.asymptotes.filter(a => a.kind === 'vertical').map((a, i) => (
              <ReferenceLine
                key={`va-${i}`} x={a.value}
                stroke={C.vertAsymp} strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: `x=${a.value}`, fill: C.vertAsymp, fontSize: 10, fontFamily: 'JetBrains Mono', position: 'insideTopRight' }}
              />
            ))}

            {/* Oblique asymptotes */}
            {obliqueAsymptotes.map((a, i) => (
              <Line
                key={`oa-${i}`}
                type="monotone" dataKey={`oblique_${i}`}
                name={`Oblique: y=${a.slope}x${(a.intercept ?? 0) >= 0 ? '+' : ''}${a.intercept}`}
                stroke={C.obliqueAsymp} strokeDasharray="8 4" strokeWidth={1.5}
                dot={false} connectNulls
              />
            ))}

            {/* Tangent line */}
            {features?.tangentPoint && (
              <Line
                type="monotone" dataKey="tangent"
                name={`Tangent at x=${features.tangentPoint.xTex}`}
                stroke={C.tangent} strokeDasharray="6 3" strokeWidth={1.5}
                dot={false} connectNulls
              />
            )}

            {/* f''(x) */}
            {showDerivatives && fppx && (
              <Line type="monotone" dataKey="fppx" name="f''(x)"
                stroke={C.fppx} strokeDasharray="2 4" strokeWidth={1.5}
                dot={false} connectNulls={false}
              />
            )}

            {/* f'(x) */}
            {showDerivatives && fpx && (
              <Line type="monotone" dataKey="fpx" name="f'(x)"
                stroke={C.fpx} strokeDasharray="5 3" strokeWidth={1.5}
                dot={false} connectNulls={false}
              />
            )}

            {/* f(x) — drawn last so it's on top */}
            {fx && (
              <Line type="monotone" dataKey="fx" name="f(x)"
                stroke={C.fx} strokeWidth={2.5}
                dot={false} connectNulls={false}
              />
            )}

            {/* Special point dots — rendered as reference lines with custom shapes */}
            {maxPts.map((p, i) => (
              <ReferenceLine key={`max-${i}`} x={p.x} y={p.y}
                stroke="transparent"
                label={<MaxDotLabel x={p.x} y={p.y} color={C.max} label="max" />}
              />
            ))}
            {minPts.map((p, i) => (
              <ReferenceLine key={`min-${i}`} x={p.x} y={p.y}
                stroke="transparent"
                label={<MinDotLabel x={p.x} y={p.y} color={C.min} label="min" />}
              />
            ))}
            {inflPts.map((p, i) => (
              <ReferenceLine key={`inf-${i}`} x={p.x} y={p.y}
                stroke="transparent"
                label={<InflectDotLabel x={p.x} y={p.y} color={C.inflect} label="inf" />}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ── Custom label components for special points ─────────────── */
function MaxDotLabel({ viewBox, color, label }: any) {
  if (!viewBox) return null;
  const { x, y } = viewBox;
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill={color} stroke="#1e2535" strokeWidth={2} />
      <text x={x + 9} y={y - 6} fill={color} fontSize={10} fontFamily="JetBrains Mono">{label}</text>
    </g>
  );
}
function MinDotLabel({ viewBox, color, label }: any) {
  if (!viewBox) return null;
  const { x, y } = viewBox;
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill={color} stroke="#1e2535" strokeWidth={2} />
      <text x={x + 9} y={y + 14} fill={color} fontSize={10} fontFamily="JetBrains Mono">{label}</text>
    </g>
  );
}
function InflectDotLabel({ viewBox, color, label }: any) {
  if (!viewBox) return null;
  const { x, y } = viewBox;
  return (
    <g>
      <polygon points={`${x},${y - 7} ${x + 6},${y + 4} ${x - 6},${y + 4}`}
        fill={color} stroke="#1e2535" strokeWidth={1.5} />
      <text x={x + 9} y={y + 4} fill={color} fontSize={10} fontFamily="JetBrains Mono">{label}</text>
    </g>
  );
}
