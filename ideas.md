# Curve Analyzer — Design Brainstorm

<response>
<probability>0.08</probability>
<text>
## Idea A — Scientific Monograph

**Design Movement:** Swiss International Typographic Style (Helvetica-era technical publishing)

**Core Principles:**
1. Information density balanced with generous white space
2. Strict typographic hierarchy — no decoration, only structure
3. Grid-aligned layout with visible column logic
4. Mathematical content treated as first-class visual element

**Color Philosophy:** Near-black (#1a1a2e) text on off-white (#f8f7f4) parchment background. A single accent in deep cobalt (#2563eb) used only for interactive elements and highlighted results. Muted slate for secondary text. Emotion: precision, authority, trust.

**Layout Paradigm:** Asymmetric two-column split — narrow left sidebar for navigation/controls, wide right content pane. Header is a thin ruled bar, not a full-width block.

**Signature Elements:**
- Thin horizontal rules (1px cobalt) separating logical sections
- Monospaced labels (JetBrains Mono) for all math output, proportional (Libre Baskerville) for prose
- Step cards styled as numbered footnotes with left-border accent

**Interaction Philosophy:** Inputs feel like filling out a scientific form. Results appear with a subtle fade-in, not a dramatic reveal. Hover states are minimal — underlines and color shifts only.

**Animation:** 150ms ease-out fade for result panels; 100ms for button press (scale 0.97); no bouncing or spring physics.

**Typography System:**
- Display: Libre Baskerville 700 for headings
- Body/UI: Inter 400/500
- Math output: JetBrains Mono 400
</text>
</response>

<response>
<probability>0.07</probability>
<text>
## Idea B — Dark Engineering Dashboard (CHOSEN)

**Design Movement:** Modern dark-mode developer tooling (Vercel/Linear aesthetic)

**Core Principles:**
1. Dark canvas (#0f1117) with layered surface elevation (cards at #1a1d27)
2. Neon-teal accent (#00d4aa) for active states, results, and math highlights
3. Geometric precision — sharp corners on functional elements, subtle radius on cards
4. Dense but breathable — compact spacing with clear visual grouping

**Color Philosophy:** Deep navy-black background creates a "terminal in the dark" feel. Teal accent evokes mathematical plotting tools and oscilloscopes. Muted blue-gray (#8892a4) for secondary text. Emotion: power, focus, technical mastery.

**Layout Paradigm:** Full-width top navigation bar with tab switching. Main area uses a two-panel split: left for input/controls, right for output/graph. On mobile, panels stack vertically with tab navigation at top.

**Signature Elements:**
- Glowing teal border on active input fields
- LaTeX math blocks rendered on dark cards with subtle left-border in teal
- Graph panel with dark grid lines and teal curve

**Interaction Philosophy:** Immediate visual feedback — results update as user types (debounced). Step cards expand with a smooth height animation. Error states use amber, not red.

**Animation:** 200ms ease-out for panel transitions; result cards stagger in at 50ms intervals; graph line draws with a path animation on first render.

**Typography System:**
- Display: Space Grotesk 700 for headings
- Body/UI: Inter 400/500
- Math output: KaTeX default (Computer Modern) — rendered LaTeX
</text>
</response>

<response>
<probability>0.06</probability>
<text>
## Idea C — Chalk on Blackboard

**Design Movement:** Academic classroom aesthetic meets modern UI

**Core Principles:**
1. Deep green-black (#1b2a1b) background evoking a chalkboard
2. Cream-white text with slight texture
3. Hand-drawn feel for decorative elements, clean UI for functional ones
4. Math as the hero — large, centered LaTeX blocks

**Color Philosophy:** Blackboard green as base, chalk-white for primary text, yellow (#f5c842) for highlights and results. Emotion: learning, discovery, nostalgia.

**Layout Paradigm:** Centered single-column layout with wide math display areas. Navigation is a horizontal row of "chalk tabs" at the top.

**Signature Elements:**
- Subtle noise/grain texture on background
- Yellow underline on key math results
- Step cards that look like written notes

**Interaction Philosophy:** Clicking "Analyze" feels like writing on a board — results appear character by character (typewriter effect).

**Animation:** Typewriter reveal for results (30ms per character); 300ms fade for graph.

**Typography System:**
- Display: Caveat 700 (handwritten) for headings
- Body: Lato 400
- Math: KaTeX (Computer Modern)
</text>
</response>

---

## Selected Design: **Idea B — Dark Engineering Dashboard**

This design best suits a mathematical analysis tool used by students and engineers. The dark theme reduces eye strain during extended use, the teal accent provides clear visual hierarchy for math output, and the two-panel layout makes input/output relationships immediately clear.
