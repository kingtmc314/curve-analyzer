/**
 * CurveSketching — Reference tab with LaTeX-rendered formula tables.
 * Design: Dark Engineering Dashboard
 * Covers: differentiation rules, trig/exp/log derivatives, curve analysis conditions.
 */
import { MathExpr } from './MathExpr';

interface FormulaRow {
  label: string;
  formula: string;
  condition?: string;
}

interface FormulaTableProps {
  title: string;
  rows: FormulaRow[];
  accent?: boolean;
}

function FormulaTable({ title, rows, accent }: FormulaTableProps) {
  return (
    <div
      className="rounded-xl border border-border overflow-hidden mb-6"
      style={{ background: 'oklch(0.155 0.015 260)' }}
    >
      <div
        className="px-4 py-3 border-b border-border flex items-center gap-2"
        style={{ background: accent ? 'oklch(0.75 0.15 175 / 0.08)' : 'oklch(0.18 0.015 260)' }}
      >
        {accent && (
          <div className="w-2 h-2 rounded-full" style={{ background: 'oklch(0.75 0.15 175)' }} />
        )}
        <span
          className="text-sm font-semibold"
          style={{ fontFamily: 'Space Grotesk, sans-serif', color: accent ? 'oklch(0.82 0.14 175)' : undefined }}
        >
          {title}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'oklch(0.17 0.013 260)' }}>
              <th className="text-left px-4 py-2 text-xs text-muted-foreground font-medium uppercase tracking-wider w-1/3">
                Rule / Function
              </th>
              <th className="text-left px-4 py-2 text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Formula
              </th>
              {rows.some(r => r.condition) && (
                <th className="text-left px-4 py-2 text-xs text-muted-foreground font-medium uppercase tracking-wider w-1/4">
                  Condition
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className="border-t border-border/40 hover:bg-white/[0.02] transition-colors"
              >
                <td className="px-4 py-3 text-muted-foreground text-xs">{row.label}</td>
                <td className="px-4 py-3">
                  <MathExpr tex={row.formula} block={row.formula.length > 40} />
                </td>
                {rows.some(r => r.condition) && (
                  <td className="px-4 py-3">
                    {row.condition && <MathExpr tex={row.condition} />}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface StepBlockProps {
  title: string;
  steps: { label: string; tex: string; block?: boolean }[];
}

function StepBlock({ title, steps }: StepBlockProps) {
  return (
    <div
      className="rounded-xl border border-border overflow-hidden mb-6"
      style={{ background: 'oklch(0.155 0.015 260)' }}
    >
      <div
        className="px-4 py-3 border-b border-border"
        style={{ background: 'oklch(0.18 0.015 260)' }}
      >
        <span className="text-sm font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          {title}
        </span>
      </div>
      <div className="p-4 space-y-3">
        {steps.map((s, i) => (
          <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-2">
            <span className="text-xs text-muted-foreground w-40 flex-shrink-0 pt-1">{s.label}</span>
            <div
              className="flex-1 rounded px-3 py-2 overflow-x-auto"
              style={{ background: 'oklch(0.18 0.012 260)', border: '1px solid oklch(0.28 0.015 260)' }}
            >
              <MathExpr tex={s.tex} block={s.block} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Data ──────────────────────────────────────────────────── */

const basicRules: FormulaRow[] = [
  { label: 'Power Rule',    formula: '\\frac{d}{dx}[x^n] = nx^{n-1}' },
  { label: 'Constant',      formula: '\\frac{d}{dx}[c] = 0' },
  { label: 'Constant × f',  formula: '\\frac{d}{dx}[c \\cdot f(x)] = c \\cdot f\'(x)' },
  { label: 'Sum / Diff',    formula: '\\frac{d}{dx}[f \\pm g] = f\'(x) \\pm g\'(x)' },
  { label: 'Product Rule',  formula: '\\frac{d}{dx}[f \\cdot g] = f\'g + fg\'' },
  { label: 'Quotient Rule', formula: '\\frac{d}{dx}\\left[\\frac{f}{g}\\right] = \\frac{f\'g - fg\'}{g^2}' },
  { label: 'Chain Rule',    formula: '\\frac{d}{dx}[f(g(x))] = f\'(g(x)) \\cdot g\'(x)' },
];

const trigRules: FormulaRow[] = [
  { label: 'sin(x)',    formula: '\\frac{d}{dx}[\\sin x] = \\cos x' },
  { label: 'cos(x)',    formula: '\\frac{d}{dx}[\\cos x] = -\\sin x' },
  { label: 'tan(x)',    formula: '\\frac{d}{dx}[\\tan x] = \\sec^2 x' },
  { label: 'arcsin(x)', formula: '\\frac{d}{dx}[\\arcsin x] = \\frac{1}{\\sqrt{1-x^2}}' },
  { label: 'arccos(x)', formula: '\\frac{d}{dx}[\\arccos x] = -\\frac{1}{\\sqrt{1-x^2}}' },
  { label: 'arctan(x)', formula: '\\frac{d}{dx}[\\arctan x] = \\frac{1}{1+x^2}' },
];

const expLogRules: FormulaRow[] = [
  { label: 'eˣ',         formula: '\\frac{d}{dx}[e^x] = e^x' },
  { label: 'aˣ',         formula: '\\frac{d}{dx}[a^x] = a^x \\ln a' },
  { label: 'ln(x)',       formula: '\\frac{d}{dx}[\\ln x] = \\frac{1}{x}' },
  { label: 'log_a(x)',    formula: '\\frac{d}{dx}[\\log_a x] = \\frac{1}{x \\ln a}' },
  { label: 'e^{f(x)}',   formula: '\\frac{d}{dx}[e^{f(x)}] = e^{f(x)} \\cdot f\'(x)' },
  { label: 'ln(f(x))',    formula: '\\frac{d}{dx}[\\ln f(x)] = \\frac{f\'(x)}{f(x)}' },
];

const higherOrderRules: FormulaRow[] = [
  { label: 'Leibniz (nth order)', formula: '\\frac{d^n}{dx^n}[f \\cdot g] = \\sum_{k=0}^{n} \\binom{n}{k} f^{(k)} g^{(n-k)}' },
  { label: 'Parametric dy/dx',    formula: '\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}' },
  { label: 'Partial ∂F/∂x',       formula: '\\frac{\\partial F}{\\partial x}' },
];

const curveConditions: FormulaRow[] = [
  { label: 'Local Maximum',     formula: 'f\'(c) = 0',           condition: 'f\'\'(c) < 0' },
  { label: 'Local Minimum',     formula: 'f\'(c) = 0',           condition: 'f\'\'(c) > 0' },
  { label: 'Inflection Point',  formula: 'f\'\'(c) = 0',         condition: 'sign change in f\'\''},
  { label: 'Concave Up',        formula: 'f\'\'(x) > 0',         condition: 'on interval I' },
  { label: 'Concave Down',      formula: 'f\'\'(x) < 0',         condition: 'on interval I' },
  { label: 'Increasing',        formula: 'f\'(x) > 0',           condition: 'on interval I' },
  { label: 'Decreasing',        formula: 'f\'(x) < 0',           condition: 'on interval I' },
  { label: 'Horiz. Asymptote',  formula: '\\lim_{x \\to +\\infty} f(x) = L', condition: 'L finite' },
  { label: 'Vert. Asymptote',   formula: '\\lim_{x \\to a} f(x) = \\pm\\infty', condition: 'x → a' },
];

const limitSteps = [
  { label: 'Limit at +∞',    tex: '\\lim_{x \\to +\\infty} f(x)', block: false },
  { label: 'Limit at −∞',    tex: '\\lim_{x \\to -\\infty} f(x)', block: false },
  { label: 'Limit at a',     tex: '\\lim_{x \\to a} f(x)',         block: false },
  { label: "L'Hôpital",      tex: '\\lim_{x \\to a} \\frac{f(x)}{g(x)} = \\lim_{x \\to a} \\frac{f\'(x)}{g\'(x)}', block: true },
];

/* ── Component ─────────────────────────────────────────────── */

export function CurveSketching() {
  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h2
          className="text-xl font-bold mb-1"
          style={{ fontFamily: 'Space Grotesk, sans-serif', color: 'oklch(0.92 0.005 220)' }}
        >
          Differentiation Reference
        </h2>
        <p className="text-sm text-muted-foreground">
          A complete reference of differentiation rules and curve-analysis conditions, rendered in LaTeX.
        </p>
      </div>

      <FormulaTable title="Basic Differentiation Rules" rows={basicRules} accent />
      <FormulaTable title="Trigonometric Derivatives"   rows={trigRules} />
      <FormulaTable title="Exponential & Logarithmic"   rows={expLogRules} />
      <FormulaTable title="Higher-Order & Advanced"     rows={higherOrderRules} />
      <FormulaTable title="Curve Analysis Conditions"   rows={curveConditions} accent />
      <StepBlock    title="Limit Notation"              steps={limitSteps} />
    </div>
  );
}
