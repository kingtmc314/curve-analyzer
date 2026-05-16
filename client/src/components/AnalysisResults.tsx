/**
 * AnalysisResults — Displays f(x), f'(x), f''(x) with LaTeX rendering
 * and a list of StepCards for the differentiation process.
 * Design: Dark Engineering Dashboard
 */
import { MathExpr } from './MathExpr';
import { StepCard, type Step } from './StepCard';
import { toLatex } from '@/lib/mathToLatex';

export interface AnalysisData {
  fx: string;
  fpx: string;
  fppx: string;
  criticalPoints: string[];
  inflectionPoints: string[];
  domain: string;
  steps: Step[];
}

interface DerivativeRowProps {
  label: string;
  latexLabel: string;
  expr: string;
}

function DerivativeRow({ label, latexLabel, expr }: DerivativeRowProps) {
  const latex = toLatex(expr);
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center gap-2 py-3 border-b border-border/50 last:border-0"
    >
      <div className="w-20 flex-shrink-0">
        <MathExpr tex={latexLabel} />
      </div>
      <div className="flex-1 font-mono text-sm overflow-x-auto">
        <MathExpr tex={`${latexLabel} = ${latex}`} block />
      </div>
    </div>
  );
}

interface AnalysisResultsProps {
  data: AnalysisData;
}

export function AnalysisResults({ data }: AnalysisResultsProps) {
  return (
    <div className="space-y-6">
      {/* Derivatives panel */}
      <div
        className="rounded-xl border border-border overflow-hidden"
        style={{ background: 'oklch(0.155 0.015 260)' }}
      >
        <div
          className="px-4 py-3 border-b border-border flex items-center gap-2"
          style={{ background: 'oklch(0.18 0.015 260)' }}
        >
          <div className="w-2 h-2 rounded-full" style={{ background: 'oklch(0.75 0.15 175)' }} />
          <span className="text-sm font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Derivatives
          </span>
        </div>
        <div className="px-4 py-2">
          <DerivativeRow label="f(x)"   latexLabel="f(x)"    expr={data.fx} />
          <DerivativeRow label="f'(x)"  latexLabel="f'(x)"   expr={data.fpx} />
          <DerivativeRow label="f''(x)" latexLabel="f''(x)"  expr={data.fppx} />
        </div>
      </div>

      {/* Key points */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InfoCard title="Domain" value={data.domain} />
        <InfoCard
          title="Critical Points"
          value={data.criticalPoints.length ? data.criticalPoints.join(', ') : 'None'}
        />
        <InfoCard
          title="Inflection Points"
          value={data.inflectionPoints.length ? data.inflectionPoints.join(', ') : 'None'}
        />
      </div>

      {/* Step-by-step */}
      {data.steps.length > 0 && (
        <div>
          <h3
            className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-widest"
            style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: '0.7rem' }}
          >
            Step-by-Step Derivation
          </h3>
          {data.steps.map((s, i) => (
            <StepCard
              key={s.number}
              step={s}
              style={{ animationDelay: `${i * 50}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function InfoCard({ title, value }: { title: string; value: string }) {
  return (
    <div
      className="rounded-lg border border-border p-3"
      style={{ background: 'oklch(0.155 0.015 260)' }}
    >
      <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider" style={{ fontSize: '0.65rem' }}>
        {title}
      </p>
      <p className="text-sm font-medium font-mono" style={{ color: 'oklch(0.82 0.12 175)' }}>
        {value}
      </p>
    </div>
  );
}
