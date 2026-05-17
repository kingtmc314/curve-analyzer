/**
 * FunctionGraph — GeoGebra-like curve visualization
 * Design: Clean grid, labeled axes, smooth curve, feature overlays
 *
 * Features:
 *  - Cartesian grid with light reference lines
 *  - Axis labels and tick marks
 *  - Smooth function curve (500+ points)
 *  - Colored overlays: maxima (green), minima (blue), inflection (orange)
 *  - Asymptote lines (dashed)
 *  - Tangent line overlay
 *  - Concavity shading (subtle)
 */
import React, { useMemo } from 'react';
import {
  LineChart, Line, Dot, ReferenceLine, ComposedChart,
  CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ReferenceArea,
} from 'recharts';
import type { CurveFeatures, CurvePoint } from '@/lib/curveAnalysis';
import { evalAt } from '@/lib/curveAnalysis';

interface Props {
  fx: string;
  xMin: number;
  xMax: number;
  features?: CurveFeatures;
  tangentPoint?: CurvePoint;
}

export function FunctionGraph({ fx, xMin, xMax, features, tangentPoint }: Props) {
  if (!features) return null;
  const { criticalPoints, inflectionPoints, asymptotes, concavityIntervals } = features;

  /* ── Generate curve data ────────────────────────────────────── */
  const curveData = useMemo(() => {
    const points = [];
    const step = (xMax - xMin) / 500;
    for (let i = 0; i <= 500; i++) {
      const x = xMin + i * step;
      const y = evalAt(fx, x);
      if (y !== null && isFinite(y) && Math.abs(y) < 1e6) {
        points.push({ x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e6) / 1e6 });
      }
    }
    return points;
  }, [fx, xMin, xMax]);

  /* ── Compute y-axis range ───────────────────────────────────── */
  const yRange = useMemo(() => {
    const yValues = curveData.map(p => p.y).filter(y => isFinite(y));
    if (yValues.length === 0) return { min: -10, max: 10 };
    const yMin = Math.min(...yValues);
    const yMax = Math.max(...yValues);
    const padding = (yMax - yMin) * 0.15 || 5;
    return {
      min: Math.floor((yMin - padding) * 2) / 2,
      max: Math.ceil((yMax + padding) * 2) / 2,
    };
  }, [curveData]);

  /* ── Tangent line data ──────────────────────────────────────── */
  const tangentData = useMemo(() => {
    if (!tangentPoint) return [];
    const { x: x0, y: y0, slope: m } = tangentPoint;
    const x1 = xMin;
    const y1 = y0 + m * (x1 - x0);
    const x2 = xMax;
    const y2 = y0 + m * (x2 - x0);
    return [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ];
  }, [tangentPoint, xMin, xMax]);

  /* ── Render ─────────────────────────────────────────────────── */
  return (
    <div style={{
      width: '100%', height: 420,
      background: 'oklch(0.25 0.02 250)',
      borderRadius: 12, overflow: 'hidden',
      border: '1px solid oklch(0.35 0.025 250)',
    }}>
      {/* Header with legend */}
      <div style={{
        padding: '10px 16px', borderBottom: '1px solid oklch(0.35 0.025 250)',
        background: 'oklch(0.27 0.03 250)',
        display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
        fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: 'oklch(0.60 0.02 240)',
      }}>
        <span style={{ fontWeight: 600, color: 'oklch(0.92 0.008 220)' }}>Graph</span>
        {criticalPoints.some(p => p.kind === 'local_max') && (
          <span><span style={{ color: 'oklch(0.65 0.15 165)', marginRight: 4 }}>●</span>Local Max</span>
        )}
        {criticalPoints.some(p => p.kind === 'local_min') && (
          <span><span style={{ color: 'oklch(0.65 0.18 220)', marginRight: 4 }}>●</span>Local Min</span>
        )}
        {inflectionPoints.length > 0 && (
          <span><span style={{ color: 'oklch(0.70 0.18 55)', marginRight: 4 }}>▲</span>Inflection</span>
        )}
        {tangentPoint && (
          <span><span style={{ color: 'oklch(0.65 0.20 300)', marginRight: 4 }}>─ ─</span>Tangent</span>
        )}
        {asymptotes.some(a => a.kind === 'horizontal') && (
          <span><span style={{ color: 'oklch(0.65 0.22 25)', marginRight: 4 }}>─ ─</span>H. Asymptote</span>
        )}
        {asymptotes.some(a => a.kind === 'vertical') && (
          <span><span style={{ color: 'oklch(0.65 0.22 25)', marginRight: 4 }}>│</span>V. Asymptote</span>
        )}
      </div>

      <ResponsiveContainer width="100%" height="calc(100% - 40px)">
        <ComposedChart data={curveData} margin={{ top: 16, right: 24, left: 56, bottom: 48 }}>
          {/* ── Grid ────────────────────────────────────────────── */}
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="oklch(0.35 0.015 250)"
            verticalPoints={[0]}
            horizontalPoints={[0]}
          />

          {/* ── Concavity shading ────────────────────────────────── */}
          {concavityIntervals.map((ci, i) => (
            <ReferenceArea
              key={`concave-${i}`}
              x1={Math.max(ci.xStart, xMin)}
              x2={Math.min(ci.xEnd, xMax)}
              fill={ci.direction === 'up' ? 'oklch(0.65 0.18 220 / 0.08)' : 'oklch(0.70 0.18 55 / 0.08)'}
              stroke="none"
            />
          ))}

          {/* ── Axes ────────────────────────────────────────────── */}
          <XAxis
            dataKey="x"
            type="number"
            domain={[xMin, xMax]}
            label={{
              value: 'x', position: 'insideBottomRight', offset: -12,
              fill: 'oklch(0.92 0.008 220)', fontSize: 14, fontWeight: 600,
            }}
            stroke="oklch(0.45 0.025 250)"
            tick={{ fill: 'oklch(0.60 0.02 240)', fontSize: 12, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
          />
          <YAxis
            domain={[yRange.min, yRange.max]}
            label={{
              value: 'y', angle: -90, position: 'insideLeft', offset: 8,
              fill: 'oklch(0.92 0.008 220)', fontSize: 14, fontWeight: 600,
            }}
            stroke="oklch(0.45 0.025 250)"
            tick={{ fill: 'oklch(0.60 0.02 240)', fontSize: 12, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            width={48}
          />

          {/* ── Axis reference lines ────────────────────────────── */}
          <ReferenceLine y={0} stroke="oklch(0.45 0.025 250)" strokeWidth={1} />
          <ReferenceLine x={0} stroke="oklch(0.45 0.025 250)" strokeWidth={1} />

          {/* ── Asymptotes (dashed lines) ────────────────────────── */}
          {asymptotes.map((a, i) => {
            if (a.kind === 'horizontal') {
              return (
                <ReferenceLine
                  key={`ha-${i}`}
                  y={a.value}
                  stroke="oklch(0.65 0.22 25)"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                  label={{
                    value: `y = ${a.value?.toFixed(2)}`,
                    position: 'insideTopRight', offset: -6,
                    fill: 'oklch(0.65 0.22 25)', fontSize: 10,
                    fontFamily: 'JetBrains Mono',
                  }}
                />
              );
            }
            if (a.kind === 'vertical') {
              return (
                <ReferenceLine
                  key={`va-${i}`}
                  x={a.value}
                  stroke="oklch(0.65 0.22 25)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{
                    value: `x = ${a.value?.toFixed(2)}`,
                    position: 'top', offset: 6,
                    fill: 'oklch(0.65 0.22 25)', fontSize: 10,
                    fontFamily: 'JetBrains Mono',
                  }}
                />
              );
            }
            return null;
          })}

          {/* ── Tangent line ────────────────────────────────────── */}
          {tangentData.length > 0 && (
            <Line
              data={tangentData}
              type="linear"
              dataKey="y"
              stroke="oklch(0.65 0.20 300)"
              dot={false}
              isAnimationActive={false}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              name="Tangent"
            />
          )}

          {/* ── Main curve ──────────────────────────────────────── */}
          <Line
            type="monotone"
            dataKey="y"
            stroke="oklch(0.65 0.18 220)"
            dot={false}
            isAnimationActive={false}
            strokeWidth={2.5}
            name="f(x)"
          />

          {/* ── Critical points (local maxima) ──────────────────── */}
          {criticalPoints
            .filter(p => p.kind === 'local_max')
            .map((p, i) => (
              <Dot
                key={`max-${i}`}
                x={p.x}
                y={p.y}
                r={5.5}
                fill="oklch(0.65 0.15 165)"
                stroke="oklch(0.92 0.008 220)"
                strokeWidth={1.5}
              />
            ))}

          {/* ── Critical points (local minima) ──────────────────── */}
          {criticalPoints
            .filter(p => p.kind === 'local_min')
            .map((p, i) => (
              <Dot
                key={`min-${i}`}
                x={p.x}
                y={p.y}
                r={5.5}
                fill="oklch(0.65 0.18 220)"
                stroke="oklch(0.92 0.008 220)"
                strokeWidth={1.5}
              />
            ))}

          {/* ── Inflection points ───────────────────────────────── */}
          {inflectionPoints.map((p, i) => (
            <Dot
              key={`inf-${i}`}
              x={p.x}
              y={p.y}
              r={4.5}
              fill="oklch(0.70 0.18 55)"
              stroke="oklch(0.92 0.008 220)"
              strokeWidth={1.5}
            />
          ))}

          {/* ── Tangent point ───────────────────────────────────── */}
          {tangentPoint && (
            <Dot
              x={tangentPoint.x}
              y={tangentPoint.y}
              r={6}
              fill="oklch(0.65 0.20 300)"
              stroke="oklch(0.92 0.008 220)"
              strokeWidth={2}
            />
          )}

          {/* ── Tooltip ─────────────────────────────────────────── */}
          <Tooltip
            contentStyle={{
              background: 'oklch(0.27 0.03 250)',
              border: '1px solid oklch(0.40 0.025 250)',
              borderRadius: 6, color: 'oklch(0.92 0.008 220)',
              fontSize: 12, fontFamily: 'JetBrains Mono, monospace',
              padding: '8px 12px',
            }}
            formatter={(value: number) => value.toFixed(4)}
            labelFormatter={(x: number) => `x = ${x.toFixed(4)}`}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
