export type SemianState = 'ok' | 'timeout' | 'failed';
export type VerifyMode = 'in_process' | 'http';

export type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  residentState: string;
  location: string;
  division: string;
  position: string;
};

export type DropdownOptions = {
  residentStates: string[];
  locations: string[];
  divisions: string[];
  positions: string[];
};

const GATEWAY_URL = (window as any).__GQL_GATEWAY_URL__ || 'http://localhost:4000/graphql';

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string }>;
};

function humanizeSemianError(message: string, semianState?: SemianState): string {
  const m = (message || '').toLowerCase();

  if (semianState === 'timeout') {
    return 'Request timed out. Please try again.';
  }
  if (semianState === 'failed') {
    return 'Request failed. Please try again.';
  }

  if (
    m.includes('timeout') ||
    m.includes('timed out') ||
    m.includes('execution expired') ||
    m.includes('net::readtimeout') ||
    m.includes('net::opentimeout')
  ) {
    return 'Request timed out. Please try again.';
  }

  if (m.includes('semian_probe_failed')) {
    return 'Request failed. Please try again.';
  }

  if (m.includes('employee not found in new hires')) {
    return 'Employee not found in New Hires. Create a new hire first.';
  }
  if (m.includes('employee not found in terminations')) {
    return 'Employee not found in Terminations. Terminate employee first.';
  }
  if (m.includes('verification unavailable')) {
    return 'Verification unavailable. Please try again.';
  }

  return message;
}

async function gql<T>(query: string, variables?: Record<string, any>, semianState?: SemianState): Promise<T> {
  const effectiveSemianState = (semianState ?? (variables as any)?.semianState) as SemianState | undefined;
  const res = await fetch(GATEWAY_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    let raw = `GraphQL gateway error: ${res.status}`;
    try {
      const json = (await res.json()) as GraphQLResponse<unknown>;
      if (json.errors?.length) {
        raw = json.errors[0]?.message || raw;
      }
    } catch {
      // ignore
    }
    throw new Error(humanizeSemianError(raw, effectiveSemianState));
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors?.length) {
    const raw = json.errors[0]?.message || 'Unknown GraphQL error';
    throw new Error(humanizeSemianError(raw, effectiveSemianState));
  }
  if (!json.data) {
    throw new Error('Missing GraphQL data');
  }
  return json.data;
}

export async function fetchOptions(): Promise<DropdownOptions> {
  const query = `query Options { dropdownOptions { residentStates locations divisions positions } }`;
  const data = await gql<{ dropdownOptions: DropdownOptions }>(query);
  return data.dropdownOptions;
}

export async function listRehires(): Promise<Employee[]> {
  const query = `query ListRehires { rehires { id firstName lastName residentState location division position } }`;
  const data = await gql<{ rehires: Employee[] }>(query);
  return data.rehires;
}

export async function getRehire(id: string): Promise<Employee> {
  const query = `query GetRehire($id: ID!) { rehire(id: $id) { id firstName lastName residentState location division position } }`;
  const data = await gql<{ rehire: Employee }>(query, { id });
  return data.rehire;
}

export type EmployeeInput = Omit<Employee, 'id'>;

export async function createRehire(
  input: EmployeeInput,
  semianState: SemianState,
  verifyMode: VerifyMode = 'in_process',
): Promise<Employee> {
  const mutation = `mutation CreateRehire($input: EmployeeInput!, $semianState: SemianState!, $verifyMode: VerifyMode!) {
    createRehire(input: $input, semianState: $semianState, verifyMode: $verifyMode) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ createRehire: Employee }>(mutation, { input, semianState, verifyMode }, semianState);
  return data.createRehire;
}

export async function updateRehire(id: string, input: EmployeeInput, semianState: SemianState): Promise<Employee> {
  const mutation = `mutation UpdateRehire($id: ID!, $input: EmployeeInput!, $semianState: SemianState!) {
    updateRehire(id: $id, input: $input, semianState: $semianState) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ updateRehire: Employee }>(mutation, { id, input, semianState }, semianState);
  return data.updateRehire;
}

export async function deleteRehire(id: string, semianState: SemianState): Promise<boolean> {
  const mutation = `mutation DeleteRehire($id: ID!, $semianState: SemianState!) {
    deleteRehire(id: $id, semianState: $semianState)
  }`;
  const data = await gql<{ deleteRehire: boolean }>(mutation, { id, semianState }, semianState);
  return data.deleteRehire;
}
