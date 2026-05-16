/**
 * StepCard — Single analysis step with LaTeX expression rendering.
 * Design: Dark Engineering Dashboard — teal left-border, dark card surface.
 */
import { MathExpr } from './MathExpr';
import { toLatex, isMathExpr } from '@/lib/mathToLatex';

export interface Step {
  number: number;
  title: string;
  description: string;
  expression?: string;
  result?: string;
  note?: string;
}

export function StepCard({ step, style }: { step: Step; style?: React.CSSProperties }) {
  const rawExpr = step.expression ?? '';
  const latexExpr = rawExpr && isMathExpr(rawExpr) ? toLatex(rawExpr) : rawExpr;
  const isBlock = latexExpr.length > 35;

  return (
    <div
      className="step-card rounded-lg border border-border bg-card p-4 mb-3"
      style={{ borderLeftWidth: 2, borderLeftColor: 'oklch(0.75 0.15 175)', ...style }}
    >
      <div className="flex items-start gap-3">
        <div
          className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono"
          style={{
            background: 'oklch(0.75 0.15 175 / 0.15)',
            border: '1px solid oklch(0.75 0.15 175 / 0.5)',
            color: 'oklch(0.75 0.15 175)',
          }}
        >
          {step.number}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-foreground mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            {step.title}
          </h4>
          <p className="text-sm text-muted-foreground mb-2 leading-relaxed">{step.description}</p>

          {latexExpr && (
            <div
              className="rounded px-3 py-2 overflow-x-auto"
              style={{ background: 'oklch(0.18 0.012 260)', border: '1px solid oklch(0.28 0.015 260)' }}
            >
              <MathExpr tex={latexExpr} block={isBlock} />
            </div>
          )}

          {step.result && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Result:</span>
              <span className="text-sm font-medium font-mono" style={{ color: 'oklch(0.75 0.15 175)' }}>
                {step.result}
              </span>
            </div>
          )}

          {step.note && (
            <p
              className="mt-2 text-xs text-muted-foreground italic pl-2"
              style={{ borderLeft: '2px solid oklch(0.75 0.15 175 / 0.35)' }}
            >
              {step.note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
