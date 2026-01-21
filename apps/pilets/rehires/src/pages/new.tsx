import * as React from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { createRehire } from '../api';
import { EmployeeForm } from '../components/EmployeeForm';
import { PageTitle } from '../components/ui';

export function NewPage() {
  const navigate = useNavigate();

  return (
    <>
      <PageTitle title="Create rehire" subtitle="Rehires" right={<Link to="/">Back</Link>} />
      <EmployeeForm
        submitLabel="Create"
        onSubmit={async (input, semianState, verifyMode) => {
          const created = await createRehire(input, semianState, verifyMode);
          await navigate({ to: '/$id', params: { id: created.id } });
        }}
      />
    </>
  );
}

