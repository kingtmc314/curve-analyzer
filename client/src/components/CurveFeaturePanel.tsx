/**
 * CurveFeaturePanel — Shows all curve features with exact LaTeX rendering.
 * Design: Professional Slate-Navy Engineering Dashboard
 *
 * Sections:
 *  - Derivatives (f', f'')
 *  - Domain
 *  - Continuity & Differentiability
 *  - Local Maxima / Minima
 *  - Inflection Points
 *  - Asymptotes (H, V, Oblique)
 *  - Monotonicity Intervals
 *  - Concavity Intervals
 *  - Tangent Line
 */
import { MathExpr } from './MathExpr';
import type { CurveFeatures } from '@/lib/curveAnalysis';
import { toLatex } from '@/lib/mathToLatex';

/* ── Colour tokens (must match index.css) ───────────────────── */
const SURFACE  = 'oklch(0.30 0.025 250)';
const BORDER   = 'oklch(0.35 0.025 250)';
const TEXT     = 'oklch(0.92 0.008 220)';
const MUTED    = 'oklch(0.60 0.02 240)';
const ACCENT   = 'oklch(0.65 0.18 220)';
const GREEN    = 'oklch(0.65 0.15 165)';
const ORANGE   = 'oklch(0.70 0.18 55)';
const RED      = 'oklch(0.65 0.22 25)';
const VIOLET   = 'oklch(0.65 0.20 300)';

/* ── Reusable section wrapper ───────────────────────────────── */
function Section({ title, color = ACCENT, children }: {
  title: string; color?: string; children: React.ReactNode;
}) {
  return (
    <div style={{
      background: SURFACE, border: `1px solid ${BORDER}`,
      borderRadius: 10, overflow: 'hidden', marginBottom: 12,
    }}>
      <div style={{
        padding: '8px 14px', borderBottom: `1px solid ${BORDER}`,
        background: 'oklch(0.27 0.03 250)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <div style={{ width: 3, height: 14, borderRadius: 2, background: color }} />
        <span style={{
          fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600,
          fontSize: 13, color: TEXT,
        }}>{title}</span>
      </div>
      <div style={{ padding: '10px 14px' }}>{children}</div>
    </div>
  );
}

/* ── Row helper ─────────────────────────────────────────────── */
function Row({ label, tex, note }: { label: string; tex: string; note?: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 12,
      padding: '5px 0', borderBottom: `1px solid ${BORDER}`,
    }}>
      <span style={{
        minWidth: 120, fontSize: 12, color: MUTED,
        fontFamily: 'JetBrains Mono, monospace', paddingTop: 2,
      }}>{label}</span>
      <div style={{ flex: 1 }}>
        <MathExpr tex={tex} />
        {note && <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{note}</div>}
      </div>
    </div>
  );
}

/* ── Badge ──────────────────────────────────────────────────── */
function Badge({ text, color }: { text: string; color: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
      background: `${color}22`, color, border: `1px solid ${color}44`,
      marginRight: 6, marginBottom: 4,
    }}>{text}</span>
  );
}

/* ── Status indicator ───────────────────────────────────────── */
function StatusRow({ label, ok, note }: { label: string; ok: boolean; note: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 10,
      padding: '5px 0', borderBottom: `1px solid ${BORDER}`,
    }}>
      <span style={{
        minWidth: 120, fontSize: 12, color: MUTED,
        fontFamily: 'JetBrains Mono, monospace', paddingTop: 2,
      }}>{label}</span>
      <div style={{ flex: 1 }}>
        <Badge text={ok ? '✓ Yes' : '✗ No'} color={ok ? GREEN : RED} />
        <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{note}</div>
      </div>
    </div>
  );
}

/* ── Main component ─────────────────────────────────────────── */
interface Props {
  fx: string;
  features: CurveFeatures;
  tangentX?: number;
  onTangentXChange?: (x: number) => void;
}

export function CurveFeaturePanel({ fx, features, tangentX, onTangentXChange }: Props) {
  const {
    fpxExact, fppxExact,
    criticalPoints, inflectionPoints,
    asymptotes,
    concavityIntervals, monotonicityIntervals,
    tangentPoint,
    isContinuous, continuityNote,
    isDifferentiable, differentiabilityNote,
    domain, domainTex,
  } = features;

  const fxTex   = toLatex(fx);
  const fpxTex  = fpxExact  ? toLatex(fpxExact)  : '\\text{(not computable)}';
  const fppxTex = fppxExact ? toLatex(fppxExact) : '\\text{(not computable)}';

  const maxPts = criticalPoints.filter(p => p.kind === 'local_max');
  const minPts = criticalPoints.filter(p => p.kind === 'local_min');
  const saddlePts = criticalPoints.filter(p => p.kind === 'saddle');

  const horizAsymptotes   = asymptotes.filter(a => a.kind === 'horizontal');
  const vertAsymptotes    = asymptotes.filter(a => a.kind === 'vertical');
  const obliqueAsymptotes = asymptotes.filter(a => a.kind === 'oblique');

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>

      {/* ── Derivatives ─────────────────────────────────────── */}
      <Section title="Derivatives" color={ACCENT}>
        <Row label="f(x) =" tex={fxTex} />
        <Row label="f'(x) =" tex={fpxTex} />
        <Row label="f''(x) =" tex={fppxTex} />
      </Section>

      {/* ── Domain ──────────────────────────────────────────── */}
      <Section title="Domain" color={GREEN}>
        <div style={{ padding: '4px 0' }}>
          <MathExpr tex={`\\text{Domain: }${domainTex}`} />
        </div>
      </Section>

      {/* ── Continuity & Differentiability ──────────────────── */}
      <Section title="Continuity & Differentiability" color={ORANGE}>
        <StatusRow label="Continuous" ok={isContinuous} note={continuityNote} />
        <StatusRow label="Differentiable" ok={isDifferentiable} note={differentiabilityNote} />
      </Section>

      {/* ── Critical Points ─────────────────────────────────── */}
      {criticalPoints.length > 0 && (
        <Section title="Critical Points  (f'(x) = 0)" color={GREEN}>
          {maxPts.map((p, i) => (
            <div key={`max-${i}`} style={{ padding: '6px 0', borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Badge text="Local Maximum" color={GREEN} />
                <span style={{ fontSize: 11, color: MUTED, fontFamily: 'JetBrains Mono' }}>
                  x ≈ {p.x.toFixed(6)}
                </span>
              </div>
              <MathExpr tex={`x = ${p.xTex},\\quad f(${p.xTex}) = ${p.yTex}`} />
              <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                Second derivative test: <MathExpr tex={`f''(${p.xTex}) < 0`} />
              </div>
            </div>
          ))}
          {minPts.map((p, i) => (
            <div key={`min-${i}`} style={{ padding: '6px 0', borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Badge text="Local Minimum" color={ACCENT} />
                <span style={{ fontSize: 11, color: MUTED, fontFamily: 'JetBrains Mono' }}>
                  x ≈ {p.x.toFixed(6)}
                </span>
              </div>
              <MathExpr tex={`x = ${p.xTex},\\quad f(${p.xTex}) = ${p.yTex}`} />
              <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                Second derivative test: <MathExpr tex={`f''(${p.xTex}) > 0`} />
              </div>
            </div>
          ))}
          {saddlePts.map((p, i) => (
            <div key={`saddle-${i}`} style={{ padding: '6px 0', borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Badge text="Saddle / Inconclusive" color={ORANGE} />
              </div>
              <MathExpr tex={`x = ${p.xTex},\\quad f(${p.xTex}) = ${p.yTex}`} />
              <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                f''(x) = 0 at this point; higher-order test needed
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* ── Inflection Points ───────────────────────────────── */}
      {inflectionPoints.length > 0 && (
        <Section title="Inflection Points  (f''(x) = 0, sign change)" color={ORANGE}>
          {inflectionPoints.map((p, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Badge text="Inflection" color={ORANGE} />
                <span style={{ fontSize: 11, color: MUTED, fontFamily: 'JetBrains Mono' }}>
                  x ≈ {p.x.toFixed(6)}
                </span>
              </div>
              <MathExpr tex={`x = ${p.xTex},\\quad f(${p.xTex}) = ${p.yTex}`} />
              <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                Concavity changes sign at this point
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* ── Asymptotes ──────────────────────────────────────── */}
      {asymptotes.length > 0 && (
        <Section title="Asymptotes" color={RED}>
          {horizAsymptotes.map((a, i) => (
            <div key={`ha-${i}`} style={{ padding: '5px 0', borderBottom: `1px solid ${BORDER}` }}>
              <Badge text="Horizontal" color={RED} />
              <MathExpr tex={a.tex} />
            </div>
          ))}
          {vertAsymptotes.map((a, i) => (
            <div key={`va-${i}`} style={{ padding: '5px 0', borderBottom: `1px solid ${BORDER}` }}>
              <Badge text="Vertical" color={RED} />
              <MathExpr tex={a.tex} />
            </div>
          ))}
          {obliqueAsymptotes.map((a, i) => (
            <div key={`oa-${i}`} style={{ padding: '5px 0', borderBottom: `1px solid ${BORDER}` }}>
              <Badge text="Oblique" color={ORANGE} />
              <MathExpr tex={a.tex} />
            </div>
          ))}
        </Section>
      )}

      {/* ── Monotonicity ────────────────────────────────────── */}
      {monotonicityIntervals.length > 0 && (
        <Section title="Monotonicity" color={ACCENT}>
          {monotonicityIntervals.map((m, i) => (
            <div key={i} style={{ padding: '4px 0', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge
                text={m.direction === 'increasing' ? '↑ Increasing' : '↓ Decreasing'}
                color={m.direction === 'increasing' ? GREEN : RED}
              />
              <MathExpr tex={m.tex} />
            </div>
          ))}
        </Section>
      )}

      {/* ── Concavity ───────────────────────────────────────── */}
      {concavityIntervals.length > 0 && (
        <Section title="Concavity" color={VIOLET}>
          {concavityIntervals.map((c, i) => (
            <div key={i} style={{ padding: '4px 0', borderBottom: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge
                text={c.direction === 'up' ? '∪ Concave Up' : '∩ Concave Down'}
                color={c.direction === 'up' ? ACCENT : ORANGE}
              />
              <MathExpr tex={c.tex} />
            </div>
          ))}
        </Section>
      )}

      {/* ── Tangent Line ────────────────────────────────────── */}
      {tangentPoint && (
        <Section title="Equation of Tangent Line" color={VIOLET}>
          <div style={{ padding: '4px 0', borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Badge text="At point" color={VIOLET} />
              <span style={{ fontSize: 11, color: MUTED, fontFamily: 'JetBrains Mono' }}>
                x ≈ {tangentPoint.x.toFixed(6)}
              </span>
            </div>
            <MathExpr tex={`\\text{Point: }\\left(${tangentPoint.xTex},\\;${tangentPoint.yTex}\\right)`} />
            <div style={{ marginTop: 6 }}>
              <MathExpr tex={`\\text{Slope: }m = f'(${tangentPoint.xTex}) = ${tangentPoint.slope.toPrecision(6)}`} />
            </div>
            <div style={{ marginTop: 6 }}>
              <MathExpr tex={tangentPoint.tangentTex} />
            </div>
          </div>

          {/* Custom tangent x input */}
          {onTangentXChange && (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: MUTED, fontFamily: 'JetBrains Mono' }}>Tangent at x =</span>
              <input
                type="number"
                defaultValue={tangentX}
                step="0.1"
                onBlur={e => {
                  const v = parseFloat(e.target.value);
                  if (!isNaN(v)) onTangentXChange(v);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    const v = parseFloat((e.target as HTMLInputElement).value);
                    if (!isNaN(v)) onTangentXChange(v);
                  }
                }}
                style={{
                  width: 80, padding: '4px 8px', borderRadius: 6,
                  background: 'oklch(0.27 0.03 250)',
                  border: '1px solid oklch(0.40 0.025 250)',
                  color: TEXT, fontSize: 12,
                  fontFamily: 'JetBrains Mono, monospace',
                  outline: 'none',
                }}
              />
            </div>
          )}
        </Section>
      )}

    </div>
  );
}
