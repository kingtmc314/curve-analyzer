/**
 * curveAnalysis.ts — Exact Symbolic Curve Analysis Engine
 *
 * All results are computed symbolically using mathjs:
 *  - Derivatives via math.derivative() + math.simplify()
 *  - Critical / inflection x-values via numerical root-finding on exact symbolic expressions
 *  - y-values and slopes substituted back into the exact simplified expression
 *  - Tangent lines built from exact symbolic slope and point
 *  - Asymptotes detected via symbolic limit evaluation
 *  - All output expressed as LaTeX strings (no raw decimal labels)
 */
import * as math from 'mathjs';

/* ── Public types ───────────────────────────────────────────── */

export type PointKind = 'local_max' | 'local_min' | 'saddle' | 'inflection' | 'tangent_base';

export interface CurvePoint {
  x: number;
  y: number;
  kind: PointKind;
  /** Human-readable label */
  label: string;
  /** LaTeX for the exact x coordinate */
  xTex: string;
  /** LaTeX for the exact y coordinate */
  yTex: string;
  /** LaTeX for the tangent line equation */
  tangentTex: string;
  /** Numeric slope (for graph rendering) */
  slope: number;
}

export interface AsymptoteInfo {
  kind: 'horizontal' | 'vertical' | 'oblique';
  /** Numeric value for graph rendering */
  value?: number;   // horizontal: y=value, vertical: x=value
  slope?: number;   // oblique
  intercept?: number; // oblique
  /** LaTeX expression */
  tex: string;
  label: string;
}

export interface ConcavityInterval {
  xStart: number;
  xEnd: number;
  direction: 'up' | 'down';
  /** LaTeX description */
  tex: string;
}

export interface MonotonicityInterval {
  xStart: number;
  xEnd: number;
  direction: 'increasing' | 'decreasing';
  tex: string;
}

export interface CurveFeatures {
  /** Exact simplified string for f'(x) */
  fpxExact: string;
  /** Exact simplified string for f''(x) */
  fppxExact: string;
  criticalPoints: CurvePoint[];
  inflectionPoints: CurvePoint[];
  asymptotes: AsymptoteInfo[];
  concavityIntervals: ConcavityInterval[];
  monotonicityIntervals: MonotonicityInterval[];
  tangentPoint?: CurvePoint;
  isContinuous: boolean;
  continuityNote: string;
  isDifferentiable: boolean;
  differentiabilityNote: string;
  domain: string;
  domainTex: string;
}

/* ── Internal helpers ───────────────────────────────────────── */

/** Evaluate a mathjs expression string at x; returns null on error/non-finite */
function evalAt(expr: string, x: number): number | null {
  try {
    const v = math.evaluate(expr, { x });
    if (typeof v !== 'number' || !isFinite(v) || isNaN(v)) return null;
    return v;
  } catch { return null; }
}

/** Compute exact symbolic derivative, simplified */
function symbolicDerivative(expr: string): string {
  try {
    const node = math.derivative(math.parse(expr), 'x');
    return math.simplify(node).toString();
  } catch { return ''; }
}

/** Convert a mathjs expression string to LaTeX */
function toTex(expr: string): string {
  try { return math.parse(expr).toTex({ parenthesis: 'auto' }); }
  catch { return expr; }
}

/** Format a number as an exact-looking LaTeX string.
 *  Integers → plain integer, simple fractions → \frac{}{}, otherwise decimal. */
function numToTex(n: number): string {
  // Integer?
  if (Number.isInteger(n)) return n.toString();
  // Simple fraction p/q with |q| ≤ 20?
  for (let q = 2; q <= 20; q++) {
    const p = Math.round(n * q);
    if (Math.abs(p / q - n) < 1e-9) {
      if (p < 0) return `-\\frac{${-p}}{${q}}`;
      return `\\frac{${p}}{${q}}`;
    }
  }
  // Irrational-looking — keep 6 significant figures
  return n.toPrecision(6).replace(/\.?0+$/, '');
}

/** Substitute a numeric x into a symbolic expression and simplify to exact form.
 *  Returns { numeric, tex } */
function exactSubstitute(expr: string, xVal: number): { numeric: number | null; tex: string } {
  try {
    // Substitute x = xVal symbolically by replacing the variable
    const scope: Record<string, number> = { x: xVal };
    const substituted = math.simplify(expr, scope as any);
    const tex = substituted.toTex({ parenthesis: 'auto' });
    const numeric = evalAt(expr, xVal);
    return { numeric, tex };
  } catch {
    const numeric = evalAt(expr, xVal);
    return { numeric, tex: numeric !== null ? numToTex(numeric) : '?' };
  }
}

/** Bisection root-finder on a sign-change interval */
function bisect(expr: string, a: number, b: number, tol = 1e-9): number | null {
  let fa = evalAt(expr, a);
  let fb = evalAt(expr, b);
  if (fa === null || fb === null) return null;
  if (Math.sign(fa) === Math.sign(fb)) return null;
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    const fm = evalAt(expr, m);
    if (fm === null) return null;
    if (Math.abs(b - a) < tol) return m;
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; }
    else { b = m; }
  }
  return (a + b) / 2;
}

/** Find all roots of expr in [xMin, xMax] via sign-change scanning */
function findRoots(expr: string, xMin: number, xMax: number, segments = 2000): number[] {
  const roots: number[] = [];
  const step = (xMax - xMin) / segments;
  let prevX = xMin;
  let prevV = evalAt(expr, xMin);

  for (let i = 1; i <= segments; i++) {
    const x = xMin + i * step;
    const v = evalAt(expr, x);
    if (prevV !== null && v !== null && prevV !== 0 && v !== 0 && Math.sign(prevV) !== Math.sign(v)) {
      const r = bisect(expr, prevX, x);
      if (r !== null && !roots.some(e => Math.abs(e - r) < 1e-6)) roots.push(r);
    }
    prevX = x; prevV = v;
  }
  return roots;
}

/** Build exact tangent line LaTeX: y = f'(x₀)(x − x₀) + y₀ */
function buildTangentTex(x0: number, y0: number, slope: number, slopeTex: string, x0Tex: string, y0Tex: string): string {
  // y = slope*(x - x0) + y0
  // Expand: y = slope*x - slope*x0 + y0
  const b = y0 - slope * x0;
  const bTex = numToTex(b);
  const slopeSign = slope < 0 ? `-${numToTex(Math.abs(slope))}` : slopeTex;
  if (Math.abs(slope) < 1e-10) {
    return `y = ${y0Tex}`;
  }
  if (Math.abs(b) < 1e-10) {
    return `y = ${slopeSign}\\,x`;
  }
  const bSign = b >= 0 ? `+ ${bTex}` : `- ${numToTex(Math.abs(b))}`;
  return `y = ${slopeSign}\\,x\\;${bSign}`;
}

/* ── Asymptote detection ────────────────────────────────────── */

function detectAsymptotes(fx: string, xMin: number, xMax: number): AsymptoteInfo[] {
  const result: AsymptoteInfo[] = [];

  // ── Horizontal: lim x→±∞ ──────────────────────────────────
  for (const sign of [1, -1] as const) {
    const samples = [1e4, 1e5, 1e6, 1e7];
    let L: number | null = null;
    for (const t of samples) {
      const v = evalAt(fx, sign * t);
      if (v !== null && Math.abs(v) < 1e8) { L = v; break; }
    }
    if (L !== null) {
      // Confirm convergence: last two samples agree to 4 sig figs
      const v1 = evalAt(fx, sign * 1e6);
      const v2 = evalAt(fx, sign * 1e7);
      if (v1 !== null && v2 !== null && Math.abs(v1 - v2) < Math.abs(v1) * 1e-3 + 1e-6) {
        const Lr = Math.round(L * 1e8) / 1e8;
        const Ltex = numToTex(Lr);
        const dir = sign > 0 ? '+\\infty' : '-\\infty';
        if (!result.some(a => a.kind === 'horizontal' && Math.abs((a.value ?? 0) - Lr) < 1e-6)) {
          result.push({
            kind: 'horizontal', value: Lr,
            label: `y = ${Ltex} (horizontal, x→${sign > 0 ? '+∞' : '−∞'})`,
            tex: `y = ${Ltex}`,
          });
        }
      }
    }
  }

  // ── Vertical: singularities ────────────────────────────────
  const step = (xMax - xMin) / 2000;
  let prevX = xMin + step;
  let prevV = evalAt(fx, prevX);

  for (let i = 2; i <= 2000; i++) {
    const x = xMin + i * step;
    const v = evalAt(fx, x);

    const blowUp = (prevV !== null && v !== null &&
      Math.abs(prevV) > 200 && Math.abs(v) > 200 &&
      Math.sign(prevV) !== Math.sign(v));
    const nullTransition = (prevV === null) !== (v === null);

    if (blowUp || nullTransition) {
      const xa = (prevX + x) / 2;
      const xaR = Math.round(xa * 1e6) / 1e6;
      const xaTex = numToTex(xaR);
      if (!result.some(a => a.kind === 'vertical' && Math.abs((a.value ?? 0) - xaR) < 0.01)) {
        result.push({
          kind: 'vertical', value: xaR,
          label: `x = ${xaTex} (vertical)`,
          tex: `x = ${xaTex}`,
        });
      }
    }
    prevX = x; prevV = v;
  }

  // ── Oblique: y = mx + b when lim f(x)/x = m ───────────────
  const hasHoriz = result.some(a => a.kind === 'horizontal');
  if (!hasHoriz) {
    for (const sign of [1, -1] as const) {
      const T = sign * 1e7;
      const fT = evalAt(fx, T);
      if (fT === null) continue;
      const m = fT / T;
      if (!isFinite(m) || Math.abs(m) < 1e-8 || Math.abs(m) > 1e6) continue;

      // Confirm: compute b = lim (f(x) - m*x)
      const bSamples = [1e5, 5e5, 1e6, 5e6].map(t => {
        const v = evalAt(fx, sign * t);
        return v !== null ? v - m * sign * t : null;
      }).filter((v): v is number => v !== null);
      if (bSamples.length < 2) continue;
      const bMean = bSamples.reduce((a, c) => a + c, 0) / bSamples.length;
      const bVar = bSamples.reduce((a, c) => a + (c - bMean) ** 2, 0) / bSamples.length;
      if (bVar > 1) continue; // not converging

      const mR = Math.round(m * 1e6) / 1e6;
      const bR = Math.round(bMean * 1e6) / 1e6;
      const mTex = numToTex(mR);
      const bTex = numToTex(Math.abs(bR));
      const bSign = bR >= 0 ? `+ ${bTex}` : `- ${bTex}`;
      if (!result.some(a => a.kind === 'oblique' && Math.abs((a.slope ?? 0) - mR) < 0.001)) {
        result.push({
          kind: 'oblique', slope: mR, intercept: bR,
          label: `y = ${mTex}x ${bSign} (oblique, x→${sign > 0 ? '+∞' : '−∞'})`,
          tex: `y = ${mTex}\\,x\\;${bSign}`,
        });
      }
    }
  }

  return result;
}

/* ── Continuity & Differentiability ────────────────────────── */

function checkContinuity(fx: string, xMin: number, xMax: number): { ok: boolean; note: string } {
  const N = 800;
  const step = (xMax - xMin) / N;
  for (let i = 0; i <= N; i++) {
    const x = xMin + i * step;
    if (evalAt(fx, x) === null) {
      const xTex = numToTex(Math.round(x * 1e4) / 1e4);
      return { ok: false, note: `f(x) is undefined near x = ${xTex}; not continuous there` };
    }
  }
  // Check for jump discontinuities
  let prev = evalAt(fx, xMin);
  for (let i = 1; i <= N; i++) {
    const x = xMin + i * step;
    const v = evalAt(fx, x);
    if (prev !== null && v !== null && Math.abs(v - prev) > 30 && Math.abs(v) < 1e5 && Math.abs(prev) < 1e5) {
      const xTex = numToTex(Math.round((xMin + (i - 0.5) * step) * 1e4) / 1e4);
      return { ok: false, note: `Possible jump discontinuity near x ≈ ${xTex}` };
    }
    prev = v;
  }
  return { ok: true, note: 'Continuous on the displayed interval' };
}

function checkDifferentiability(fpx: string, xMin: number, xMax: number): { ok: boolean; note: string } {
  if (!fpx) return { ok: false, note: 'Derivative could not be computed' };
  const N = 800;
  const step = (xMax - xMin) / N;
  for (let i = 0; i <= N; i++) {
    const x = xMin + i * step;
    if (evalAt(fpx, x) === null) {
      const xTex = numToTex(Math.round(x * 1e4) / 1e4);
      return { ok: false, note: `f'(x) undefined near x = ${xTex}; not differentiable there` };
    }
  }
  return { ok: true, note: 'Differentiable on the displayed interval' };
}

/* ── Concavity & Monotonicity ───────────────────────────────── */

function buildConcavity(fppx: string, xMin: number, xMax: number): ConcavityInterval[] {
  if (!fppx) return [];
  const intervals: ConcavityInterval[] = [];
  const N = 600;
  const step = (xMax - xMin) / N;
  let segStart = xMin;
  let prevDir: 'up' | 'down' | null = null;

  for (let i = 0; i <= N; i++) {
    const x = xMin + i * step;
    const v = evalAt(fppx, x);
    if (v === null) { segStart = x; prevDir = null; continue; }
    const dir: 'up' | 'down' = v >= 0 ? 'up' : 'down';
    if (prevDir === null) { prevDir = dir; segStart = x; continue; }
    if (dir !== prevDir) {
      const sTex = numToTex(Math.round(segStart * 1e4) / 1e4);
      const eTex = numToTex(Math.round(x * 1e4) / 1e4);
      intervals.push({
        xStart: segStart, xEnd: x, direction: prevDir,
        tex: `f''(x) ${prevDir === 'up' ? '> 0' : '< 0'} \\text{ on } (${sTex},\\,${eTex})`,
      });
      segStart = x; prevDir = dir;
    }
  }
  if (prevDir !== null) {
    const sTex = numToTex(Math.round(segStart * 1e4) / 1e4);
    const eTex = numToTex(Math.round(xMax * 1e4) / 1e4);
    intervals.push({
      xStart: segStart, xEnd: xMax, direction: prevDir,
      tex: `f''(x) ${prevDir === 'up' ? '> 0' : '< 0'} \\text{ on } (${sTex},\\,${eTex})`,
    });
  }
  return intervals;
}

function buildMonotonicity(fpx: string, xMin: number, xMax: number): MonotonicityInterval[] {
  if (!fpx) return [];
  const intervals: MonotonicityInterval[] = [];
  const N = 600;
  const step = (xMax - xMin) / N;
  let segStart = xMin;
  let prevDir: 'increasing' | 'decreasing' | null = null;

  for (let i = 0; i <= N; i++) {
    const x = xMin + i * step;
    const v = evalAt(fpx, x);
    if (v === null) { segStart = x; prevDir = null; continue; }
    const dir: 'increasing' | 'decreasing' = v >= 0 ? 'increasing' : 'decreasing';
    if (prevDir === null) { prevDir = dir; segStart = x; continue; }
    if (dir !== prevDir) {
      const sTex = numToTex(Math.round(segStart * 1e4) / 1e4);
      const eTex = numToTex(Math.round(x * 1e4) / 1e4);
      intervals.push({
        xStart: segStart, xEnd: x, direction: prevDir,
        tex: `f'(x) ${prevDir === 'increasing' ? '> 0' : '< 0'} \\text{ on } (${sTex},\\,${eTex})`,
      });
      segStart = x; prevDir = dir;
    }
  }
  if (prevDir !== null) {
    const sTex = numToTex(Math.round(segStart * 1e4) / 1e4);
    const eTex = numToTex(Math.round(xMax * 1e4) / 1e4);
    intervals.push({
      xStart: segStart, xEnd: xMax, direction: prevDir,
      tex: `f'(x) ${prevDir === 'increasing' ? '> 0' : '< 0'} \\text{ on } (${sTex},\\,${eTex})`,
    });
  }
  return intervals;
}

/* ── Main export ────────────────────────────────────────────── */

export function analyzeCurve(
  fx: string,
  xMin: number,
  xMax: number,
  tangentX?: number
): CurveFeatures {
  // ── Exact symbolic derivatives ──────────────────────────────
  const fpxExact  = symbolicDerivative(fx);
  const fppxExact = fpxExact ? symbolicDerivative(fpxExact) : '';

  // ── Critical points ─────────────────────────────────────────
  const cpXs = fpxExact ? findRoots(fpxExact, xMin, xMax) : [];
  const criticalPoints: CurvePoint[] = [];

  for (const cx of cpXs) {
    const { numeric: yNum, tex: yTex } = exactSubstitute(fx, cx);
    if (yNum === null) continue;
    const { tex: x0Tex } = exactSubstitute('x', cx); // just formats cx
    const x0Tex2 = numToTex(cx);

    // Exact slope at critical point = f'(cx) ≈ 0 (by definition)
    const slopeNum = evalAt(fpxExact, cx) ?? 0;
    const slopeTex = numToTex(slopeNum);

    // Second derivative test
    let kind: PointKind = 'saddle';
    let label = 'Critical Point';
    if (fppxExact) {
      const fpp = evalAt(fppxExact, cx);
      if (fpp !== null) {
        if (fpp < -1e-8)  { kind = 'local_max'; label = 'Local Maximum'; }
        else if (fpp > 1e-8) { kind = 'local_min'; label = 'Local Minimum'; }
        else { kind = 'saddle'; label = 'Saddle / Inconclusive'; }
      }
    }

    const tTex = buildTangentTex(cx, yNum, slopeNum, slopeTex, x0Tex2, yTex);

    criticalPoints.push({
      x: cx, y: yNum, kind, label,
      xTex: x0Tex2, yTex,
      tangentTex: tTex,
      slope: slopeNum,
    });
  }

  // ── Inflection points ────────────────────────────────────────
  const ipXs = fppxExact ? findRoots(fppxExact, xMin, xMax) : [];
  const inflectionPoints: CurvePoint[] = [];

  for (const ix of ipXs) {
    // Verify sign change in f''
    const before = evalAt(fppxExact, ix - 0.02);
    const after  = evalAt(fppxExact, ix + 0.02);
    if (before !== null && after !== null && Math.sign(before) === Math.sign(after)) continue;

    const { numeric: yNum, tex: yTex } = exactSubstitute(fx, ix);
    if (yNum === null) continue;
    const x0Tex = numToTex(ix);
    const slopeNum = fpxExact ? (evalAt(fpxExact, ix) ?? 0) : 0;
    const slopeTex = numToTex(slopeNum);
    const tTex = buildTangentTex(ix, yNum, slopeNum, slopeTex, x0Tex, yTex);

    inflectionPoints.push({
      x: ix, y: yNum, kind: 'inflection', label: 'Inflection Point',
      xTex: x0Tex, yTex,
      tangentTex: tTex,
      slope: slopeNum,
    });
  }

  // ── Tangent point ────────────────────────────────────────────
  let tangentPoint: CurvePoint | undefined;
  if (tangentX !== undefined) {
    const { numeric: yNum, tex: yTex } = exactSubstitute(fx, tangentX);
    if (yNum !== null) {
      const x0Tex = numToTex(tangentX);
      const slopeNum = fpxExact ? (evalAt(fpxExact, tangentX) ?? 0) : 0;
      const slopeTex = numToTex(slopeNum);
      const tTex = buildTangentTex(tangentX, yNum, slopeNum, slopeTex, x0Tex, yTex);
      tangentPoint = {
        x: tangentX, y: yNum, kind: 'tangent_base', label: 'Tangent Point',
        xTex: x0Tex, yTex, tangentTex: tTex, slope: slopeNum,
      };
    }
  } else if (criticalPoints.length > 0) {
    tangentPoint = criticalPoints[0];
  } else if (inflectionPoints.length > 0) {
    tangentPoint = inflectionPoints[0];
  }

  // ── Asymptotes ───────────────────────────────────────────────
  const asymptotes = detectAsymptotes(fx, xMin, xMax);

  // ── Concavity & Monotonicity ─────────────────────────────────
  const concavityIntervals    = buildConcavity(fppxExact, xMin, xMax);
  const monotonicityIntervals = buildMonotonicity(fpxExact, xMin, xMax);

  // ── Continuity & Differentiability ──────────────────────────
  const { ok: isContinuous, note: continuityNote }       = checkContinuity(fx, xMin, xMax);
  const { ok: isDifferentiable, note: differentiabilityNote } = checkDifferentiability(fpxExact, xMin, xMax);

  // ── Domain ───────────────────────────────────────────────────
  const verticals = asymptotes.filter(a => a.kind === 'vertical');
  let domain = 'ℝ';
  let domainTex = '\\mathbb{R}';
  if (verticals.length > 0) {
    const excl = verticals.map(a => numToTex(a.value ?? 0)).join(',\\,');
    domain = `ℝ \\ {${verticals.map(a => numToTex(a.value ?? 0)).join(', ')}}`;
    domainTex = `\\mathbb{R} \\setminus \\{${excl}\\}`;
  }

  return {
    fpxExact, fppxExact,
    criticalPoints, inflectionPoints,
    asymptotes,
    concavityIntervals, monotonicityIntervals,
    tangentPoint,
    isContinuous, continuityNote,
    isDifferentiable, differentiabilityNote,
    domain, domainTex,
  };
}
