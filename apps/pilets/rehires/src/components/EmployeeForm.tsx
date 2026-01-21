import * as React from 'react';
import { fetchOptions, type DropdownOptions, type EmployeeInput, type SemianState, type VerifyMode } from '../api';
import { Button, Card, FieldLabel, Select, TextInput } from './ui';

function useOptions() {
  const [opts, setOpts] = React.useState<DropdownOptions | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchOptions()
      .then((o) => {
        if (active) {
          setOpts(o);
          setError(null);
        }
      })
      .catch((e) => {
        if (active) {
          setError(String(e?.message || e));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { opts, error };
}

export function EmployeeForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<EmployeeInput>;
  submitLabel: string;
  onSubmit: (input: EmployeeInput, semianState: SemianState, verifyMode: VerifyMode) => Promise<void>;
}) {
  const { opts, error: optsError } = useOptions();
  const [firstName, setFirstName] = React.useState(initial?.firstName || '');
  const [lastName, setLastName] = React.useState(initial?.lastName || '');
  const [residentState, setResidentState] = React.useState(initial?.residentState || '');
  const [location, setLocation] = React.useState(initial?.location || '');
  const [division, setDivision] = React.useState(initial?.division || '');
  const [position, setPosition] = React.useState(initial?.position || '');
  const [semianState, setSemianState] = React.useState<SemianState>('ok');
  const [verifyMode, setVerifyMode] = React.useState<VerifyMode>('in_process');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (opts) {
      setResidentState((v) => v || opts.residentStates[0] || '');
      setLocation((v) => v || opts.locations[0] || '');
      setDivision((v) => v || opts.divisions[0] || '');
      setPosition((v) => v || opts.positions[0] || '');
    }
  }, [opts]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ firstName, lastName, residentState, location, division, position }, semianState, verifyMode);
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      {optsError && (
        <div style={{ marginBottom: 12, color: '#92400e', background: '#fffbeb', padding: 10, borderRadius: 10 }}>
          Could not load dropdown options: {optsError}
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 12, color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 10 }}>{error}</div>
      )}
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <FieldLabel>First name</FieldLabel>
            <TextInput value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Last name</FieldLabel>
            <TextInput value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Resident state</FieldLabel>
            <Select value={residentState} onChange={(e) => setResidentState(e.target.value)} required>
              {(opts?.residentStates || []).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Location</FieldLabel>
            <Select value={location} onChange={(e) => setLocation(e.target.value)} required>
              {(opts?.locations || []).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Division</FieldLabel>
            <Select value={division} onChange={(e) => setDivision(e.target.value)} required>
              {(opts?.divisions || []).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Position</FieldLabel>
            <Select value={position} onChange={(e) => setPosition(e.target.value)} required>
              {(opts?.positions || []).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <FieldLabel>Semian state (before submit)</FieldLabel>
            <Select value={semianState} onChange={(e) => setSemianState(e.target.value as SemianState)} required>
              <option value="ok">ok</option>
              <option value="timeout">timeout</option>
              <option value="failed">failed</option>
            </Select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <FieldLabel>New Hires validation mode</FieldLabel>
            <Select value={verifyMode} onChange={(e) => setVerifyMode(e.target.value as VerifyMode)} required>
              <option value="in_process">In-process (Ruby call)</option>
              <option value="http">HTTP (call /new_hires/exists)</option>
            </Select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

