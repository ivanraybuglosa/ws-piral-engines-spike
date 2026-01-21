export type SemianState = 'ok' | 'timeout' | 'failed';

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
    return 'Request failed.';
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
    return 'Request failed.';
  }

  if (m.includes('employee not found in new hires')) {
    return 'Employee not found in New Hires. Create a new hire first.';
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

export async function listTerminations(): Promise<Employee[]> {
  const query = `query ListTerminations { terminations { id firstName lastName residentState location division position } }`;
  const data = await gql<{ terminations: Employee[] }>(query);
  return data.terminations;
}

export async function getTermination(id: string): Promise<Employee> {
  const query = `query GetTermination($id: ID!) { termination(id: $id) { id firstName lastName residentState location division position } }`;
  const data = await gql<{ termination: Employee }>(query, { id });
  return data.termination;
}

export type EmployeeInput = Omit<Employee, 'id'>;

export async function createTermination(input: EmployeeInput, semianState: SemianState): Promise<Employee> {
  const mutation = `mutation CreateTermination($input: EmployeeInput!, $semianState: SemianState!) {
    createTermination(input: $input, semianState: $semianState) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ createTermination: Employee }>(mutation, { input, semianState }, semianState);
  return data.createTermination;
}

export async function updateTermination(id: string, input: EmployeeInput, semianState: SemianState): Promise<Employee> {
  const mutation = `mutation UpdateTermination($id: ID!, $input: EmployeeInput!, $semianState: SemianState!) {
    updateTermination(id: $id, input: $input, semianState: $semianState) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ updateTermination: Employee }>(mutation, { id, input, semianState }, semianState);
  return data.updateTermination;
}

export async function deleteTermination(id: string, semianState: SemianState): Promise<boolean> {
  const mutation = `mutation DeleteTermination($id: ID!, $semianState: SemianState!) {
    deleteTermination(id: $id, semianState: $semianState)
  }`;
  const data = await gql<{ deleteTermination: boolean }>(mutation, { id, semianState }, semianState);
  return data.deleteTermination;
}
