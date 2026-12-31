/* Claims Portal UI kit — UUI primitive components (cosmetic recreations).
   These mirror @aonunited/react components using the --uui-* token contract.
   Exported to window for use by the other kit scripts. */

const { useState } = React;

/* Icon — UUI uses a FontAwesome-style icon set (UuiIcon type="..."). We render
   Font Awesome Free as the closest CDN substitute. Names map 1:1 for most. */
function Icon({ name, style, className = "" }) {
  return <i className={`fa-solid fa-${name} ${className}`} style={style} />;
}

function Button({ variant = "default", icon, iconRight, children, disabled, onClick, type = "button", title, style }) {
  const cls = `uui-btn uui-btn--${variant}${disabled ? " is-disabled" : ""}`;
  return (
    <button type={type} className={cls} disabled={disabled} onClick={onClick} title={title} style={style}>
      {icon && <Icon name={icon} />}
      {children}
      {iconRight && <Icon name={iconRight} />}
    </button>
  );
}

function IconButton({ icon, active, condensed, disabled, onClick, title }) {
  const cls = `uui-btn uui-btn--icon${active ? " is-active" : ""}${condensed ? " is-condensed" : ""}${disabled ? " is-disabled" : ""}`;
  return <button className={cls} disabled={disabled} onClick={onClick} title={title}><Icon name={icon} /></button>;
}

function Card({ variant = "big", children, style, className = "" }) {
  return <div className={`uui-card uui-card--${variant} ${className}`} style={style}>{children}</div>;
}

function Tag({ variant = "information", children }) {
  return <span className={`uui-tag uui-tag--${variant}`}>{children}</span>;
}

function Badge({ children, dot }) {
  return <span className={`uui-badge${dot ? " uui-badge--dot" : ""}`}>{!dot && children}</span>;
}

function Chip({ selected, count, children, onClick }) {
  return (
    <span className={`uui-chip${selected ? " is-selected" : ""}`} onClick={onClick}>
      {children}{count != null && <span className="uui-chip-count">{count}</span>}
    </span>
  );
}

function Field({ label, description, error, children }) {
  return (
    <div>
      {label && <label className="uui-input-title">{label}</label>}
      {children}
      {description && !error && <div className="uui-input-description">{description}</div>}
      {error && <div className="uui-input-error"><Icon name="circle-exclamation" />{error}</div>}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", error, disabled, name }) {
  return (
    <input
      className={`uui-input${error ? " is-error" : ""}`}
      type={type} value={value} placeholder={placeholder} disabled={disabled} name={name}
      onChange={(e) => onChange && onChange(e.target.value)}
    />
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="uui-search">
      <Icon name="magnifying-glass" style={{ color: "var(--uui-gray-03)" }} />
      <input value={value} placeholder={placeholder} onChange={(e) => onChange && onChange(e.target.value)} />
    </div>
  );
}

function Select({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <div className="uui-select" onClick={() => setOpen((o) => !o)}>
        <span>{value}</span><Icon name="chevron-down" className="uui-select-caret" />
      </div>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff",
          border: "1px solid var(--uui-gray-04)", borderRadius: "var(--uui-border-radius)", boxShadow: "var(--uui-container-shadow)", zIndex: 30, overflow: "hidden" }}>
          {options.map((o) => (
            <div key={o} onClick={() => { onChange && onChange(o); setOpen(false); }}
              style={{ padding: "10px 12px", cursor: "pointer", fontSize: 15, background: o === value ? "var(--uui-gray-07)" : "#fff", color: "var(--uui-gray-01)" }}>
              {o}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Checkbox({ checked, onChange, label }) {
  return (
    <div className={`uui-check${checked ? " is-checked" : ""}`} onClick={() => onChange && onChange(!checked)}>
      <span className="box"><svg viewBox="0 0 12 12"><path d="M1 6l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      {label}
    </div>
  );
}

function Radio({ checked, onChange, label }) {
  return (
    <div className={`uui-radio${checked ? " is-checked" : ""}`} onClick={() => onChange && onChange()}>
      <span className="dot" />{label}
    </div>
  );
}

function Switch({ on, onChange, label }) {
  return (
    <div className={`uui-switch${on ? " is-on" : ""}`} onClick={() => onChange && onChange(!on)}>
      <span className="track" />{label}
    </div>
  );
}

const ALERT_ICON = { notification: "circle-info", success: "circle-check", caution: "triangle-exclamation", error: "circle-exclamation" };
function Alert({ variant = "notification", header, children, onClose }) {
  return (
    <div className={`uui-alert uui-alert--${variant}`}>
      <Icon name={ALERT_ICON[variant]} className="uui-alert-icon" />
      <div className="uui-alert-body">
        {header && <p className="uui-alert-header">{header}</p>}
        <p className="uui-alert-text">{children}</p>
      </div>
      {onClose && <IconButton icon="xmark" condensed onClick={onClose} title="Dismiss" />}
    </div>
  );
}

function KpiBar({ heading, items }) {
  return (
    <div>
      {heading && <p style={{ fontSize: 13, fontWeight: 700, color: "var(--uui-gray-02)", margin: "0 0 16px" }}>{heading}</p>}
      <div className="uui-kpi-bar">
        {items.map((it) => (
          <div className="uui-kpi-item" key={it.label}>
            <div className="label">{it.label}</div>
            <div className={`value${it.large ? " large" : ""}`}>{it.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div className="uui-tabs">
      {tabs.map((t) => (
        <button key={t} className={`uui-tab${t === active ? " is-active" : ""}`} onClick={() => onChange && onChange(t)}>{t}</button>
      ))}
    </div>
  );
}

Object.assign(window, {
  Icon, Button, IconButton, Card, Tag, Badge, Chip, Field, Input, SearchInput,
  Select, Checkbox, Radio, Switch, Alert, KpiBar, Tabs,
});
