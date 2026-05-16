/**
 * MathExpr — Reusable LaTeX rendering component
 * Uses KaTeX via react-katex. Graceful fallback on parse errors.
 */
import { InlineMath, BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';

interface MathExprProps {
  tex: string;
  block?: boolean;
  className?: string;
}

export function MathExpr({ tex, block = false, className }: MathExprProps) {
  if (!tex) return null;
  try {
    return block ? (
      <span className={className}>
        <BlockMath math={tex} />
      </span>
    ) : (
      <span className={className}>
        <InlineMath math={tex} />
      </span>
    );
  } catch {
    return <code className={`font-mono text-xs opacity-70 ${className ?? ''}`}>{tex}</code>;
  }
}
