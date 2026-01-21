import * as React from 'react';
import { Link } from '@tanstack/react-router';
import { getTermination, type Employee } from '../api';
import { Card, FieldLabel, PageTitle } from '../components/ui';

export function ShowPage({ id }: { id: string }) {
  const [row, setRow] = React.useState<Employee | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    getTermination(id)
      .then((r) => {
        if (active) {
          setRow(r);
          setError(null);
        }
      })
      .catch((e) => {
        if (active) {
          setError(String((e as any)?.message || e));
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <>
      <PageTitle
        title="Termination"
        subtitle="Terminations"
        right={
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/">Back</Link>
            <Link to="/$id/edit" params={{ id }}>
              Edit
            </Link>
          </div>
        }
      />

      {error && (
        <div style={{ marginBottom: 12, color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 10 }}>{error}</div>
      )}

      <Card>
        {!row ? (
          <div>Loading…</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <FieldLabel>First name</FieldLabel>
              <div>{row.firstName}</div>
            </div>
            <div>
              <FieldLabel>Last name</FieldLabel>
              <div>{row.lastName}</div>
            </div>
            <div>
              <FieldLabel>Resident state</FieldLabel>
              <div>{row.residentState}</div>
            </div>
            <div>
              <FieldLabel>Location</FieldLabel>
              <div>{row.location}</div>
            </div>
            <div>
              <FieldLabel>Division</FieldLabel>
              <div>{row.division}</div>
            </div>
            <div>
              <FieldLabel>Position</FieldLabel>
              <div>{row.position}</div>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}

