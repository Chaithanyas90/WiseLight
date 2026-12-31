/* Claims Portal UI kit — screens. */

const CLAIMS = [
  { id: "CLM-48201", holder: "Meridian Logistics", line: "Property", status: "success", statusLabel: "Settled", reserve: "$184,000", date: "12 May 2026" },
  { id: "CLM-48217", holder: "Harbour Foods Group", line: "Casualty", status: "information", statusLabel: "In review", reserve: "$62,500", date: "18 May 2026" },
  { id: "CLM-48230", holder: "Vantage Cyber Ltd", line: "Cyber", status: "warning", statusLabel: "Awaiting docs", reserve: "$310,750", date: "21 May 2026" },
  { id: "CLM-48244", holder: "Northwind Energy", line: "Property", status: "error", statusLabel: "Disputed", reserve: "$1,240,000", date: "24 May 2026" },
  { id: "CLM-48251", holder: "Cedar Health Trust", line: "Casualty", status: "information", statusLabel: "In review", reserve: "$98,300", date: "27 May 2026" },
  { id: "CLM-48266", holder: "Atlas Manufacturing", line: "Property", status: "success", statusLabel: "Settled", reserve: "$415,900", date: "31 May 2026" },
];

const BARS = [
  { label: "Property", v: 0.92 }, { label: "Casualty", v: 0.64 }, { label: "Cyber", v: 0.48 },
  { label: "Marine", v: 0.33 }, { label: "Aviation", v: 0.21 },
];

/* ---------- Dashboard ---------- */
function DashboardScreen({ onNavigate }) {
  return (
    <div className="page fade-in">
      <Hero
        eyebrow="Operations"
        title="Claims overview"
        sub="Portfolio health across all lines of business for the current quarter."
        actions={<Button variant="prominent" icon="circle-plus" onClick={() => onNavigate("intake")}>New claim</Button>}
      />

      <Alert variant="caution" header="4 claims need documents">
        Outstanding loss reports are holding up settlement on $1.6M in reserves.
      </Alert>

      <Card variant="big" style={{ marginTop: "var(--uui-spacing-large)" }}>
        <KpiBar heading="This quarter" items={[
          { label: "Open claims", value: "1,284", large: true },
          { label: "Avg. cycle time", value: "12.4 days" },
          { label: "Settled", value: "3,902" },
          { label: "Recovery rate", value: "87%" },
        ]} />
      </Card>

      <div className="grid-2" style={{ marginTop: "var(--uui-spacing-large)" }}>
        <Card variant="big">
          <h3>Claims by line of business</h3>
          <div className="bars">
            {BARS.map((b, i) => (
              <div className="bar-col" key={b.label}>
                <div className="bar" style={{ height: `${b.v * 100}%`, background: i === 0 ? "var(--uui-color-dataviz-marine)" : "var(--uui-color-dataviz-teal)" }} />
                <div className="bar-label">{b.label}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card variant="big">
          <h3>Status mix</h3>
          <div style={{ display: "flex", gap: "var(--uui-spacing-xsmall)", flexWrap: "wrap", marginBottom: "var(--uui-spacing-small)" }}>
            <Tag variant="success">Settled</Tag>
            <Tag variant="information">In review</Tag>
            <Tag variant="warning">Awaiting docs</Tag>
            <Tag variant="error">Disputed</Tag>
          </div>
          <hr className="uui-divider" />
          <p className="uui-small" style={{ color: "var(--uui-gray-02)", margin: 0 }}>Unread notifications</p>
          <p style={{ display: "flex", alignItems: "center", gap: 10, margin: "6px 0 0" }}>
            <Icon name="bell" style={{ color: "var(--uui-gray-01)", fontSize: 18 }} /> <Badge>7</Badge>
            <a className="uui-link uui-small" href="#" onClick={(e) => { e.preventDefault(); onNavigate("claims"); }}>View all claims →</a>
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ---------- Claims list ---------- */
function ClaimsScreen({ onNavigate }) {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState("All");
  const [confirm, setConfirm] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const pushToast = (t) => { const id = Date.now(); setToasts((ts) => [...ts, { id, ...t }]); setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4000); };
  const onRowAction = (claim, action) => {
    if (action === "close") setConfirm(claim);
    else if (action === "export") pushToast({ variant: "success", header: "Export started", text: `${claim.id} will download shortly.` });
    else pushToast({ variant: "notification", header: "Action: " + action, text: claim.id });
  };
  const doClose = () => { pushToast({ variant: "success", header: "Claim closed", text: `${confirm.id} has been closed.` }); setConfirm(null); };
  const filters = ["All", "Open", "In review", "Settled", "Disputed"];
  const filtered = CLAIMS.filter((c) => {
    const mq = (c.id + c.holder + c.line).toLowerCase().includes(query.toLowerCase());
    const mf = filter === "All"
      || (filter === "Open" && c.status !== "success")
      || (filter === "In review" && c.statusLabel === "In review")
      || (filter === "Settled" && c.statusLabel === "Settled")
      || (filter === "Disputed" && c.statusLabel === "Disputed");
    return mq && mf;
  });
  return (
    <div className="page fade-in">
      <Hero crumbs={["Dashboard", "Claims"]} title="Claims"
        sub="Browse, filter and triage the full book of open and settled claims." />
      <div className="toolbar">
        <div style={{ width: 320 }}><SearchInput value={query} onChange={setQuery} placeholder="Search claims, holders, lines" /></div>
        <Button variant="prominent" icon="circle-plus" onClick={() => onNavigate("intake")}>New claim</Button>
      </div>
      <div style={{ display: "flex", gap: "var(--uui-spacing-xsmall)", flexWrap: "wrap", marginBottom: "var(--uui-spacing-small)" }}>
        {filters.map((f) => (
          <Chip key={f} selected={filter === f} count={f === "All" ? CLAIMS.length : undefined} onClick={() => setFilter(f)}>{f}</Chip>
        ))}
      </div>
      <Card variant="nopadding">
        <table className="uui-table">
          <thead><tr><th>Claim</th><th>Policy holder</th><th>Line</th><th>Status</th><th>Date of loss</th><th style={{ textAlign: "right" }}>Reserve</th><th></th></tr></thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700, color: "var(--uui-teal-dark)" }}>{c.id}</td>
                <td>{c.holder}</td>
                <td>{c.line}</td>
                <td><Tag variant={c.status}>{c.statusLabel}</Tag></td>
                <td>{c.date}</td>
                <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{c.reserve}</td>
                <td style={{ textAlign: "right" }}>
                  <ActionMenu
                    items={[
                      { label: "Edit claim", icon: "pen", value: "edit" },
                      { label: "Export", icon: "file-export", value: "export" },
                      { label: "Close claim", icon: "lock", value: "close", danger: true },
                    ]}
                    onPick={(v) => onRowAction(c, v)}
                  />
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan="7" style={{ textAlign: "center", color: "var(--uui-gray-03)", padding: 32 }}>No claims match your filters.</td></tr>}
          </tbody>
        </table>
      </Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "var(--uui-spacing-small)" }}>
        <span className="uui-small" style={{ color: "var(--uui-gray-02)" }}>Showing {filtered.length} of {CLAIMS.length} · 420 total</span>
        <div className="pager">
          <button disabled><Icon name="chevron-left" /></button>
          <button className="active">1</button><button>2</button><button>3</button>
          <button><Icon name="chevron-right" /></button>
        </div>
      </div>
      <Dialog
        open={!!confirm}
        variant="small"
        title="Close this claim?"
        onClose={() => setConfirm(null)}
        footer={<><Button variant="text" onClick={() => setConfirm(null)}>Cancel</Button><Button variant="prominent" onClick={doClose}>Close claim</Button></>}
      >
        <p className="uui-small" style={{ margin: 0 }}>Closing {confirm && confirm.id} will lock the reserve and notify the policy holder. This cannot be undone.</p>
      </Dialog>
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((ts) => ts.filter((x) => x.id !== id))} />
    </div>
  );
}

/* ---------- Claim intake form ---------- */
function IntakeScreen({ onNavigate }) {
  const [form, setForm] = React.useState({ holder: "", email: "", date: "", line: "Property", urgent: false });
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = () => {
    if (!form.holder || !form.email) { setError(true); setSubmitted(false); return; }
    setError(false); setSubmitted(true);
  };
  return (
    <div className="page fade-in" style={{ maxWidth: 760 }}>
      <Hero crumbs={["Dashboard", "Claims", "New claim"]} title="New claim"
        sub="Capture the core details to open a claim. You can attach documents after submitting." />
      <div style={{ margin: "var(--uui-spacing-small) 0 var(--uui-spacing-large)" }}>
        <ProgressStepper steps={["Details", "Documents", "Review", "Submit"]} current={0} />
      </div>
      {error && <Alert variant="error" header="Check the form">Policy holder and email are required.</Alert>}
      {submitted && <Alert variant="success" header="Claim opened" onClose={() => setSubmitted(false)}>Claim CLM-48267 created for {form.holder}.</Alert>}
      <Card variant="big" style={{ marginTop: "var(--uui-spacing-large)" }}>
        <div className="stack" style={{ gap: "var(--uui-spacing-small)" }}>
          <Field label="Policy holder" error={error && !form.holder ? "Enter the policy holder name." : null}>
            <Input value={form.holder} onChange={set("holder")} placeholder="Full name or organisation" error={error && !form.holder} />
          </Field>
          <Field label="Email" description="We will send claim updates to this address.">
            <Input type="email" value={form.email} onChange={set("email")} placeholder="name@aon.com" error={error && !form.email} />
          </Field>
          <div className="row" style={{ gap: "var(--uui-spacing-small)" }}>
            <div style={{ flex: 1 }}><Field label="Date of loss"><Input type="date" value={form.date} onChange={set("date")} /></Field></div>
            <div style={{ flex: 1 }}><Field label="Line of business"><Select value={form.line} options={["Property", "Casualty", "Cyber", "Marine", "Aviation"]} onChange={set("line")} /></Field></div>
          </div>
          <Checkbox checked={form.urgent} onChange={set("urgent")} label="Mark as urgent" />
          <div>
            <label className="uui-input-title">Supporting documents</label>
            <FileUpload files={["loss-report-draft.pdf"]} onBrowse={() => {}} />
          </div>
        </div>
      </Card>
      <div style={{ display: "flex", gap: "var(--uui-spacing-xsmall)", marginTop: "var(--uui-spacing-large)" }}>
        <Button variant="prominent" icon="check" onClick={submit}>Submit claim</Button>
        <Button variant="text" onClick={() => onNavigate("claims")}>Cancel</Button>
      </div>
    </div>
  );
}

/* ---------- Settings ---------- */
function SettingsScreen() {
  const [tab, setTab] = React.useState("Profile");
  const [view, setView] = React.useState("list");
  const [notif, setNotif] = React.useState({ assigned: true, weekly: false, push: false });
  const [advanced, setAdvanced] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const set = (k) => (v) => setNotif((n) => ({ ...n, [k]: v }));
  return (
    <div className="page fade-in" style={{ maxWidth: 760 }}>
      <Hero title="Settings" sub="Manage your profile and how the Claims Portal notifies you." />
      {saved && <Alert variant="success" header="Settings saved" onClose={() => setSaved(false)}>Your preferences have been updated.</Alert>}
      <Tabs tabs={["Profile", "Notifications"]} active={tab} onChange={setTab} />
      <div style={{ marginTop: "var(--uui-spacing-large)" }}>
        {tab === "Profile" && (
          <Card variant="big">
            <h3>Profile</h3>
            <div className="stack" style={{ gap: "var(--uui-spacing-small)" }}>
              <Field label="Display name"><Input value="Jordan Avery" onChange={() => {}} /></Field>
              <Field label="Default view">
                <div style={{ display: "flex", gap: "var(--uui-spacing-large)", marginTop: 4 }}>
                  <Radio checked={view === "list"} onChange={() => setView("list")} label="List" />
                  <Radio checked={view === "board"} onChange={() => setView("board")} label="Board" />
                </div>
              </Field>
            </div>
          </Card>
        )}
        {tab === "Notifications" && (
          <Card variant="big">
            <h3>Notifications</h3>
            <div className="stack" style={{ gap: "var(--uui-spacing-small)" }}>
              <Switch on={notif.assigned} onChange={set("assigned")} label="Email me when a claim is assigned" />
              <Switch on={notif.weekly} onChange={set("weekly")} label="Weekly summary" />
              <hr className="uui-divider" style={{ margin: "8px 0" }} />
              <div className="row" style={{ alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setAdvanced((a) => !a)}>
                <div><strong style={{ color: "var(--uui-gray-01)" }}>Advanced</strong><p className="uui-small" style={{ margin: "2px 0 0", color: "var(--uui-gray-02)" }}>Less common options</p></div>
                <Icon name={advanced ? "chevron-up" : "chevron-down"} style={{ color: "var(--uui-gray-02)" }} />
              </div>
              {advanced && <Switch on={notif.push} onChange={set("push")} label="Desktop push notifications" />}
            </div>
          </Card>
        )}
      </div>
      <div style={{ marginTop: "var(--uui-spacing-large)" }}>
        <Button variant="prominent" onClick={() => setSaved(true)}>Save changes</Button>
      </div>
    </div>
  );
}

Object.assign(window, { DashboardScreen, ClaimsScreen, IntakeScreen, SettingsScreen });
