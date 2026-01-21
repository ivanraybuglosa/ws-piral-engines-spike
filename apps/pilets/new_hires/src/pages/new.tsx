import * as React from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { createNewHire } from '../api';
import { EmployeeForm } from '../components/EmployeeForm';
import { PageTitle } from '../components/ui';

export function NewPage() {
  const navigate = useNavigate();

  return (
    <>
      <PageTitle title="Create new hire" subtitle="New hires" right={<Link to="/">Back</Link>} />
      <EmployeeForm
        submitLabel="Create"
        onSubmit={async (input, semianState) => {
          const created = await createNewHire(input, semianState);
          await navigate({ to: '/$id', params: { id: created.id } });
        }}
      />
    </>
  );
}

