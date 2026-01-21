import * as React from 'react';

export function SsrShell({ path }: { path: string }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <a href="/">Piral HR</a>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <a className="sidebar-link" href="/new_hires/">
            New hires
          </a>
          <a className="sidebar-link" href="/rehires/">
            Rehires
          </a>
          <a className="sidebar-link" href="/terminations/">
            Terminations
          </a>
        </nav>

        <div className="sidebar-divider" />

        <ul className="sidebar-menu" />
      </aside>

      <main className="main">
        <div className="main-inner">
          <div style={{ padding: 12 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Loading…</div>
            <div style={{ color: '#6b7280' }}>
              Server-rendered shell (SSR). The microfrontends will load after JavaScript hydrates.
            </div>
            <div style={{ marginTop: 10, color: '#6b7280' }}>
              Path: <code>{path}</code>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

