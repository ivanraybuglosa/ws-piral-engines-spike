import * as React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ComponentsState,
  ErrorComponentsState,
  Menu,
  Notifications,
  SwitchErrorInfo,
  MenuItemProps,
} from 'piral';

type DashboardStats = {
  newHiresCount: number;
  rehiresCount: number;
  terminationsCount: number;
};

const GATEWAY_URL = (window as any).__GQL_GATEWAY_URL__ || 'http://localhost:4000/graphql';

async function fetchDashboardStats(): Promise<DashboardStats> {
  const query = `query DashboardStats { dashboardStats { newHiresCount rehiresCount terminationsCount } }`;

  const res = await fetch(GATEWAY_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    throw new Error(`Gateway error: ${res.status}`);
  }

  const json = await res.json();

  if (json.errors?.length) {
    throw new Error(json.errors[0]?.message || 'Unknown GraphQL error');
  }

  return json.data.dashboardStats;
}

const MenuItem: React.FC<MenuItemProps> = ({ children }) => <li className="sidebar-menu-item">{children}</li>;

function Dashboard() {
  const [stats, setStats] = React.useState<DashboardStats | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchDashboardStats()
      .then((s) => {
        if (active) {
          setStats(s);
          setError(null);
        }
      })
      .catch((e) => {
        if (active) {
          setError(String(e?.message || e));
          setStats(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="dashboard-subtitle">HR microfrontends spike</div>
      </div>

      {error && (
        <div className="alert alert-warning" role="alert">
          Could not load stats from gateway ({GATEWAY_URL}): {error}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">New hires</div>
          <div className="stat-value">{stats ? stats.newHiresCount : '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rehires</div>
          <div className="stat-value">{stats ? stats.rehiresCount : '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Terminations</div>
          <div className="stat-value">{stats ? stats.terminationsCount : '—'}</div>
        </div>
      </div>

      <div className="dashboard-hint">
        Use the sidebar to navigate to each microfrontend.
      </div>
    </div>
  );
}

export const errors: Partial<ErrorComponentsState> = {
  not_found: () => (
    <div>
      <p className="error">Could not find the requested page. Are you sure it exists?</p>
      <p>
        Go back <Link to="/">to the dashboard</Link>.
      </p>
    </div>
  ),
};

export const layout: Partial<ComponentsState> = {
  ErrorInfo: (props) => (
    <div>
      <h1>Error</h1>
      <SwitchErrorInfo {...props} />
    </div>
  ),

  DashboardContainer: ({ children }) => (
    <>
      <Dashboard />
      {children}
    </>
  ),

  Layout: ({ children }) => (
    <div className="app-shell">
      <Notifications />

      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link to="/">Piral HR</Link>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <NavLink className="sidebar-link" to="/new_hires/" activeClassName="active">
            New hires
          </NavLink>
          <NavLink className="sidebar-link" to="/rehires/" activeClassName="active">
            Rehires
          </NavLink>
          <NavLink className="sidebar-link" to="/terminations/" activeClassName="active">
            Terminations
          </NavLink>
        </nav>

        <div className="sidebar-divider" />

        <ul className="sidebar-menu">
          <Menu type="general" />
        </ul>
      </aside>

      <main className="main">
        <div className="main-inner">{children}</div>
      </main>
    </div>
  ),

  MenuItem,

  NotificationsHost: ({ children }) => <div className="notifications">{children}</div>,

  NotificationsToast: ({ options, onClose, children }) => (
    <div className={`notification-toast ${options.type}`}>
      <div className="notification-toast-details">
        {options.title && <div className="notification-toast-title">{options.title}</div>}
        <div className="notification-toast-description">{children}</div>
      </div>
      <div className="notification-toast-close" onClick={onClose} />
    </div>
  ),
};
