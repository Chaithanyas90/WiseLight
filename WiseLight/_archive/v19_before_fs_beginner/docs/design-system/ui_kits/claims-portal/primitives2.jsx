/* Claims Portal UI kit — extended UUI primitives (cosmetic recreations).
   Loaded after primitives.jsx; exported to window. */

const { useState: useState2, useEffect: useEffect2 } = React;

function Avatar({ label, size, tone }) {
  const cls = `uui-avatar${size ? " uui-avatar--" + size : ""}${tone ? " " + tone : ""}`;
  return <span className={cls}>{label}</span>;
}
function AvatarGroup({ people, max = 4 }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="uui-avatar-group">
      {shown.map((p, i) => <span key={p.label} className={`uui-avatar ${["", "t2", "t3", "t4"][i % 4]}`}>{p.label}</span>)}
      {extra > 0 && <span className="uui-avatar more">+{extra}</span>}
    </span>
  );
}

function ButtonTabs({ tabs, active, onChange }) {
  return (
    <div className="uui-button-tabs">
      {tabs.map((t) => (
        <button key={t} className={`uui-button-tab${t === active ? " is-active" : ""}`} onClick={() => onChange && onChange(t)}>{t}</button>
      ))}
    </div>
  );
}

/* Dialog — rendered inline (absolute overlay within the app frame). */
function Dialog({ open, title, children, footer, onClose, variant }) {
  if (!open) return null;
  return (
    <div className="uui-overlay" onClick={onClose}>
      <div className={`uui-dialog${variant ? " uui-dialog--" + variant : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="d-header"><h3>{title}</h3><IconButton icon="xmark" condensed onClick={onClose} title="Close" /></div>
        <div className="d-body">{children}</div>
        {footer && <div className="d-footer">{footer}</div>}
      </div>
    </div>
  );
}

/* Toast — fixed bottom-right stack. */
function ToastStack({ toasts, onDismiss }) {
  return (
    <div style={{ position: "fixed", right: 24, bottom: 24, display: "flex", flexDirection: "column", gap: 12, zIndex: 200 }}>
      {toasts.map((t) => (
        <div key={t.id} className={`uui-toast uui-toast--${t.variant}`}>
          <Icon name={ALERT_ICON[t.variant]} className="t-icon" />
          <div className="t-body"><p className="t-header">{t.header}</p>{t.text && <p className="t-text">{t.text}</p>}</div>
          <IconButton icon="xmark" condensed onClick={() => onDismiss(t.id)} title="Dismiss" />
        </div>
      ))}
    </div>
  );
}

function ActionMenu({ items, onPick }) {
  const [open, setOpen] = useState2(false);
  return (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <IconButton icon="ellipsis" condensed title="More" onClick={() => setOpen((o) => !o)} />
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div className="uui-popover" style={{ position: "absolute", top: "100%", right: 0, zIndex: 50 }}>
            {items.map((it) => (
              <div key={it.label} className={`uui-menu-item${it.danger ? " is-danger" : ""}`}
                onClick={() => { setOpen(false); onPick && onPick(it.value); }}>
                <Icon name={it.icon} />{it.label}
              </div>
            ))}
          </div>
        </>
      )}
    </span>
  );
}

function ProgressStepper({ steps, current }) {
  return (
    <div className="uui-stepper">
      {steps.map((label, i) => {
        const state = i < current ? "completed" : i === current ? "current" : "";
        return (
          <div key={label} className={`uui-step ${state}`}>
            <span className="marker">{i < current ? <Icon name="check" /> : i + 1}</span>
            <span className="s-label">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Spinner({ small, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div className={`uui-spinner${small ? " uui-spinner--small" : ""}`} />
      {label && <span className="uui-large bold">{label}</span>}
    </div>
  );
}

function FileUpload({ files = [], onBrowse }) {
  return (
    <div>
      <div className="uui-file-upload" onClick={onBrowse} style={{ cursor: "pointer" }}>
        <div className="fu-icon"><Icon name="cloud-arrow-up" /></div>
        <div style={{ fontWeight: 700, color: "var(--uui-gray-01)", marginTop: 6 }}>Drag files here or <span style={{ color: "var(--uui-teal-dark)" }}>browse</span></div>
        <div className="fu-hint">Supported: .DOC, .PDF · Max 50&nbsp;MB</div>
      </div>
      {files.map((f) => (
        <div className="uui-file-row" key={f}>
          <Icon name="file-pdf" style={{ color: "var(--uui-error)" }} />
          <span className="f-name">{f}</span>
          <Icon name="circle-check" style={{ color: "var(--uui-success-dark)" }} />
        </div>
      ))}
    </div>
  );
}

function ExpansionPanel({ title, description, open, onToggle, children }) {
  return (
    <div className={`uui-expansion${open ? " is-open" : ""}`}>
      <div className="uui-exp-header" onClick={onToggle}>
        <div><div className="h-title">{title}</div>{description && <div className="h-desc">{description}</div>}</div>
        <Icon name="chevron-down" />
      </div>
      {open && <div className="uui-exp-body">{children}</div>}
    </div>
  );
}

Object.assign(window, {
  Avatar, AvatarGroup, ButtonTabs, Dialog, ToastStack, ActionMenu,
  ProgressStepper, Spinner, FileUpload, ExpansionPanel,
});
