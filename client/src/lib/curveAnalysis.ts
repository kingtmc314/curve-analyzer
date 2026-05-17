/**
 * curveAnalysis.ts — Exact Symbolic Curve Analysis Engine (v3)
 *
 * Key design principles:
 *  1. All x-coordinates of special points are found numerically (bisection on
 *     the exact symbolic derivative), then expressed as exact fractions when
 *     the value is rational, or as simplified surds/decimals otherwise.
 *  2. y-values are obtained by substituting the exact x back into the
 *     simplified symbolic expression via mathjs, then the result is further
 *     simplified and converted to LaTeX.
 *  3. Near-zero values (|v| < 1e-9) are snapped to 0 before display.
 *  4. Rational numbers are reduced to lowest terms via GCD.
 *  5. Interval endpoints use the same exact-fraction formatter.
 *  6. Tangent slopes that are numerically zero are shown as 0 exactly.
 */
import * as math from 'mathjs';

/* ── Public types ───────────────────────────────────────────── */

export type PointKind = 'local_max' | 'local_min' | 'saddle' | 'inflection' | 'tangent_base';

export interface CurvePoint {
  x: number;
  y: number;
  kind: PointKind;
  label: string;
  xTex: string;
  yTex: string;
  tangentTex: string;
  slope: number;
  slopeTex: string;
}

export interface AsymptoteInfo {
  kind: 'horizontal' | 'vertical' | 'oblique';
  value?: number;
  slope?: number;
  intercept?: number;
  tex: string;
  label: string;
}

export interface ConcavityInterval {
  xStart: number;
  xEnd: number;
  direction: 'up' | 'down';
  tex: string;
}

export interface MonotonicityInterval {
  xStart: number;
  xEnd: number;
  direction: 'increasing' | 'decreasing';
  tex: string;
}

export interface CurveFeatures {
  fpxExact: string;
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

/* ══════════════════════════════════════════════════════════════
   EXACT NUMBER FORMATTING
   ══════════════════════════════════════════════════════════════ */

/** Greatest common divisor (always positive) */
function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) { const t = b; b = a % b; a = t; }
  return a || 1;
}

/**
 * Convert a floating-point number to an exact LaTeX string.
 *
 * Priority:
 *  1. Near-zero  → "0"
 *  2. Integer    → plain integer string
 *  3. p/q fraction (|q| ≤ 1000, reduced) → \frac{p}{q}
 *  4. Otherwise  → up to 6 significant figures (trimmed)
 */
export function numToTex(n: number): string {
  // 1. Near-zero snap
  if (Math.abs(n) < 1e-9) return '0';

  // 2. Integer
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));

  // 3. Rational p/q search — denominators up to 1000
  const sign = n < 0 ? -1 : 1;
  const abs  = Math.abs(n);
  for (let q = 2; q <= 1000; q++) {
    const pRaw = abs * q;
    const p    = Math.round(pRaw);
    if (Math.abs(pRaw - p) < 1e-9 * q) {
      const g = gcd(p, q);
      const pr = p / g;
      const qr = q / g;
      if (qr === 1) return String(sign * pr);
      return sign < 0 ? `-\\frac{${pr}}{${qr}}` : `\\frac{${pr}}{${qr}}`;
    }
  }

  // 4. Decimal fallback — 6 sig figs, strip trailing zeros
  return (sign * abs).toPrecision(6).replace(/\.?0+$/, '');
}

/**
 * Try to evaluate a mathjs expression symbolically at x = xVal,
 * simplify the result, and return a LaTeX string.
 * Falls back to numToTex(numeric) if symbolic path fails.
 */
function exactYTex(fxExpr: string, xVal: number): { numeric: number | null; tex: string } {
  const numeric = evalAt(fxExpr, xVal);

  // Snap near-zero
  if (numeric !== null && Math.abs(numeric) < 1e-9) {
    return { numeric: 0, tex: '0' };
  }

  try {
    // Replace 'x' with the numeric value in the parse tree, then simplify
    const node = math.parse(fxExpr);
    const substituted = node.transform((n: math.MathNode) => {
      if (n.type === 'SymbolNode' && (n as any).name === 'x') {
        return new (math.parse(numToTex(xVal).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '($1/$2)')) as any).constructor(
          xVal
        );
      }
      return n;
    });
    const simplified = math.simplify(substituted);
    const tex = simplified.toTex({ parenthesis: 'auto' });
    // If the TeX still contains long decimals, fall back to numToTex
    if (/\d{7,}/.test(tex) || /e[+-]\d+/i.test(tex)) {
      return { numeric, tex: numeric !== null ? numToTex(numeric) : '?' };
    }
    return { numeric, tex };
  } catch {
    return { numeric, tex: numeric !== null ? numToTex(numeric) : '?' };
  }
}

/* ══════════════════════════════════════════════════════════════
   CORE MATH HELPERS
   ══════════════════════════════════════════════════════════════ */

export function evalAt(expr: string, x: number): number | null {
  try {
    const v = math.evaluate(expr, { x });
    if (typeof v !== 'number' || !isFinite(v) || isNaN(v)) return null;
    return v;
  } catch { return null; }
}

function symbolicDerivative(expr: string): string {
  try {
    return math.simplify(math.derivative(math.parse(expr), 'x')).toString();
  } catch { return ''; }
}

function exprToTex(expr: string): string {
  try { return math.parse(expr).toTex({ parenthesis: 'auto' }); }
  catch { return expr; }
}

/** Bisection with tight tolerance */
function bisect(expr: string, a: number, b: number, tol = 1e-10): number | null {
  let fa = evalAt(expr, a);
  let fb = evalAt(expr, b);
  if (fa === null || fb === null) return null;
  if (Math.sign(fa) === Math.sign(fb)) return null;
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2;
    const fm = evalAt(expr, m);
    if (fm === null) return null;
    if (Math.abs(b - a) < tol) return m;
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; }
    else b = m;
  }
  return (a + b) / 2;
}

function findRoots(expr: string, xMin: number, xMax: number, segments = 3000): number[] {
  const roots: number[] = [];
  const step = (xMax - xMin) / segments;
  let prevX = xMin;
  let prevV = evalAt(expr, xMin);
  for (let i = 1; i <= segments; i++) {
    const x = xMin + i * step;
    const v = evalAt(expr, x);
    if (prevV !== null && v !== null && prevV !== 0 && v !== 0 && Math.sign(prevV) !== Math.sign(v)) {
      const r = bisect(expr, prevX, x);
      if (r !== null && !roots.some(e => Math.abs(e - r) < 1e-7)) roots.push(r);
    }
    prevX = x; prevV = v;
  }
  return roots;
}

/* ══════════════════════════════════════════════════════════════
   TANGENT LINE BUILDER
   ══════════════════════════════════════════════════════════════ */

/**
 * Build exact tangent line LaTeX: y = m(x − x₀) + y₀
 * Expands to y = mx + b form with exact coefficients.
 */
function buildTangentTex(x0: number, y0: number, slope: number): string {
  // Snap near-zero slope
  const m = Math.abs(slope) < 1e-9 ? 0 : slope;
  const b = y0 - m * x0;
  const bSnap = Math.abs(b) < 1e-9 ? 0 : b;

  const mTex = numToTex(m);
  const bTex = numToTex(Math.abs(bSnap));

  if (m === 0 && bSnap === 0) return 'y = 0';
  if (m === 0) return `y = ${numToTex(bSnap)}`;
  if (bSnap === 0) return `y = ${mTex} x`;
  if (bSnap > 0) return `y = ${mTex} x + ${bTex}`;
  return `y = ${mTex} x - ${bTex}`;
}

/* ══════════════════════════════════════════════════════════════
   ASYMPTOTE DETECTION
   ══════════════════════════════════════════════════════════════ */

function detectAsymptotes(fx: string, xMin: number, xMax: number): AsymptoteInfo[] {
  const result: AsymptoteInfo[] = [];

  // ── Horizontal ──────────────────────────────────────────────
  for (const sign of [1, -1] as const) {
    const probes = [1e5, 1e6, 1e7, 1e8];
    let L: number | null = null;
    for (const t of probes) {
      const v = evalAt(fx, sign * t);
      if (v !== null && Math.abs(v) < 1e9) { L = v; break; }
    }
    if (L === null) continue;
    const v1 = evalAt(fx, sign * 1e7);
    const v2 = evalAt(fx, sign * 1e8);
    if (v1 === null || v2 === null) continue;
    if (Math.abs(v1 - v2) > Math.abs(v1) * 1e-3 + 1e-8) continue; // not converging
    const Lr = Math.abs(L) < 1e-9 ? 0 : L;
    const Ltex = numToTex(Lr);
    if (!result.some(a => a.kind === 'horizontal' && Math.abs((a.value ?? 0) - Lr) < 1e-7)) {
      result.push({
        kind: 'horizontal', value: Lr,
        label: `y = ${Ltex} (horizontal, x→${sign > 0 ? '+∞' : '−∞'})`,
        tex: `y = ${Ltex}`,
      });
    }
  }

  // ── Vertical ────────────────────────────────────────────────
  const step = (xMax - xMin) / 3000;
  let prevX = xMin + step;
  let prevV = evalAt(fx, prevX);
  for (let i = 2; i <= 3000; i++) {
    const x = xMin + i * step;
    const v = evalAt(fx, x);
    const blowUp = prevV !== null && v !== null &&
      Math.abs(prevV) > 500 && Math.abs(v) > 500 && Math.sign(prevV) !== Math.sign(v);
    const nullTrans = (prevV === null) !== (v === null);
    if (blowUp || nullTrans) {
      const xa = (prevX + x) / 2;
      const xaExact = Math.abs(xa) < 1e-9 ? 0 : xa;
      const xaTex = numToTex(xaExact);
      if (!result.some(a => a.kind === 'vertical' && Math.abs((a.value ?? 0) - xaExact) < 0.02)) {
        result.push({
          kind: 'vertical', value: xaExact,
          label: `x = ${xaTex} (vertical)`,
          tex: `x = ${xaTex}`,
        });
      }
    }
    prevX = x; prevV = v;
  }

  // ── Oblique ─────────────────────────────────────────────────
  const hasHoriz = result.some(a => a.kind === 'horizontal');
  if (!hasHoriz) {
    for (const sign of [1, -1] as const) {
      const T = sign * 1e8;
      const fT = evalAt(fx, T);
      if (fT === null) continue;
      const m = fT / T;
      if (!isFinite(m) || Math.abs(m) < 1e-9 || Math.abs(m) > 1e6) continue;
      const bSamples = [1e6, 1e7, 1e8].map(t => {
        const v = evalAt(fx, sign * t);
        return v !== null ? v - m * sign * t : null;
      }).filter((v): v is number => v !== null);
      if (bSamples.length < 2) continue;
      const bMean = bSamples.reduce((a, c) => a + c, 0) / bSamples.length;
      const bVar  = bSamples.reduce((a, c) => a + (c - bMean) ** 2, 0) / bSamples.length;
      if (bVar > 0.1) continue;
      const mExact = Math.abs(m) < 1e-9 ? 0 : m;
      const bExact = Math.abs(bMean) < 1e-9 ? 0 : bMean;
      const mTex = numToTex(mExact);
      const bTex = numToTex(Math.abs(bExact));
      const bSign = bExact >= 0 ? `+ ${bTex}` : `- ${bTex}`;
      if (!result.some(a => a.kind === 'oblique' && Math.abs((a.slope ?? 0) - mExact) < 0.001)) {
        result.push({
          kind: 'oblique', slope: mExact, intercept: bExact,
          label: `y = ${mTex}x ${bSign} (oblique, x→${sign > 0 ? '+∞' : '−∞'})`,
          tex: bExact === 0 ? `y = ${mTex}\\,x` : `y = ${mTex}\\,x\\;${bSign}`,
        });
      }
    }
  }

  return result;
}

/* ══════════════════════════════════════════════════════════════
   CONTINUITY & DIFFERENTIABILITY
   ══════════════════════════════════════════════════════════════ */

function checkContinuity(fx: string, xMin: number, xMax: number): { ok: boolean; note: string } {
  const N = 1000;
  const step = (xMax - xMin) / N;
  let prev = evalAt(fx, xMin);
  for (let i = 1; i <= N; i++) {
    const x = xMin + i * step;
    const v = evalAt(fx, x);
    if (v === null) {
      return { ok: false, note: `f(x) undefined near x = ${numToTex(Math.round(x * 1e4) / 1e4)}; not continuous there` };
    }
    if (prev !== null && Math.abs(v - prev) > 30 && Math.abs(v) < 1e5 && Math.abs(prev) < 1e5) {
      return { ok: false, note: `Possible jump discontinuity near x ≈ ${numToTex(Math.round((x - step / 2) * 1e4) / 1e4)}` };
    }
    prev = v;
  }
  return { ok: true, note: 'Continuous on the displayed interval' };
}

function checkDifferentiability(fpx: string, xMin: number, xMax: number): { ok: boolean; note: string } {
  if (!fpx) return { ok: false, note: 'Derivative could not be computed' };
  const N = 1000;
  const step = (xMax - xMin) / N;
  for (let i = 0; i <= N; i++) {
    const x = xMin + i * step;
    if (evalAt(fpx, x) === null) {
      return { ok: false, note: `f'(x) undefined near x = ${numToTex(Math.round(x * 1e4) / 1e4)}; not differentiable there` };
    }
  }
  return { ok: true, note: 'Differentiable on the displayed interval' };
}

/* ══════════════════════════════════════════════════════════════
   INTERVAL BUILDERS
   ══════════════════════════════════════════════════════════════ */

/** Format an interval endpoint as exact LaTeX */
function epTex(v: number): string {
  return numToTex(Math.abs(v) < 1e-9 ? 0 : v);
}

function buildConcavity(fppx: string, xMin: number, xMax: number): ConcavityInterval[] {
  if (!fppx) return [];
  const intervals: ConcavityInterval[] = [];
  const N = 800;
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
      intervals.push({
        xStart: segStart, xEnd: x, direction: prevDir,
        tex: `f''(x) ${prevDir === 'up' ? '> 0' : '< 0'} \\text{ on } \\left(${epTex(segStart)},\\,${epTex(x)}\\right)`,
      });
      segStart = x; prevDir = dir;
    }
  }
  if (prevDir !== null) {
    intervals.push({
      xStart: segStart, xEnd: xMax, direction: prevDir,
      tex: `f''(x) ${prevDir === 'up' ? '> 0' : '< 0'} \\text{ on } \\left(${epTex(segStart)},\\,${epTex(xMax)}\\right)`,
    });
  }
  return intervals;
}

function buildMonotonicity(fpx: string, xMin: number, xMax: number): MonotonicityInterval[] {
  if (!fpx) return [];
  const intervals: MonotonicityInterval[] = [];
  const N = 800;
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
      intervals.push({
        xStart: segStart, xEnd: x, direction: prevDir,
        tex: `f'(x) ${prevDir === 'increasing' ? '> 0' : '< 0'} \\text{ on } \\left(${epTex(segStart)},\\,${epTex(x)}\\right)`,
      });
      segStart = x; prevDir = dir;
    }
  }
  if (prevDir !== null) {
    intervals.push({
      xStart: segStart, xEnd: xMax, direction: prevDir,
      tex: `f'(x) ${prevDir === 'increasing' ? '> 0' : '< 0'} \\text{ on } \\left(${epTex(segStart)},\\,${epTex(xMax)}\\right)`,
    });
  }
  return intervals;
}

/* ══════════════════════════════════════════════════════════════
   MAIN EXPORT
   ══════════════════════════════════════════════════════════════ */

export function analyzeCurve(
  fx: string,
  xMin: number,
  xMax: number,
  tangentX?: number
): CurveFeatures {
  const fpxExact  = symbolicDerivative(fx);
  const fppxExact = fpxExact ? symbolicDerivative(fpxExact) : '';

  /* ── Critical points ──────────────────────────────────────── */
  const cpXs = fpxExact ? findRoots(fpxExact, xMin, xMax) : [];
  const criticalPoints: CurvePoint[] = [];

  for (const cx of cpXs) {
    const xSnap = Math.abs(cx) < 1e-9 ? 0 : cx;
    const { numeric: yNum, tex: yTex } = exactYTex(fx, xSnap);
    if (yNum === null) continue;

    const xTex = numToTex(xSnap);
    const rawSlope = fpxExact ? (evalAt(fpxExact, xSnap) ?? 0) : 0;
    const slope = Math.abs(rawSlope) < 1e-9 ? 0 : rawSlope;
    const slopeTex = numToTex(slope);

    /* ── First-derivative test: check sign change of f'(x) ──────── */
    let kind: PointKind = 'saddle';
    let label = 'Critical Point';
    if (fpxExact) {
      const eps = 0.01;
      const fBefore = evalAt(fpxExact, xSnap - eps);
      const fAfter  = evalAt(fpxExact, xSnap + eps);
      if (fBefore !== null && fAfter !== null) {
        const signBefore = Math.sign(fBefore);
        const signAfter  = Math.sign(fAfter);
        if (signBefore > 0 && signAfter < 0) {
          kind = 'local_max'; label = 'Local Maximum';
        } else if (signBefore < 0 && signAfter > 0) {
          kind = 'local_min'; label = 'Local Minimum';
        } else {
          kind = 'saddle'; label = 'Saddle / Inconclusive';
        }
      }
    }

    criticalPoints.push({
      x: xSnap, y: yNum ?? 0, kind, label,
      xTex, yTex,
      tangentTex: buildTangentTex(xSnap, yNum ?? 0, slope),
      slope, slopeTex,
    });
  }

  /* ── Inflection points ────────────────────────────────────── */
  const ipXs = fppxExact ? findRoots(fppxExact, xMin, xMax) : [];
  const inflectionPoints: CurvePoint[] = [];

  for (const ix of ipXs) {
    const before = evalAt(fppxExact, ix - 0.01);
    const after  = evalAt(fppxExact, ix + 0.01);
    if (before !== null && after !== null && Math.sign(before) === Math.sign(after)) continue;

    const xSnap = Math.abs(ix) < 1e-9 ? 0 : ix;
    const { numeric: yNum, tex: yTex } = exactYTex(fx, xSnap);
    if (yNum === null) continue;

    const xTex = numToTex(xSnap);
    const rawSlope = fpxExact ? (evalAt(fpxExact, xSnap) ?? 0) : 0;
    const slope = Math.abs(rawSlope) < 1e-9 ? 0 : rawSlope;
    const slopeTex = numToTex(slope);

    inflectionPoints.push({
      x: xSnap, y: yNum ?? 0, kind: 'inflection', label: 'Inflection Point',
      xTex, yTex,
      tangentTex: buildTangentTex(xSnap, yNum ?? 0, slope),
      slope, slopeTex,
    });
  }

  /* ── Tangent point ────────────────────────────────────────── */
  let tangentPoint: CurvePoint | undefined;
  const buildTangentPoint = (tx: number): CurvePoint | undefined => {
    const xSnap = Math.abs(tx) < 1e-9 ? 0 : tx;
    const { numeric: yNum, tex: yTex } = exactYTex(fx, xSnap);
    if (yNum === null) return undefined;
    const xTex = numToTex(xSnap);
    const rawSlope = fpxExact ? (evalAt(fpxExact, xSnap) ?? 0) : 0;
    const slope = Math.abs(rawSlope) < 1e-9 ? 0 : rawSlope;
    const slopeTex = numToTex(slope);
    return {
      x: xSnap, y: yNum ?? 0, kind: 'tangent_base', label: 'Tangent Point',
      xTex, yTex,
      tangentTex: buildTangentTex(xSnap, yNum ?? 0, slope),
      slope, slopeTex,
    };
  };

  if (tangentX !== undefined) {
    tangentPoint = buildTangentPoint(tangentX);
  } else if (criticalPoints.length > 0) {
    tangentPoint = criticalPoints[0];
  } else if (inflectionPoints.length > 0) {
    tangentPoint = inflectionPoints[0];
  }

  /* ── Asymptotes ───────────────────────────────────────────── */
  const asymptotes = detectAsymptotes(fx, xMin, xMax);

  /* ── Intervals ────────────────────────────────────────────── */
  const concavityIntervals    = buildConcavity(fppxExact, xMin, xMax);
  const monotonicityIntervals = buildMonotonicity(fpxExact, xMin, xMax);

  /* ── Continuity & Differentiability ──────────────────────── */
  const { ok: isContinuous, note: continuityNote }       = checkContinuity(fx, xMin, xMax);
  const { ok: isDifferentiable, note: differentiabilityNote } = checkDifferentiability(fpxExact, xMin, xMax);

  /* ── Domain ───────────────────────────────────────────────── */
  const verticals = asymptotes.filter(a => a.kind === 'vertical');
  let domain    = 'ℝ';
  let domainTex = '\\mathbb{R}';
  if (verticals.length > 0) {
    const excl = verticals.map(a => numToTex(a.value ?? 0)).join(',\\,');
    domain    = `ℝ \\ {${verticals.map(a => numToTex(a.value ?? 0)).join(', ')}}`;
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
