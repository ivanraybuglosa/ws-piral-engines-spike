import * as React from 'react';
import { Link } from '@tanstack/react-router';
import { deleteTermination, listTerminations, type Employee, type SemianState } from '../api';
import { Card, PageTitle } from '../components/ui';

export function IndexPage() {
  const [rows, setRows] = React.useState<Employee[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await listTerminations();
      setRows(data);
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    refresh();
  }, []);

  async function handleDelete(id: string) {
    const semianState = (prompt('Semian state for delete? (ok/timeout/failed)', 'ok') || 'ok') as SemianState;
    try {
      await deleteTermination(id, semianState);
      await refresh();
    } catch (e: any) {
      setError(String(e?.message || e));
    }
  }

  return (
    <>
      <PageTitle
        title="Terminations"
        subtitle="Terminations"
        right={
          <Link
            to="/new"
            style={{ textDecoration: 'none', background: '#111827', color: '#fff', padding: '10px 12px', borderRadius: 10 }}>
            Create
          </Link>
        }
      />

      {error && (
        <div style={{ marginBottom: 12, color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 10 }}>{error}</div>
      )}

      <Card>
        {loading ? (
          <div>Loading…</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ padding: 10 }}>Name</th>
                  <th style={{ padding: 10 }}>Resident state</th>
                  <th style={{ padding: 10 }}>Location</th>
                  <th style={{ padding: 10 }}>Division</th>
                  <th style={{ padding: 10 }}>Position</th>
                  <th style={{ padding: 10 }} />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: 10 }}>
                      <Link to="/$id" params={{ id: r.id }} style={{ textDecoration: 'none' }}>
                        {r.firstName} {r.lastName}
                      </Link>
                    </td>
                    <td style={{ padding: 10 }}>{r.residentState}</td>
                    <td style={{ padding: 10 }}>{r.location}</td>
                    <td style={{ padding: 10 }}>{r.division}</td>
                    <td style={{ padding: 10 }}>{r.position}</td>
                    <td style={{ padding: 10, whiteSpace: 'nowrap' }}>
                      <Link to="/$id/edit" params={{ id: r.id }} style={{ marginRight: 10 }}>
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(r.id)}
                        style={{ border: 'none', background: 'transparent', color: '#b91c1c', cursor: 'pointer' }}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={6} style={{ padding: 10, color: '#6b7280' }}>
                      No rows yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

