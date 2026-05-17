/**
 * Home.tsx — Curve Analyzer main page
 * Design: Professional Slate-Navy Engineering Dashboard
 *
 * Layout:
 *  - Desktop: left sidebar nav + main content area
 *  - Mobile:  top header + bottom tab bar
 *
 * Tabs:
 *  1. Analyzer — input, derivatives, all curve features (exact LaTeX)
 *  2. Graph    — Recharts plot with all feature overlays
 *  3. Reference — differentiation rules table (LaTeX)
 */
import { useState, useCallback } from 'react';
import { Github, Sigma, BarChart2, BookOpen, Menu, X, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { MathExpr } from '@/components/MathExpr';
import { FunctionGraph } from '@/components/FunctionGraph';
import { CurveFeaturePanel } from '@/components/CurveFeaturePanel';
import { CurveSketching } from '@/components/CurveSketching';
import { analyzeCurve, type CurveFeatures } from '@/lib/curveAnalysis';
import { toLatex } from '@/lib/mathToLatex';
import * as math from 'mathjs';

/* ── Colour tokens ──────────────────────────────────────────── */
const BG      = 'oklch(0.22 0.03 250)';
const SURFACE = 'oklch(0.27 0.03 250)';
const SURFACE2= 'oklch(0.30 0.025 250)';
const BORDER  = 'oklch(0.35 0.025 250)';
const TEXT    = 'oklch(0.92 0.008 220)';
const MUTED   = 'oklch(0.60 0.02 240)';
const ACCENT  = 'oklch(0.65 0.18 220)';
const GREEN   = 'oklch(0.65 0.15 165)';

/* ── Derivative helper ──────────────────────────────────────── */
function symbolicDerivative(expr: string): string {
  try {
    return math.simplify(math.derivative(math.parse(expr), 'x')).toString();
  } catch { return ''; }
}

/* ── Tab definition ─────────────────────────────────────────── */
const TABS = [
  { id: 'analyzer', label: 'Analyzer', Icon: Sigma },
  { id: 'graph',    label: 'Graph',    Icon: BarChart2 },
  { id: 'reference',label: 'Reference',Icon: BookOpen },
] as const;
type TabId = typeof TABS[number]['id'];

/* ── Main component ─────────────────────────────────────────── */
export default function Home() {
  const [tab, setTab]         = useState<TabId>('analyzer');
  const [fx, setFx]           = useState('x^3 - 3*x^2 + 2');
  const [inputVal, setInputVal] = useState('x^3 - 3*x^2 + 2');
  const [xMin, setXMin]       = useState(-5);
  const [xMax, setXMax]       = useState(5);
  const [tangentX, setTangentX] = useState<number | undefined>(undefined);
  const [features, setFeatures] = useState<CurveFeatures | null>(null);
  const [fpx, setFpx]         = useState('');
  const [fppx, setFppx]       = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const analyse = useCallback(() => {
    const expr = inputVal.trim();
    if (!expr) return;
    setLoading(true);
    setError('');
    try {
      // Validate
      math.evaluate(expr, { x: 1 });
      const fp  = symbolicDerivative(expr);
      const fpp = fp ? symbolicDerivative(fp) : '';
      setFpx(fp);
      setFppx(fpp);
      setFx(expr);
      const result = analyzeCurve(expr, xMin, xMax, tangentX);
      setFeatures(result);
    } catch (e: any) {
      setError(e?.message ?? 'Invalid expression');
    } finally {
      setLoading(false);
    }
  }, [inputVal, xMin, xMax, tangentX]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') analyse();
  };

  /* ── Sidebar nav item ─────────────────────────────────────── */
  const NavItem = ({ id, label, Icon }: typeof TABS[number]) => (
    <button
      onClick={() => { setTab(id); setSidebarOpen(false); }}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        width: '100%', padding: '10px 14px', borderRadius: 8,
        background: tab === id ? `${ACCENT}22` : 'transparent',
        border: tab === id ? `1px solid ${ACCENT}44` : '1px solid transparent',
        color: tab === id ? ACCENT : MUTED,
        fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: tab === id ? 600 : 400,
        cursor: 'pointer', transition: 'all 0.15s',
        textAlign: 'left',
      }}
    >
      <Icon size={16} />
      {label}
    </button>
  );

  /* ── Analyzer tab content ─────────────────────────────────── */
  const AnalyzerContent = () => (
    <div>
      {/* Input card */}
      <div style={{
        background: SURFACE, border: `1px solid ${BORDER}`,
        borderRadius: 12, padding: '18px 20px', marginBottom: 16,
      }}>
        <div style={{
          fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700,
          fontSize: 16, color: TEXT, marginBottom: 14,
        }}>Function Input</div>

        {/* f(x) input */}
        <div style={{ marginBottom: 14 }}>
          <div style={{
            fontSize: 12, color: MUTED, fontFamily: 'JetBrains Mono, monospace',
            marginBottom: 6,
          }}>
            <MathExpr tex="f(x) =" />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKey}
              placeholder="e.g. x^3 - 3*x^2 + 2"
              style={{
                flex: 1, padding: '10px 14px', borderRadius: 8,
                background: SURFACE2, border: `1px solid ${BORDER}`,
                color: TEXT, fontSize: 14,
                fontFamily: 'JetBrains Mono, monospace',
                outline: 'none',
              }}
            />
            <button
              onClick={analyse}
              disabled={loading}
              style={{
                padding: '10px 20px', borderRadius: 8,
                background: ACCENT, color: 'oklch(0.98 0.005 220)',
                fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600,
                fontSize: 14, border: 'none', cursor: 'pointer',
                opacity: loading ? 0.7 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {loading ? 'Analysing…' : 'Analyse'}
            </button>
          </div>
          <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>
            Use <code style={{ color: ACCENT }}>*</code> for multiplication,{' '}
            <code style={{ color: ACCENT }}>^</code> for powers,{' '}
            <code style={{ color: ACCENT }}>sqrt()</code>,{' '}
            <code style={{ color: ACCENT }}>sin()</code>,{' '}
            <code style={{ color: ACCENT }}>ln()</code>, etc.
          </div>
        </div>

        {/* X range */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { label: 'X MIN', value: xMin, set: setXMin },
            { label: 'X MAX', value: xMax, set: setXMax },
          ].map(({ label, value, set }) => (
            <div key={label}>
              <div style={{ fontSize: 11, color: MUTED, marginBottom: 4, fontFamily: 'JetBrains Mono' }}>
                {label}: <span style={{ color: ACCENT }}>{value}</span>
              </div>
              <input
                type="range"
                min={-20} max={20} step={1} value={value}
                onChange={e => set(Number(e.target.value))}
                style={{ width: '100%', accentColor: ACCENT }}
              />
            </div>
          ))}
        </div>

        {/* Tangent x input */}
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, color: MUTED, fontFamily: 'JetBrains Mono' }}>
            Tangent at x =
          </span>
          <input
            type="number"
            placeholder="auto"
            value={tangentX ?? ''}
            onChange={e => {
              const v = parseFloat(e.target.value);
              setTangentX(isNaN(v) ? undefined : v);
            }}
            style={{
              width: 80, padding: '5px 10px', borderRadius: 6,
              background: SURFACE2, border: `1px solid ${BORDER}`,
              color: TEXT, fontSize: 12,
              fontFamily: 'JetBrains Mono, monospace', outline: 'none',
            }}
          />
          <span style={{ fontSize: 11, color: MUTED }}>(leave blank for auto)</span>
        </div>

        {error && (
          <div style={{
            marginTop: 10, padding: '8px 12px', borderRadius: 6,
            background: 'oklch(0.65 0.22 25 / 0.15)',
            border: '1px solid oklch(0.65 0.22 25 / 0.4)',
            color: 'oklch(0.75 0.20 25)', fontSize: 13,
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      {features ? (
        <CurveFeaturePanel
          fx={fx}
          features={features}
          tangentX={tangentX}
          onTangentXChange={x => {
            setTangentX(x);
            const result = analyzeCurve(fx, xMin, xMax, x);
            setFeatures(result);
          }}
        />
      ) : (
        <div style={{
          background: SURFACE, border: `1px solid ${BORDER}`,
          borderRadius: 12, padding: '48px 20px',
          textAlign: 'center', color: MUTED,
        }}>
          <Sigma size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          <div style={{ fontFamily: 'Space Grotesk', fontSize: 15, marginBottom: 6 }}>
            Enter a function above and click <strong style={{ color: ACCENT }}>Analyse</strong>
          </div>
          <div style={{ fontSize: 13 }}>
            All curve features will appear here with exact LaTeX expressions
          </div>
        </div>
      )}
    </div>
  );

  /* ── Graph tab content ────────────────────────────────────── */
  const GraphContent = () => (
    <div>
      {fx ? (
        <FunctionGraph
          fx={fx}
          features={features ?? undefined}
          xMin={xMin} xMax={xMax}
          tangentPoint={features?.tangentPoint}
        />
      ) : (
        <div style={{
          background: SURFACE, border: `1px solid ${BORDER}`,
          borderRadius: 12, padding: '48px 20px',
          textAlign: 'center', color: MUTED,
        }}>
          <BarChart2 size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          <div style={{ fontFamily: 'Space Grotesk', fontSize: 15 }}>
            Analyse a function first to see the graph
          </div>
        </div>
      )}

      {/* Quick feature summary below graph */}
      {features && (
        <div style={{
          marginTop: 16, display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10,
        }}>
          {features.criticalPoints.filter(p => p.kind === 'local_max').map((p, i) => (
            <FeatureCard key={`max-${i}`} color={GREEN} icon={<TrendingUp size={14} />}
              title="Local Maximum"
              tex={`\\left(${p.xTex},\\;${p.yTex}\\right)`} />
          ))}
          {features.criticalPoints.filter(p => p.kind === 'local_min').map((p, i) => (
            <FeatureCard key={`min-${i}`} color={ACCENT} icon={<TrendingDown size={14} />}
              title="Local Minimum"
              tex={`\\left(${p.xTex},\\;${p.yTex}\\right)`} />
          ))}
          {features.inflectionPoints.map((p, i) => (
            <FeatureCard key={`inf-${i}`} color="oklch(0.70 0.18 55)" icon={<Minus size={14} />}
              title="Inflection Point"
              tex={`\\left(${p.xTex},\\;${p.yTex}\\right)`} />
          ))}
          {features.asymptotes.map((a, i) => (
            <FeatureCard key={`asym-${i}`} color="oklch(0.65 0.22 25)" icon={<Minus size={14} />}
              title={`${a.kind.charAt(0).toUpperCase() + a.kind.slice(1)} Asymptote`}
              tex={a.tex} />
          ))}
        </div>
      )}
    </div>
  );

  /* ── Small feature card ─────────────────────────────────────── */
  const FeatureCard = ({ color, icon, title, tex }: {
    color: string; icon: React.ReactNode; title: string; tex: string;
  }) => (
    <div style={{
      background: SURFACE, border: `1px solid ${BORDER}`,
      borderRadius: 10, padding: '10px 14px',
      borderLeft: `3px solid ${color}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color }}>
        {icon}
        <span style={{ fontSize: 12, fontFamily: 'Space Grotesk', fontWeight: 600 }}>{title}</span>
      </div>
      <MathExpr tex={tex} />
    </div>
  );

  /* ── Page layout ─────────────────────────────────────────────── */
  return (
    <div style={{ minHeight: '100vh', background: BG, display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ──────────────────────────────────────────── */}
      <header style={{
        height: 52, borderBottom: `1px solid ${BORDER}`,
        background: 'oklch(0.20 0.03 250)',
        display: 'flex', alignItems: 'center',
        padding: '0 16px', gap: 12, flexShrink: 0,
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        {/* Mobile menu toggle */}
        <button
          className="lg:hidden"
          onClick={() => setSidebarOpen(s => !s)}
          style={{ color: MUTED, background: 'none', border: 'none', padding: 4, cursor: 'pointer' }}
        >
          {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: `${ACCENT}22`, border: `1px solid ${ACCENT}44`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Sigma size={14} style={{ color: ACCENT }} />
          </div>
          <span style={{
            fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700,
            fontSize: 16, color: TEXT,
          }}>Curve Analyzer</span>
          <span style={{
            fontSize: 11, padding: '1px 6px', borderRadius: 4,
            background: `${ACCENT}22`, color: ACCENT,
            fontFamily: 'JetBrains Mono, monospace',
          }}>v2.0</span>
        </div>

        {/* Desktop tab strip */}
        <nav style={{ display: 'flex', gap: 4, marginLeft: 24 }} className="hidden lg:flex">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 7,
                background: tab === id ? `${ACCENT}22` : 'transparent',
                border: tab === id ? `1px solid ${ACCENT}44` : '1px solid transparent',
                color: tab === id ? ACCENT : MUTED,
                fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: tab === id ? 600 : 400,
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </nav>

        {/* GitHub link */}
        <a
          href="https://github.com/kingtmc314/curve-analyzer"
          id="github-link"
          target="_blank"
          rel="noopener noreferrer"
          style={{ marginLeft: 'auto', color: MUTED, transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget.style.color = TEXT)}
          onMouseLeave={e => (e.currentTarget.style.color = MUTED)}
        >
          <Github size={18} />
        </a>
      </header>

      {/* ── Body ────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* Desktop sidebar */}
        <aside
          className="hidden lg:flex"
          style={{
            width: 200, flexShrink: 0,
            background: 'oklch(0.20 0.03 250)',
            borderRight: `1px solid ${BORDER}`,
            display: 'flex', flexDirection: 'column',
            padding: '16px 10px',
          }}
        >
          <div style={{ fontSize: 10, color: MUTED, letterSpacing: '0.08em', marginBottom: 8, paddingLeft: 4 }}>
            NAVIGATION
          </div>
          {TABS.map(t => <NavItem key={t.id} {...t} />)}
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 10, color: MUTED, textAlign: 'center', paddingBottom: 4 }}>
            Powered by mathjs + KaTeX
          </div>
        </aside>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 40,
              background: 'rgba(0,0,0,0.5)',
            }}
            onClick={() => setSidebarOpen(false)}
          >
            <aside
              style={{
                width: 220, height: '100%',
                background: 'oklch(0.20 0.03 250)',
                borderRight: `1px solid ${BORDER}`,
                padding: '16px 10px',
                display: 'flex', flexDirection: 'column',
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ fontSize: 10, color: MUTED, letterSpacing: '0.08em', marginBottom: 8, paddingLeft: 4 }}>
                NAVIGATION
              </div>
              {TABS.map(t => <NavItem key={t.id} {...t} />)}
            </aside>
          </div>
        )}

        {/* Main content */}
        <main style={{
          flex: 1, overflowY: 'auto',
          padding: '20px 20px 90px',
        }}>
          {tab === 'analyzer'  && <AnalyzerContent />}
          {tab === 'graph'     && <GraphContent />}
          {tab === 'reference' && <CurveSketching />}
        </main>
      </div>

      {/* ── Mobile bottom tab bar (thumb-friendly) ──────────────── */}
      <nav
        className="lg:hidden"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          height: 72, background: 'oklch(0.20 0.03 250)',
          borderTop: `1px solid ${BORDER}`,
          display: 'flex', zIndex: 50,
          boxShadow: '0 -2px 12px rgba(0,0,0,0.3)',
        }}
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 5,
              background: tab === id ? `${ACCENT}11` : 'transparent',
              border: 'none', cursor: 'pointer',
              color: tab === id ? ACCENT : MUTED,
              transition: 'all 0.15s',
              padding: '8px 4px',
              minHeight: 64,
              borderTop: tab === id ? `2px solid ${ACCENT}` : 'none',
            }}
            onMouseEnter={e => {
              if (tab !== id) e.currentTarget.style.background = `${MUTED}08`;
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = tab === id ? `${ACCENT}11` : 'transparent';
            }}
          >
            <Icon size={20} />
            <span style={{ fontSize: 11, fontFamily: 'Inter', fontWeight: tab === id ? 600 : 400, letterSpacing: '0.3px' }}>
              {label}
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}
