import * as React from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { createTermination } from '../api';
import { EmployeeForm } from '../components/EmployeeForm';
import { PageTitle } from '../components/ui';

export function NewPage() {
  const navigate = useNavigate();

  return (
    <>
      <PageTitle title="Create termination" subtitle="Terminations" right={<Link to="/">Back</Link>} />
      <EmployeeForm
        submitLabel="Create"
        onSubmit={async (input, semianState) => {
          const created = await createTermination(input, semianState);
          await navigate({ to: '/$id', params: { id: created.id } });
        }}
      />
    </>
  );
}

