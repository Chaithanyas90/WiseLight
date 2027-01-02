/* Claims Portal UI kit — Reports screen + lightweight chart components.
   Charts are cosmetic SVG recreations using the --uui-color-dataviz-* palette
   (production uses the real Uui*Chart components). Exported to window. */

function Donut({ size = 150, segments }) {
  // segments: [{value, color}] summing ~100
  let offset = 0;
  return (
    <div className="uui-donut">
      <svg width={size} height={size} viewBox="0 0 42 42">
        <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--uui-gray-06)" strokeWidth="6" />
        {segments.map((s, i) => {
          const dash = `${s.value} ${100 - s.value}`;
          const el = <circle key={i} cx="21" cy="21" r="15.915" fill="none" stroke={s.color} strokeWidth="6" strokeDasharray={dash} strokeDashoffset={-offset} />;
          offset += s.value;
          return el;
        })}
      </svg>
      <div className="center">
        <div className="big">1,284</div><div className="cap">claims</div>
      </div>
    </div>
  );
}

function AreaChart() {
  return (
    <svg viewBox="0 0 600 180" preserveAspectRatio="none" style={{ width: "100%", height: 180, display: "block" }}>
      <defs>
        <linearGradient id="rep-ar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--uui-color-dataviz-teal)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--uui-color-dataviz-teal)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[42, 92, 142].map((y) => <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--uui-gray-06)" />)}
      <path d="M0,140 L100,110 L200,120 L300,76 L400,92 L500,52 L600,42 L600,180 L0,180 Z" fill="url(#rep-ar)" />
      <polyline fill="none" stroke="var(--uui-color-dataviz-marine)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
        points="0,140 100,110 200,120 300,76 400,92 500,52 600,42" />
    </svg>
  );
}

function StackedBars() {
  const data = [{ q: "Q1", s: 55, r: 28, a: 17, h: 150 }, { q: "Q2", s: 60, r: 25, a: 15, h: 122 }, { q: "Q3", s: 50, r: 32, a: 18, h: 138 }, { q: "Q4", s: 48, r: 34, a: 18, h: 160 }];
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 22, height: 170 }}>
      {data.map((d) => (
        <div key={d.q} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ width: "100%", maxWidth: 52, height: d.h, borderRadius: "4px 4px 0 0", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ height: `${d.s}%`, background: "var(--uui-success)" }} />
            <div style={{ height: `${d.r}%`, background: "var(--uui-color-dataviz-cobalt)" }} />
            <div style={{ height: `${d.a}%`, background: "var(--uui-warning)" }} />
          </div>
          <span style={{ fontSize: 11, color: "var(--uui-gray-02)" }}>{d.q}</span>
        </div>
      ))}
    </div>
  );
}

function Sparkline({ points, color }) {
  return (
    <svg viewBox="0 0 160 40" preserveAspectRatio="none" style={{ width: "100%", height: 40, display: "block" }}>
      <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

function Legend({ items }) {
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12 }}>
      {items.map((it) => (
        <span key={it.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--uui-gray-01)" }}>
          <span style={{ width: 11, height: 11, borderRadius: 3, background: it.color }} />{it.label}
        </span>
      ))}
    </div>
  );
}

function ReportsScreen() {
  const [range, setRange] = React.useState("Quarter");
  return (
    <div className="page fade-in">
      <Hero eyebrow="Analytics" title="Reports"
        sub="Portfolio performance and benchmarks across the book."
        actions={<ButtonTabs tabs={["Month", "Quarter", "Year"]} active={range} onChange={setRange} />} />

      <div className="grid-3" style={{ marginBottom: "var(--uui-spacing-large)" }}>
        <Card variant="big">
          <p className="uui-small" style={{ color: "var(--uui-gray-02)", margin: 0 }}>Open claims</p>
          <p style={{ fontFamily: "var(--uui-secondary-font-family)", fontWeight: 700, fontSize: 26, color: "var(--uui-navy)", margin: "2px 0 8px" }}>1,284</p>
          <Sparkline color="var(--uui-color-dataviz-teal)" points="0,30 26,24 52,28 80,16 106,20 132,10 160,6" />
          <p className="uui-small" style={{ color: "var(--uui-success-dark)", fontWeight: 700, margin: "8px 0 0" }}>▲ 8.2%</p>
        </Card>
        <Card variant="big">
          <p className="uui-small" style={{ color: "var(--uui-gray-02)", margin: 0 }}>Avg. cycle time</p>
          <p style={{ fontFamily: "var(--uui-secondary-font-family)", fontWeight: 700, fontSize: 26, color: "var(--uui-navy)", margin: "2px 0 8px" }}>12.4d</p>
          <Sparkline color="var(--uui-color-dataviz-marine)" points="0,8 26,14 52,10 80,18 106,16 132,26 160,30" />
          <p className="uui-small" style={{ color: "var(--uui-error-dark)", fontWeight: 700, margin: "8px 0 0" }}>▼ 3.1%</p>
        </Card>
        <Card variant="big">
          <p className="uui-small" style={{ color: "var(--uui-gray-02)", margin: 0 }}>Recovery rate</p>
          <p style={{ fontFamily: "var(--uui-secondary-font-family)", fontWeight: 700, fontSize: 26, color: "var(--uui-navy)", margin: "2px 0 8px" }}>87%</p>
          <Sparkline color="var(--uui-signature-green)" points="0,28 26,26 52,20 80,22 106,14 132,12 160,8" />
          <p className="uui-small" style={{ color: "var(--uui-success-dark)", fontWeight: 700, margin: "8px 0 0" }}>▲ 1.4%</p>
        </Card>
      </div>

      <div className="grid-2" style={{ marginBottom: "var(--uui-spacing-large)" }}>
        <Card variant="big">
          <h3>Claims volume trend</h3>
          <AreaChart />
        </Card>
        <Card variant="big">
          <h3>Mix by line</h3>
          <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
            <Donut segments={[{ value: 46, color: "var(--uui-color-dataviz-marine)" }, { value: 28, color: "var(--uui-color-dataviz-teal)" }, { value: 26, color: "var(--uui-color-dataviz-plum)" }]} />
          </div>
          <Legend items={[{ label: "Property 46%", color: "var(--uui-color-dataviz-marine)" }, { label: "Casualty 28%", color: "var(--uui-color-dataviz-teal)" }, { label: "Cyber 26%", color: "var(--uui-color-dataviz-plum)" }]} />
        </Card>
      </div>

      <Card variant="big">
        <h3>Resolution status by quarter</h3>
        <StackedBars />
        <Legend items={[{ label: "Settled", color: "var(--uui-success)" }, { label: "In review", color: "var(--uui-color-dataviz-cobalt)" }, { label: "Awaiting docs", color: "var(--uui-warning)" }]} />
      </Card>
    </div>
  );
}

Object.assign(window, { ReportsScreen, Donut, AreaChart, StackedBars, Sparkline });
