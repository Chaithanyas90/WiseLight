/* Claims Portal UI kit — app controller. Login → shell with switchable screens. */

function App() {
  const [authed, setAuthed] = React.useState(false);
  const [screen, setScreen] = React.useState("dashboard");

  if (!authed) return <Login onSignIn={() => setAuthed(true)} />;

  const screens = {
    dashboard: <DashboardScreen onNavigate={setScreen} />,
    claims: <ClaimsScreen onNavigate={setScreen} />,
    reports: <ReportsScreen />,
    intake: <IntakeScreen onNavigate={setScreen} />,
    settings: <SettingsScreen />,
  };

  return (
    <div className="app">
      <Header onLogout={() => setAuthed(false)} />
      <div className="app-body">
        <RailNav current={screen} onNavigate={setScreen} />
        <div className="page-scroll" key={screen}>
          {screens[screen]}
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
