/* @ds-bundle: {"format":3,"namespace":"AonUnitedUIDesignSystem_61056f","components":[],"sourceHashes":{"ui_kits/claims-portal/app.jsx":"618c3cc3db67","ui_kits/claims-portal/primitives.jsx":"a2a2083f195b","ui_kits/claims-portal/primitives2.jsx":"62738515f662","ui_kits/claims-portal/reports.jsx":"5245e34254d4","ui_kits/claims-portal/screens.jsx":"172f29572296","ui_kits/claims-portal/shell.jsx":"258ae5a107d0"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.AonUnitedUIDesignSystem_61056f = window.AonUnitedUIDesignSystem_61056f || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// ui_kits/claims-portal/app.jsx
try { (() => {
/* Claims Portal UI kit — app controller. Login → shell with switchable screens. */

function App() {
  const [authed, setAuthed] = React.useState(false);
  const [screen, setScreen] = React.useState("dashboard");
  if (!authed) return /*#__PURE__*/React.createElement(Login, {
    onSignIn: () => setAuthed(true)
  });
  const screens = {
    dashboard: /*#__PURE__*/React.createElement(DashboardScreen, {
      onNavigate: setScreen
    }),
    claims: /*#__PURE__*/React.createElement(ClaimsScreen, {
      onNavigate: setScreen
    }),
    reports: /*#__PURE__*/React.createElement(ReportsScreen, null),
    intake: /*#__PURE__*/React.createElement(IntakeScreen, {
      onNavigate: setScreen
    }),
    settings: /*#__PURE__*/React.createElement(SettingsScreen, null)
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "app"
  }, /*#__PURE__*/React.createElement(Header, {
    onLogout: () => setAuthed(false)
  }), /*#__PURE__*/React.createElement("div", {
    className: "app-body"
  }, /*#__PURE__*/React.createElement(RailNav, {
    current: screen,
    onNavigate: setScreen
  }), /*#__PURE__*/React.createElement("div", {
    className: "page-scroll",
    key: screen
  }, screens[screen])));
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(App, null));
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/app.jsx", error: String((e && e.message) || e) }); }

// ui_kits/claims-portal/primitives.jsx
try { (() => {
/* Claims Portal UI kit — UUI primitive components (cosmetic recreations).
   These mirror @aonunited/react components using the --uui-* token contract.
   Exported to window for use by the other kit scripts. */

const {
  useState
} = React;

/* Icon — UUI uses a FontAwesome-style icon set (UuiIcon type="..."). We render
   Font Awesome Free as the closest CDN substitute. Names map 1:1 for most. */
function Icon({
  name,
  style,
  className = ""
}) {
  return /*#__PURE__*/React.createElement("i", {
    className: `fa-solid fa-${name} ${className}`,
    style: style
  });
}
function Button({
  variant = "default",
  icon,
  iconRight,
  children,
  disabled,
  onClick,
  type = "button",
  title,
  style
}) {
  const cls = `uui-btn uui-btn--${variant}${disabled ? " is-disabled" : ""}`;
  return /*#__PURE__*/React.createElement("button", {
    type: type,
    className: cls,
    disabled: disabled,
    onClick: onClick,
    title: title,
    style: style
  }, icon && /*#__PURE__*/React.createElement(Icon, {
    name: icon
  }), children, iconRight && /*#__PURE__*/React.createElement(Icon, {
    name: iconRight
  }));
}
function IconButton({
  icon,
  active,
  condensed,
  disabled,
  onClick,
  title
}) {
  const cls = `uui-btn uui-btn--icon${active ? " is-active" : ""}${condensed ? " is-condensed" : ""}${disabled ? " is-disabled" : ""}`;
  return /*#__PURE__*/React.createElement("button", {
    className: cls,
    disabled: disabled,
    onClick: onClick,
    title: title
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon
  }));
}
function Card({
  variant = "big",
  children,
  style,
  className = ""
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-card uui-card--${variant} ${className}`,
    style: style
  }, children);
}
function Tag({
  variant = "information",
  children
}) {
  return /*#__PURE__*/React.createElement("span", {
    className: `uui-tag uui-tag--${variant}`
  }, children);
}
function Badge({
  children,
  dot
}) {
  return /*#__PURE__*/React.createElement("span", {
    className: `uui-badge${dot ? " uui-badge--dot" : ""}`
  }, !dot && children);
}
function Chip({
  selected,
  count,
  children,
  onClick
}) {
  return /*#__PURE__*/React.createElement("span", {
    className: `uui-chip${selected ? " is-selected" : ""}`,
    onClick: onClick
  }, children, count != null && /*#__PURE__*/React.createElement("span", {
    className: "uui-chip-count"
  }, count));
}
function Field({
  label,
  description,
  error,
  children
}) {
  return /*#__PURE__*/React.createElement("div", null, label && /*#__PURE__*/React.createElement("label", {
    className: "uui-input-title"
  }, label), children, description && !error && /*#__PURE__*/React.createElement("div", {
    className: "uui-input-description"
  }, description), error && /*#__PURE__*/React.createElement("div", {
    className: "uui-input-error"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "circle-exclamation"
  }), error));
}
function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  error,
  disabled,
  name
}) {
  return /*#__PURE__*/React.createElement("input", {
    className: `uui-input${error ? " is-error" : ""}`,
    type: type,
    value: value,
    placeholder: placeholder,
    disabled: disabled,
    name: name,
    onChange: e => onChange && onChange(e.target.value)
  });
}
function SearchInput({
  value,
  onChange,
  placeholder
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-search"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "magnifying-glass",
    style: {
      color: "var(--uui-gray-03)"
    }
  }), /*#__PURE__*/React.createElement("input", {
    value: value,
    placeholder: placeholder,
    onChange: e => onChange && onChange(e.target.value)
  }));
}
function Select({
  value,
  options,
  onChange
}) {
  const [open, setOpen] = useState(false);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "uui-select",
    onClick: () => setOpen(o => !o)
  }, /*#__PURE__*/React.createElement("span", null, value), /*#__PURE__*/React.createElement(Icon, {
    name: "chevron-down",
    className: "uui-select-caret"
  })), open && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      top: "calc(100% + 4px)",
      left: 0,
      right: 0,
      background: "#fff",
      border: "1px solid var(--uui-gray-04)",
      borderRadius: "var(--uui-border-radius)",
      boxShadow: "var(--uui-container-shadow)",
      zIndex: 30,
      overflow: "hidden"
    }
  }, options.map(o => /*#__PURE__*/React.createElement("div", {
    key: o,
    onClick: () => {
      onChange && onChange(o);
      setOpen(false);
    },
    style: {
      padding: "10px 12px",
      cursor: "pointer",
      fontSize: 15,
      background: o === value ? "var(--uui-gray-07)" : "#fff",
      color: "var(--uui-gray-01)"
    }
  }, o))));
}
function Checkbox({
  checked,
  onChange,
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-check${checked ? " is-checked" : ""}`,
    onClick: () => onChange && onChange(!checked)
  }, /*#__PURE__*/React.createElement("span", {
    className: "box"
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 12 12"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1 6l3 3 7-7",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }))), label);
}
function Radio({
  checked,
  onChange,
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-radio${checked ? " is-checked" : ""}`,
    onClick: () => onChange && onChange()
  }, /*#__PURE__*/React.createElement("span", {
    className: "dot"
  }), label);
}
function Switch({
  on,
  onChange,
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-switch${on ? " is-on" : ""}`,
    onClick: () => onChange && onChange(!on)
  }, /*#__PURE__*/React.createElement("span", {
    className: "track"
  }), label);
}
const ALERT_ICON = {
  notification: "circle-info",
  success: "circle-check",
  caution: "triangle-exclamation",
  error: "circle-exclamation"
};
function Alert({
  variant = "notification",
  header,
  children,
  onClose
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-alert uui-alert--${variant}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ALERT_ICON[variant],
    className: "uui-alert-icon"
  }), /*#__PURE__*/React.createElement("div", {
    className: "uui-alert-body"
  }, header && /*#__PURE__*/React.createElement("p", {
    className: "uui-alert-header"
  }, header), /*#__PURE__*/React.createElement("p", {
    className: "uui-alert-text"
  }, children)), onClose && /*#__PURE__*/React.createElement(IconButton, {
    icon: "xmark",
    condensed: true,
    onClick: onClose,
    title: "Dismiss"
  }));
}
function KpiBar({
  heading,
  items
}) {
  return /*#__PURE__*/React.createElement("div", null, heading && /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: "var(--uui-gray-02)",
      margin: "0 0 16px"
    }
  }, heading), /*#__PURE__*/React.createElement("div", {
    className: "uui-kpi-bar"
  }, items.map(it => /*#__PURE__*/React.createElement("div", {
    className: "uui-kpi-item",
    key: it.label
  }, /*#__PURE__*/React.createElement("div", {
    className: "label"
  }, it.label), /*#__PURE__*/React.createElement("div", {
    className: `value${it.large ? " large" : ""}`
  }, it.value)))));
}
function Tabs({
  tabs,
  active,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-tabs"
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t,
    className: `uui-tab${t === active ? " is-active" : ""}`,
    onClick: () => onChange && onChange(t)
  }, t)));
}
Object.assign(window, {
  Icon,
  Button,
  IconButton,
  Card,
  Tag,
  Badge,
  Chip,
  Field,
  Input,
  SearchInput,
  Select,
  Checkbox,
  Radio,
  Switch,
  Alert,
  KpiBar,
  Tabs
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/primitives.jsx", error: String((e && e.message) || e) }); }

// ui_kits/claims-portal/primitives2.jsx
try { (() => {
/* Claims Portal UI kit — extended UUI primitives (cosmetic recreations).
   Loaded after primitives.jsx; exported to window. */

const {
  useState: useState2,
  useEffect: useEffect2
} = React;
function Avatar({
  label,
  size,
  tone
}) {
  const cls = `uui-avatar${size ? " uui-avatar--" + size : ""}${tone ? " " + tone : ""}`;
  return /*#__PURE__*/React.createElement("span", {
    className: cls
  }, label);
}
function AvatarGroup({
  people,
  max = 4
}) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return /*#__PURE__*/React.createElement("span", {
    className: "uui-avatar-group"
  }, shown.map((p, i) => /*#__PURE__*/React.createElement("span", {
    key: p.label,
    className: `uui-avatar ${["", "t2", "t3", "t4"][i % 4]}`
  }, p.label)), extra > 0 && /*#__PURE__*/React.createElement("span", {
    className: "uui-avatar more"
  }, "+", extra));
}
function ButtonTabs({
  tabs,
  active,
  onChange
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-button-tabs"
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t,
    className: `uui-button-tab${t === active ? " is-active" : ""}`,
    onClick: () => onChange && onChange(t)
  }, t)));
}

/* Dialog — rendered inline (absolute overlay within the app frame). */
function Dialog({
  open,
  title,
  children,
  footer,
  onClose,
  variant
}) {
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-overlay",
    onClick: onClose
  }, /*#__PURE__*/React.createElement("div", {
    className: `uui-dialog${variant ? " uui-dialog--" + variant : ""}`,
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "d-header"
  }, /*#__PURE__*/React.createElement("h3", null, title), /*#__PURE__*/React.createElement(IconButton, {
    icon: "xmark",
    condensed: true,
    onClick: onClose,
    title: "Close"
  })), /*#__PURE__*/React.createElement("div", {
    className: "d-body"
  }, children), footer && /*#__PURE__*/React.createElement("div", {
    className: "d-footer"
  }, footer)));
}

/* Toast — fixed bottom-right stack. */
function ToastStack({
  toasts,
  onDismiss
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      right: 24,
      bottom: 24,
      display: "flex",
      flexDirection: "column",
      gap: 12,
      zIndex: 200
    }
  }, toasts.map(t => /*#__PURE__*/React.createElement("div", {
    key: t.id,
    className: `uui-toast uui-toast--${t.variant}`
  }, /*#__PURE__*/React.createElement(Icon, {
    name: ALERT_ICON[t.variant],
    className: "t-icon"
  }), /*#__PURE__*/React.createElement("div", {
    className: "t-body"
  }, /*#__PURE__*/React.createElement("p", {
    className: "t-header"
  }, t.header), t.text && /*#__PURE__*/React.createElement("p", {
    className: "t-text"
  }, t.text)), /*#__PURE__*/React.createElement(IconButton, {
    icon: "xmark",
    condensed: true,
    onClick: () => onDismiss(t.id),
    title: "Dismiss"
  }))));
}
function ActionMenu({
  items,
  onPick
}) {
  const [open, setOpen] = useState2(false);
  return /*#__PURE__*/React.createElement("span", {
    style: {
      position: "relative",
      display: "inline-flex"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "ellipsis",
    condensed: true,
    title: "More",
    onClick: () => setOpen(o => !o)
  }), open && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 40
    },
    onClick: () => setOpen(false)
  }), /*#__PURE__*/React.createElement("div", {
    className: "uui-popover",
    style: {
      position: "absolute",
      top: "100%",
      right: 0,
      zIndex: 50
    }
  }, items.map(it => /*#__PURE__*/React.createElement("div", {
    key: it.label,
    className: `uui-menu-item${it.danger ? " is-danger" : ""}`,
    onClick: () => {
      setOpen(false);
      onPick && onPick(it.value);
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: it.icon
  }), it.label)))));
}
function ProgressStepper({
  steps,
  current
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-stepper"
  }, steps.map((label, i) => {
    const state = i < current ? "completed" : i === current ? "current" : "";
    return /*#__PURE__*/React.createElement("div", {
      key: label,
      className: `uui-step ${state}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "marker"
    }, i < current ? /*#__PURE__*/React.createElement(Icon, {
      name: "check"
    }) : i + 1), /*#__PURE__*/React.createElement("span", {
      className: "s-label"
    }, label));
  }));
}
function Spinner({
  small,
  label
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: `uui-spinner${small ? " uui-spinner--small" : ""}`
  }), label && /*#__PURE__*/React.createElement("span", {
    className: "uui-large bold"
  }, label));
}
function FileUpload({
  files = [],
  onBrowse
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "uui-file-upload",
    onClick: onBrowse,
    style: {
      cursor: "pointer"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "fu-icon"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "cloud-arrow-up"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: "var(--uui-gray-01)",
      marginTop: 6
    }
  }, "Drag files here or ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--uui-teal-dark)"
    }
  }, "browse")), /*#__PURE__*/React.createElement("div", {
    className: "fu-hint"
  }, "Supported: .DOC, .PDF \xB7 Max 50\xA0MB")), files.map(f => /*#__PURE__*/React.createElement("div", {
    className: "uui-file-row",
    key: f
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "file-pdf",
    style: {
      color: "var(--uui-error)"
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "f-name"
  }, f), /*#__PURE__*/React.createElement(Icon, {
    name: "circle-check",
    style: {
      color: "var(--uui-success-dark)"
    }
  }))));
}
function ExpansionPanel({
  title,
  description,
  open,
  onToggle,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: `uui-expansion${open ? " is-open" : ""}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "uui-exp-header",
    onClick: onToggle
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "h-title"
  }, title), description && /*#__PURE__*/React.createElement("div", {
    className: "h-desc"
  }, description)), /*#__PURE__*/React.createElement(Icon, {
    name: "chevron-down"
  })), open && /*#__PURE__*/React.createElement("div", {
    className: "uui-exp-body"
  }, children));
}
Object.assign(window, {
  Avatar,
  AvatarGroup,
  ButtonTabs,
  Dialog,
  ToastStack,
  ActionMenu,
  ProgressStepper,
  Spinner,
  FileUpload,
  ExpansionPanel
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/primitives2.jsx", error: String((e && e.message) || e) }); }

// ui_kits/claims-portal/reports.jsx
try { (() => {
/* Claims Portal UI kit — Reports screen + lightweight chart components.
   Charts are cosmetic SVG recreations using the --uui-color-dataviz-* palette
   (production uses the real Uui*Chart components). Exported to window. */

function Donut({
  size = 150,
  segments
}) {
  // segments: [{value, color}] summing ~100
  let offset = 0;
  return /*#__PURE__*/React.createElement("div", {
    className: "uui-donut"
  }, /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 42 42"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "21",
    cy: "21",
    r: "15.915",
    fill: "none",
    stroke: "var(--uui-gray-06)",
    strokeWidth: "6"
  }), segments.map((s, i) => {
    const dash = `${s.value} ${100 - s.value}`;
    const el = /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: "21",
      cy: "21",
      r: "15.915",
      fill: "none",
      stroke: s.color,
      strokeWidth: "6",
      strokeDasharray: dash,
      strokeDashoffset: -offset
    });
    offset += s.value;
    return el;
  })), /*#__PURE__*/React.createElement("div", {
    className: "center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, "1,284"), /*#__PURE__*/React.createElement("div", {
    className: "cap"
  }, "claims")));
}
function AreaChart() {
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 600 180",
    preserveAspectRatio: "none",
    style: {
      width: "100%",
      height: 180,
      display: "block"
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
    id: "rep-ar",
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, /*#__PURE__*/React.createElement("stop", {
    offset: "0%",
    stopColor: "var(--uui-color-dataviz-teal)",
    stopOpacity: "0.4"
  }), /*#__PURE__*/React.createElement("stop", {
    offset: "100%",
    stopColor: "var(--uui-color-dataviz-teal)",
    stopOpacity: "0.02"
  }))), [42, 92, 142].map(y => /*#__PURE__*/React.createElement("line", {
    key: y,
    x1: "0",
    y1: y,
    x2: "600",
    y2: y,
    stroke: "var(--uui-gray-06)"
  })), /*#__PURE__*/React.createElement("path", {
    d: "M0,140 L100,110 L200,120 L300,76 L400,92 L500,52 L600,42 L600,180 L0,180 Z",
    fill: "url(#rep-ar)"
  }), /*#__PURE__*/React.createElement("polyline", {
    fill: "none",
    stroke: "var(--uui-color-dataviz-marine)",
    strokeWidth: "3",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    points: "0,140 100,110 200,120 300,76 400,92 500,52 600,42"
  }));
}
function StackedBars() {
  const data = [{
    q: "Q1",
    s: 55,
    r: 28,
    a: 17,
    h: 150
  }, {
    q: "Q2",
    s: 60,
    r: 25,
    a: 15,
    h: 122
  }, {
    q: "Q3",
    s: 50,
    r: 32,
    a: 18,
    h: 138
  }, {
    q: "Q4",
    s: 48,
    r: 34,
    a: 18,
    h: 160
  }];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: 22,
      height: 170
    }
  }, data.map(d => /*#__PURE__*/React.createElement("div", {
    key: d.q,
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      maxWidth: 52,
      height: d.h,
      borderRadius: "4px 4px 0 0",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: `${d.s}%`,
      background: "var(--uui-success)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      height: `${d.r}%`,
      background: "var(--uui-color-dataviz-cobalt)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      height: `${d.a}%`,
      background: "var(--uui-warning)"
    }
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: "var(--uui-gray-02)"
    }
  }, d.q))));
}
function Sparkline({
  points,
  color
}) {
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 160 40",
    preserveAspectRatio: "none",
    style: {
      width: "100%",
      height: 40,
      display: "block"
    }
  }, /*#__PURE__*/React.createElement("polyline", {
    fill: "none",
    stroke: color,
    strokeWidth: "2.5",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    points: points
  }));
}
function Legend({
  items
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 16,
      flexWrap: "wrap",
      marginTop: 12
    }
  }, items.map(it => /*#__PURE__*/React.createElement("span", {
    key: it.label,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      fontSize: 13,
      color: "var(--uui-gray-01)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 11,
      height: 11,
      borderRadius: 3,
      background: it.color
    }
  }), it.label)));
}
function ReportsScreen() {
  const [range, setRange] = React.useState("Quarter");
  return /*#__PURE__*/React.createElement("div", {
    className: "page fade-in"
  }, /*#__PURE__*/React.createElement(Hero, {
    eyebrow: "Analytics",
    title: "Reports",
    sub: "Portfolio performance and benchmarks across the book.",
    actions: /*#__PURE__*/React.createElement(ButtonTabs, {
      tabs: ["Month", "Quarter", "Year"],
      active: range,
      onChange: setRange
    })
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid-3",
    style: {
      marginBottom: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)",
      margin: 0
    }
  }, "Open claims"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: "var(--uui-secondary-font-family)",
      fontWeight: 700,
      fontSize: 26,
      color: "var(--uui-navy)",
      margin: "2px 0 8px"
    }
  }, "1,284"), /*#__PURE__*/React.createElement(Sparkline, {
    color: "var(--uui-color-dataviz-teal)",
    points: "0,30 26,24 52,28 80,16 106,20 132,10 160,6"
  }), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-success-dark)",
      fontWeight: 700,
      margin: "8px 0 0"
    }
  }, "\u25B2 8.2%")), /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)",
      margin: 0
    }
  }, "Avg. cycle time"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: "var(--uui-secondary-font-family)",
      fontWeight: 700,
      fontSize: 26,
      color: "var(--uui-navy)",
      margin: "2px 0 8px"
    }
  }, "12.4d"), /*#__PURE__*/React.createElement(Sparkline, {
    color: "var(--uui-color-dataviz-marine)",
    points: "0,8 26,14 52,10 80,18 106,16 132,26 160,30"
  }), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-error-dark)",
      fontWeight: 700,
      margin: "8px 0 0"
    }
  }, "\u25BC 3.1%")), /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)",
      margin: 0
    }
  }, "Recovery rate"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: "var(--uui-secondary-font-family)",
      fontWeight: 700,
      fontSize: 26,
      color: "var(--uui-navy)",
      margin: "2px 0 8px"
    }
  }, "87%"), /*#__PURE__*/React.createElement(Sparkline, {
    color: "var(--uui-signature-green)",
    points: "0,28 26,26 52,20 80,22 106,14 132,12 160,8"
  }), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-success-dark)",
      fontWeight: 700,
      margin: "8px 0 0"
    }
  }, "\u25B2 1.4%"))), /*#__PURE__*/React.createElement("div", {
    className: "grid-2",
    style: {
      marginBottom: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Claims volume trend"), /*#__PURE__*/React.createElement(AreaChart, null)), /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Mix by line"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      padding: "8px 0"
    }
  }, /*#__PURE__*/React.createElement(Donut, {
    segments: [{
      value: 46,
      color: "var(--uui-color-dataviz-marine)"
    }, {
      value: 28,
      color: "var(--uui-color-dataviz-teal)"
    }, {
      value: 26,
      color: "var(--uui-color-dataviz-plum)"
    }]
  })), /*#__PURE__*/React.createElement(Legend, {
    items: [{
      label: "Property 46%",
      color: "var(--uui-color-dataviz-marine)"
    }, {
      label: "Casualty 28%",
      color: "var(--uui-color-dataviz-teal)"
    }, {
      label: "Cyber 26%",
      color: "var(--uui-color-dataviz-plum)"
    }]
  }))), /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Resolution status by quarter"), /*#__PURE__*/React.createElement(StackedBars, null), /*#__PURE__*/React.createElement(Legend, {
    items: [{
      label: "Settled",
      color: "var(--uui-success)"
    }, {
      label: "In review",
      color: "var(--uui-color-dataviz-cobalt)"
    }, {
      label: "Awaiting docs",
      color: "var(--uui-warning)"
    }]
  })));
}
Object.assign(window, {
  ReportsScreen,
  Donut,
  AreaChart,
  StackedBars,
  Sparkline
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/reports.jsx", error: String((e && e.message) || e) }); }

// ui_kits/claims-portal/screens.jsx
try { (() => {
/* Claims Portal UI kit — screens. */

const CLAIMS = [{
  id: "CLM-48201",
  holder: "Meridian Logistics",
  line: "Property",
  status: "success",
  statusLabel: "Settled",
  reserve: "$184,000",
  date: "12 May 2026"
}, {
  id: "CLM-48217",
  holder: "Harbour Foods Group",
  line: "Casualty",
  status: "information",
  statusLabel: "In review",
  reserve: "$62,500",
  date: "18 May 2026"
}, {
  id: "CLM-48230",
  holder: "Vantage Cyber Ltd",
  line: "Cyber",
  status: "warning",
  statusLabel: "Awaiting docs",
  reserve: "$310,750",
  date: "21 May 2026"
}, {
  id: "CLM-48244",
  holder: "Northwind Energy",
  line: "Property",
  status: "error",
  statusLabel: "Disputed",
  reserve: "$1,240,000",
  date: "24 May 2026"
}, {
  id: "CLM-48251",
  holder: "Cedar Health Trust",
  line: "Casualty",
  status: "information",
  statusLabel: "In review",
  reserve: "$98,300",
  date: "27 May 2026"
}, {
  id: "CLM-48266",
  holder: "Atlas Manufacturing",
  line: "Property",
  status: "success",
  statusLabel: "Settled",
  reserve: "$415,900",
  date: "31 May 2026"
}];
const BARS = [{
  label: "Property",
  v: 0.92
}, {
  label: "Casualty",
  v: 0.64
}, {
  label: "Cyber",
  v: 0.48
}, {
  label: "Marine",
  v: 0.33
}, {
  label: "Aviation",
  v: 0.21
}];

/* ---------- Dashboard ---------- */
function DashboardScreen({
  onNavigate
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "page fade-in"
  }, /*#__PURE__*/React.createElement(Hero, {
    eyebrow: "Operations",
    title: "Claims overview",
    sub: "Portfolio health across all lines of business for the current quarter.",
    actions: /*#__PURE__*/React.createElement(Button, {
      variant: "prominent",
      icon: "circle-plus",
      onClick: () => onNavigate("intake")
    }, "New claim")
  }), /*#__PURE__*/React.createElement(Alert, {
    variant: "caution",
    header: "4 claims need documents"
  }, "Outstanding loss reports are holding up settlement on $1.6M in reserves."), /*#__PURE__*/React.createElement(Card, {
    variant: "big",
    style: {
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(KpiBar, {
    heading: "This quarter",
    items: [{
      label: "Open claims",
      value: "1,284",
      large: true
    }, {
      label: "Avg. cycle time",
      value: "12.4 days"
    }, {
      label: "Settled",
      value: "3,902"
    }, {
      label: "Recovery rate",
      value: "87%"
    }]
  })), /*#__PURE__*/React.createElement("div", {
    className: "grid-2",
    style: {
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Claims by line of business"), /*#__PURE__*/React.createElement("div", {
    className: "bars"
  }, BARS.map((b, i) => /*#__PURE__*/React.createElement("div", {
    className: "bar-col",
    key: b.label
  }, /*#__PURE__*/React.createElement("div", {
    className: "bar",
    style: {
      height: `${b.v * 100}%`,
      background: i === 0 ? "var(--uui-color-dataviz-marine)" : "var(--uui-color-dataviz-teal)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "bar-label"
  }, b.label))))), /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Status mix"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--uui-spacing-xsmall)",
      flexWrap: "wrap",
      marginBottom: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    variant: "success"
  }, "Settled"), /*#__PURE__*/React.createElement(Tag, {
    variant: "information"
  }, "In review"), /*#__PURE__*/React.createElement(Tag, {
    variant: "warning"
  }, "Awaiting docs"), /*#__PURE__*/React.createElement(Tag, {
    variant: "error"
  }, "Disputed")), /*#__PURE__*/React.createElement("hr", {
    className: "uui-divider"
  }), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)",
      margin: 0
    }
  }, "Unread notifications"), /*#__PURE__*/React.createElement("p", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      margin: "6px 0 0"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "bell",
    style: {
      color: "var(--uui-gray-01)",
      fontSize: 18
    }
  }), " ", /*#__PURE__*/React.createElement(Badge, null, "7"), /*#__PURE__*/React.createElement("a", {
    className: "uui-link uui-small",
    href: "#",
    onClick: e => {
      e.preventDefault();
      onNavigate("claims");
    }
  }, "View all claims \u2192")))));
}

/* ---------- Claims list ---------- */
function ClaimsScreen({
  onNavigate
}) {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState("All");
  const [confirm, setConfirm] = React.useState(null);
  const [toasts, setToasts] = React.useState([]);
  const pushToast = t => {
    const id = Date.now();
    setToasts(ts => [...ts, {
      id,
      ...t
    }]);
    setTimeout(() => setToasts(ts => ts.filter(x => x.id !== id)), 4000);
  };
  const onRowAction = (claim, action) => {
    if (action === "close") setConfirm(claim);else if (action === "export") pushToast({
      variant: "success",
      header: "Export started",
      text: `${claim.id} will download shortly.`
    });else pushToast({
      variant: "notification",
      header: "Action: " + action,
      text: claim.id
    });
  };
  const doClose = () => {
    pushToast({
      variant: "success",
      header: "Claim closed",
      text: `${confirm.id} has been closed.`
    });
    setConfirm(null);
  };
  const filters = ["All", "Open", "In review", "Settled", "Disputed"];
  const filtered = CLAIMS.filter(c => {
    const mq = (c.id + c.holder + c.line).toLowerCase().includes(query.toLowerCase());
    const mf = filter === "All" || filter === "Open" && c.status !== "success" || filter === "In review" && c.statusLabel === "In review" || filter === "Settled" && c.statusLabel === "Settled" || filter === "Disputed" && c.statusLabel === "Disputed";
    return mq && mf;
  });
  return /*#__PURE__*/React.createElement("div", {
    className: "page fade-in"
  }, /*#__PURE__*/React.createElement(Hero, {
    crumbs: ["Dashboard", "Claims"],
    title: "Claims",
    sub: "Browse, filter and triage the full book of open and settled claims."
  }), /*#__PURE__*/React.createElement("div", {
    className: "toolbar"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 320
    }
  }, /*#__PURE__*/React.createElement(SearchInput, {
    value: query,
    onChange: setQuery,
    placeholder: "Search claims, holders, lines"
  })), /*#__PURE__*/React.createElement(Button, {
    variant: "prominent",
    icon: "circle-plus",
    onClick: () => onNavigate("intake")
  }, "New claim")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--uui-spacing-xsmall)",
      flexWrap: "wrap",
      marginBottom: "var(--uui-spacing-small)"
    }
  }, filters.map(f => /*#__PURE__*/React.createElement(Chip, {
    key: f,
    selected: filter === f,
    count: f === "All" ? CLAIMS.length : undefined,
    onClick: () => setFilter(f)
  }, f))), /*#__PURE__*/React.createElement(Card, {
    variant: "nopadding"
  }, /*#__PURE__*/React.createElement("table", {
    className: "uui-table"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "Claim"), /*#__PURE__*/React.createElement("th", null, "Policy holder"), /*#__PURE__*/React.createElement("th", null, "Line"), /*#__PURE__*/React.createElement("th", null, "Status"), /*#__PURE__*/React.createElement("th", null, "Date of loss"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: "right"
    }
  }, "Reserve"), /*#__PURE__*/React.createElement("th", null))), /*#__PURE__*/React.createElement("tbody", null, filtered.map(c => /*#__PURE__*/React.createElement("tr", {
    key: c.id
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      fontWeight: 700,
      color: "var(--uui-teal-dark)"
    }
  }, c.id), /*#__PURE__*/React.createElement("td", null, c.holder), /*#__PURE__*/React.createElement("td", null, c.line), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement(Tag, {
    variant: c.status
  }, c.statusLabel)), /*#__PURE__*/React.createElement("td", null, c.date), /*#__PURE__*/React.createElement("td", {
    style: {
      textAlign: "right",
      fontVariantNumeric: "tabular-nums"
    }
  }, c.reserve), /*#__PURE__*/React.createElement("td", {
    style: {
      textAlign: "right"
    }
  }, /*#__PURE__*/React.createElement(ActionMenu, {
    items: [{
      label: "Edit claim",
      icon: "pen",
      value: "edit"
    }, {
      label: "Export",
      icon: "file-export",
      value: "export"
    }, {
      label: "Close claim",
      icon: "lock",
      value: "close",
      danger: true
    }],
    onPick: v => onRowAction(c, v)
  })))), filtered.length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: "7",
    style: {
      textAlign: "center",
      color: "var(--uui-gray-03)",
      padding: 32
    }
  }, "No claims match your filters."))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)"
    }
  }, "Showing ", filtered.length, " of ", CLAIMS.length, " \xB7 420 total"), /*#__PURE__*/React.createElement("div", {
    className: "pager"
  }, /*#__PURE__*/React.createElement("button", {
    disabled: true
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chevron-left"
  })), /*#__PURE__*/React.createElement("button", {
    className: "active"
  }, "1"), /*#__PURE__*/React.createElement("button", null, "2"), /*#__PURE__*/React.createElement("button", null, "3"), /*#__PURE__*/React.createElement("button", null, /*#__PURE__*/React.createElement(Icon, {
    name: "chevron-right"
  })))), /*#__PURE__*/React.createElement(Dialog, {
    open: !!confirm,
    variant: "small",
    title: "Close this claim?",
    onClose: () => setConfirm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "text",
      onClick: () => setConfirm(null)
    }, "Cancel"), /*#__PURE__*/React.createElement(Button, {
      variant: "prominent",
      onClick: doClose
    }, "Close claim"))
  }, /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      margin: 0
    }
  }, "Closing ", confirm && confirm.id, " will lock the reserve and notify the policy holder. This cannot be undone.")), /*#__PURE__*/React.createElement(ToastStack, {
    toasts: toasts,
    onDismiss: id => setToasts(ts => ts.filter(x => x.id !== id))
  }));
}

/* ---------- Claim intake form ---------- */
function IntakeScreen({
  onNavigate
}) {
  const [form, setForm] = React.useState({
    holder: "",
    email: "",
    date: "",
    line: "Property",
    urgent: false
  });
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState(false);
  const set = k => v => setForm(f => ({
    ...f,
    [k]: v
  }));
  const submit = () => {
    if (!form.holder || !form.email) {
      setError(true);
      setSubmitted(false);
      return;
    }
    setError(false);
    setSubmitted(true);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "page fade-in",
    style: {
      maxWidth: 760
    }
  }, /*#__PURE__*/React.createElement(Hero, {
    crumbs: ["Dashboard", "Claims", "New claim"],
    title: "New claim",
    sub: "Capture the core details to open a claim. You can attach documents after submitting."
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: "var(--uui-spacing-small) 0 var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(ProgressStepper, {
    steps: ["Details", "Documents", "Review", "Submit"],
    current: 0
  })), error && /*#__PURE__*/React.createElement(Alert, {
    variant: "error",
    header: "Check the form"
  }, "Policy holder and email are required."), submitted && /*#__PURE__*/React.createElement(Alert, {
    variant: "success",
    header: "Claim opened",
    onClose: () => setSubmitted(false)
  }, "Claim CLM-48267 created for ", form.holder, "."), /*#__PURE__*/React.createElement(Card, {
    variant: "big",
    style: {
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "stack",
    style: {
      gap: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Policy holder",
    error: error && !form.holder ? "Enter the policy holder name." : null
  }, /*#__PURE__*/React.createElement(Input, {
    value: form.holder,
    onChange: set("holder"),
    placeholder: "Full name or organisation",
    error: error && !form.holder
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Email",
    description: "We will send claim updates to this address."
  }, /*#__PURE__*/React.createElement(Input, {
    type: "email",
    value: form.email,
    onChange: set("email"),
    placeholder: "name@aon.com",
    error: error && !form.email
  })), /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      gap: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Date of loss"
  }, /*#__PURE__*/React.createElement(Input, {
    type: "date",
    value: form.date,
    onChange: set("date")
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Line of business"
  }, /*#__PURE__*/React.createElement(Select, {
    value: form.line,
    options: ["Property", "Casualty", "Cyber", "Marine", "Aviation"],
    onChange: set("line")
  })))), /*#__PURE__*/React.createElement(Checkbox, {
    checked: form.urgent,
    onChange: set("urgent"),
    label: "Mark as urgent"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "uui-input-title"
  }, "Supporting documents"), /*#__PURE__*/React.createElement(FileUpload, {
    files: ["loss-report-draft.pdf"],
    onBrowse: () => {}
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--uui-spacing-xsmall)",
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "prominent",
    icon: "check",
    onClick: submit
  }, "Submit claim"), /*#__PURE__*/React.createElement(Button, {
    variant: "text",
    onClick: () => onNavigate("claims")
  }, "Cancel")));
}

/* ---------- Settings ---------- */
function SettingsScreen() {
  const [tab, setTab] = React.useState("Profile");
  const [view, setView] = React.useState("list");
  const [notif, setNotif] = React.useState({
    assigned: true,
    weekly: false,
    push: false
  });
  const [advanced, setAdvanced] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const set = k => v => setNotif(n => ({
    ...n,
    [k]: v
  }));
  return /*#__PURE__*/React.createElement("div", {
    className: "page fade-in",
    style: {
      maxWidth: 760
    }
  }, /*#__PURE__*/React.createElement(Hero, {
    title: "Settings",
    sub: "Manage your profile and how the Claims Portal notifies you."
  }), saved && /*#__PURE__*/React.createElement(Alert, {
    variant: "success",
    header: "Settings saved",
    onClose: () => setSaved(false)
  }, "Your preferences have been updated."), /*#__PURE__*/React.createElement(Tabs, {
    tabs: ["Profile", "Notifications"],
    active: tab,
    onChange: setTab
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "var(--uui-spacing-large)"
    }
  }, tab === "Profile" && /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Profile"), /*#__PURE__*/React.createElement("div", {
    className: "stack",
    style: {
      gap: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Display name"
  }, /*#__PURE__*/React.createElement(Input, {
    value: "Jordan Avery",
    onChange: () => {}
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Default view"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--uui-spacing-large)",
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Radio, {
    checked: view === "list",
    onChange: () => setView("list"),
    label: "List"
  }), /*#__PURE__*/React.createElement(Radio, {
    checked: view === "board",
    onChange: () => setView("board"),
    label: "Board"
  }))))), tab === "Notifications" && /*#__PURE__*/React.createElement(Card, {
    variant: "big"
  }, /*#__PURE__*/React.createElement("h3", null, "Notifications"), /*#__PURE__*/React.createElement("div", {
    className: "stack",
    style: {
      gap: "var(--uui-spacing-small)"
    }
  }, /*#__PURE__*/React.createElement(Switch, {
    on: notif.assigned,
    onChange: set("assigned"),
    label: "Email me when a claim is assigned"
  }), /*#__PURE__*/React.createElement(Switch, {
    on: notif.weekly,
    onChange: set("weekly"),
    label: "Weekly summary"
  }), /*#__PURE__*/React.createElement("hr", {
    className: "uui-divider",
    style: {
      margin: "8px 0"
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "row",
    style: {
      alignItems: "center",
      justifyContent: "space-between",
      cursor: "pointer"
    },
    onClick: () => setAdvanced(a => !a)
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("strong", {
    style: {
      color: "var(--uui-gray-01)"
    }
  }, "Advanced"), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      margin: "2px 0 0",
      color: "var(--uui-gray-02)"
    }
  }, "Less common options")), /*#__PURE__*/React.createElement(Icon, {
    name: advanced ? "chevron-up" : "chevron-down",
    style: {
      color: "var(--uui-gray-02)"
    }
  })), advanced && /*#__PURE__*/React.createElement(Switch, {
    on: notif.push,
    onChange: set("push"),
    label: "Desktop push notifications"
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "prominent",
    onClick: () => setSaved(true)
  }, "Save changes")));
}
Object.assign(window, {
  DashboardScreen,
  ClaimsScreen,
  IntakeScreen,
  SettingsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/screens.jsx", error: String((e && e.message) || e) }); }

// ui_kits/claims-portal/shell.jsx
try { (() => {
/* Claims Portal UI kit — app shell: Header, RailNav, Hero, Login. */

function Header({
  onLogout
}) {
  return /*#__PURE__*/React.createElement("header", {
    className: "hdr"
  }, /*#__PURE__*/React.createElement("div", {
    className: "brand"
  }, /*#__PURE__*/React.createElement("img", {
    src: "aon-logo.svg",
    alt: "Aon"
  }), /*#__PURE__*/React.createElement("span", {
    className: "title"
  }, "Claims Portal")), /*#__PURE__*/React.createElement("div", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "actions"
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "magnifying-glass",
    title: "Search"
  }), /*#__PURE__*/React.createElement("span", {
    className: "badge-wrap"
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "bell",
    title: "Notifications"
  }), /*#__PURE__*/React.createElement(Badge, null, "3")), /*#__PURE__*/React.createElement(IconButton, {
    icon: "circle-question",
    title: "Help"
  }), /*#__PURE__*/React.createElement(Avatar, {
    label: "JA",
    size: "sm"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "circle-user",
    title: "Account",
    onClick: onLogout
  })));
}
const NAV = [{
  id: "dashboard",
  label: "Dashboard",
  icon: "table-columns"
}, {
  id: "claims",
  label: "Claims",
  icon: "folder-open"
}, {
  id: "reports",
  label: "Reports",
  icon: "chart-line"
}, {
  id: "intake",
  label: "New claim",
  icon: "circle-plus"
}, {
  id: "settings",
  label: "Settings",
  icon: "gear"
}];
function RailNav({
  current,
  onNavigate
}) {
  return /*#__PURE__*/React.createElement("nav", {
    className: "rail"
  }, /*#__PURE__*/React.createElement("div", {
    className: "group-label"
  }, "Workspace"), NAV.map(item => /*#__PURE__*/React.createElement("div", {
    key: item.id,
    className: `rail-item${current === item.id ? " active" : ""}`,
    onClick: () => onNavigate(item.id)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: item.icon
  }), item.label)));
}
function Hero({
  eyebrow,
  crumbs,
  title,
  sub,
  actions
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "hero"
  }, crumbs && /*#__PURE__*/React.createElement("div", {
    className: "crumbs"
  }, crumbs.map((c, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: c
  }, i > 0 && /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), i < crumbs.length - 1 ? /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => e.preventDefault()
  }, c) : /*#__PURE__*/React.createElement("span", null, c)))), eyebrow && /*#__PURE__*/React.createElement("p", {
    className: "eyebrow"
  }, eyebrow), /*#__PURE__*/React.createElement("div", {
    className: "hero-row"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", null, title), sub && /*#__PURE__*/React.createElement("p", {
    className: "sub"
  }, sub)), actions && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--uui-spacing-xsmall)",
      flex: "none"
    }
  }, actions)));
}
function Login({
  onSignIn
}) {
  const [email, setEmail] = React.useState("broker@aon.com");
  const [pw, setPw] = React.useState("");
  return /*#__PURE__*/React.createElement("div", {
    className: "login"
  }, /*#__PURE__*/React.createElement("div", {
    className: "left"
  }, /*#__PURE__*/React.createElement("img", {
    src: "aon-logo.svg",
    alt: "Aon"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", null, "Decisions made with clarity, claims resolved with confidence."), /*#__PURE__*/React.createElement("p", {
    className: "quote-meta"
  }, "Aon Claims Portal \xB7 Risk Capital & Human Capital")), /*#__PURE__*/React.createElement("p", {
    className: "quote-meta"
  }, "\xA9 2026 Aon plc. All rights reserved.")), /*#__PURE__*/React.createElement("div", {
    className: "right"
  }, /*#__PURE__*/React.createElement("form", {
    className: "form",
    onSubmit: e => {
      e.preventDefault();
      onSignIn();
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "Sign in"), /*#__PURE__*/React.createElement("p", {
    className: "uui-small",
    style: {
      color: "var(--uui-gray-02)",
      marginTop: 0
    }
  }, "Use your Aon single sign-on credentials."), /*#__PURE__*/React.createElement("div", {
    className: "stack",
    style: {
      gap: "var(--uui-spacing-small)",
      marginTop: "var(--uui-spacing-large)"
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Email address"
  }, /*#__PURE__*/React.createElement(Input, {
    type: "email",
    value: email,
    onChange: setEmail,
    placeholder: "name@aon.com"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Password"
  }, /*#__PURE__*/React.createElement(Input, {
    type: "password",
    value: pw,
    onChange: setPw,
    placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"
  })), /*#__PURE__*/React.createElement("a", {
    className: "uui-link uui-small",
    href: "#",
    onClick: e => e.preventDefault()
  }, "Forgot password?"), /*#__PURE__*/React.createElement(Button, {
    variant: "prominent",
    type: "submit",
    style: {
      width: "100%",
      marginTop: 8
    }
  }, "Sign in")))));
}
Object.assign(window, {
  Header,
  RailNav,
  Hero,
  Login,
  NAV
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/claims-portal/shell.jsx", error: String((e && e.message) || e) }); }

})();
