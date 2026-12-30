/* Claims Portal UI kit — app shell: Header, RailNav, Hero, Login. */

function Header({ onLogout }) {
  return (
    <header className="hdr">
      <div className="brand">
        <img src="aon-logo.svg" alt="Aon" />
        <span className="title">Claims Portal</span>
      </div>
      <div className="spacer" />
      <div className="actions">
        <IconButton icon="magnifying-glass" title="Search" />
        <span className="badge-wrap">
          <IconButton icon="bell" title="Notifications" />
          <Badge>3</Badge>
        </span>
        <IconButton icon="circle-question" title="Help" />
        <Avatar label="JA" size="sm" />
        <IconButton icon="circle-user" title="Account" onClick={onLogout} />
      </div>
    </header>
  );
}

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "table-columns" },
  { id: "claims", label: "Claims", icon: "folder-open" },
  { id: "reports", label: "Reports", icon: "chart-line" },
  { id: "intake", label: "New claim", icon: "circle-plus" },
  { id: "settings", label: "Settings", icon: "gear" },
];

function RailNav({ current, onNavigate }) {
  return (
    <nav className="rail">
      <div className="group-label">Workspace</div>
      {NAV.map((item) => (
        <div key={item.id} className={`rail-item${current === item.id ? " active" : ""}`} onClick={() => onNavigate(item.id)}>
          <Icon name={item.icon} />{item.label}
        </div>
      ))}
    </nav>
  );
}

function Hero({ eyebrow, crumbs, title, sub, actions }) {
  return (
    <div className="hero">
      {crumbs && (
        <div className="crumbs">
          {crumbs.map((c, i) => (
            <React.Fragment key={c}>
              {i > 0 && <span className="sep">/</span>}
              {i < crumbs.length - 1 ? <a href="#" onClick={(e) => e.preventDefault()}>{c}</a> : <span>{c}</span>}
            </React.Fragment>
          ))}
        </div>
      )}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <div className="hero-row">
        <div>
          <h1>{title}</h1>
          {sub && <p className="sub">{sub}</p>}
        </div>
        {actions && <div style={{ display: "flex", gap: "var(--uui-spacing-xsmall)", flex: "none" }}>{actions}</div>}
      </div>
    </div>
  );
}

function Login({ onSignIn }) {
  const [email, setEmail] = React.useState("broker@aon.com");
  const [pw, setPw] = React.useState("");
  return (
    <div className="login">
      <div className="left">
        <img src="aon-logo.svg" alt="Aon" />
        <div>
          <h2>Decisions made with clarity, claims resolved with confidence.</h2>
          <p className="quote-meta">Aon Claims Portal · Risk Capital &amp; Human Capital</p>
        </div>
        <p className="quote-meta">© 2026 Aon plc. All rights reserved.</p>
      </div>
      <div className="right">
        <form className="form" onSubmit={(e) => { e.preventDefault(); onSignIn(); }}>
          <h3 style={{ marginTop: 0 }}>Sign in</h3>
          <p className="uui-small" style={{ color: "var(--uui-gray-02)", marginTop: 0 }}>Use your Aon single sign-on credentials.</p>
          <div className="stack" style={{ gap: "var(--uui-spacing-small)", marginTop: "var(--uui-spacing-large)" }}>
            <Field label="Email address"><Input type="email" value={email} onChange={setEmail} placeholder="name@aon.com" /></Field>
            <Field label="Password"><Input type="password" value={pw} onChange={setPw} placeholder="••••••••" /></Field>
            <a className="uui-link uui-small" href="#" onClick={(e) => e.preventDefault()}>Forgot password?</a>
            <Button variant="prominent" type="submit" style={{ width: "100%", marginTop: 8 }}>Sign in</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

Object.assign(window, { Header, RailNav, Hero, Login, NAV });
