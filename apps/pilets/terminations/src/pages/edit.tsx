import * as React from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { getTermination, updateTermination, type Employee } from '../api';
import { EmployeeForm } from '../components/EmployeeForm';
import { Card, PageTitle } from '../components/ui';

export function EditPage({ id }: { id: string }) {
  const navigate = useNavigate();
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
        title="Edit termination"
        subtitle="Terminations"
        right={
          <Link to="/$id" params={{ id }}>
            Back
          </Link>
        }
      />
      {error && (
        <div style={{ marginBottom: 12, color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 10 }}>{error}</div>
      )}
      {!row ? (
        <Card>Loading…</Card>
      ) : (
        <EmployeeForm
          initial={row}
          submitLabel="Save"
          onSubmit={async (input, semianState) => {
            await updateTermination(id, input, semianState);
            await navigate({ to: '/$id', params: { id } });
          }}
        />
      )}
    </>
  );
}

