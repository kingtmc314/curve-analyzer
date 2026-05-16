/**
 * mathToLatex — converts mathjs expression strings to LaTeX.
 */
import * as math from 'mathjs';

export function toLatex(expr: string): string {
  if (!expr?.trim()) return expr;
  try {
    return math.parse(expr).toTex({ parenthesis: 'auto' });
  } catch {
    return expr;
  }
}

export function isMathExpr(s: string): boolean {
  return /[=^/]|sqrt|sin|cos|tan|ln|log|lim|frac|sum|int/.test(s);
}
