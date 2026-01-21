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

  // If the caller explicitly selected a Semian state, prefer it.
  if (semianState === 'timeout') {
    return 'Request timed out. Please try again.';
  }
  if (semianState === 'failed') {
    return 'Request failed.';
  }

  // Fallback heuristics based on common timeout/failure messages.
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
    // Without explicit state this is the closest.
    return 'Request failed.';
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
    // Some GraphQL servers return non-200 for resolver errors (e.g. Semian simulation).
    // Try to extract the JSON error message for better UX.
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

export async function listNewHires(): Promise<Employee[]> {
  const query = `query ListNewHires { newHires { id firstName lastName residentState location division position } }`;
  const data = await gql<{ newHires: Employee[] }>(query);
  return data.newHires;
}

export async function getNewHire(id: string): Promise<Employee> {
  const query = `query GetNewHire($id: ID!) { newHire(id: $id) { id firstName lastName residentState location division position } }`;
  const data = await gql<{ newHire: Employee }>(query, { id });
  return data.newHire;
}

export type EmployeeInput = Omit<Employee, 'id'>;

export async function createNewHire(input: EmployeeInput, semianState: SemianState): Promise<Employee> {
  const mutation = `mutation CreateNewHire($input: EmployeeInput!, $semianState: SemianState!) {
    createNewHire(input: $input, semianState: $semianState) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ createNewHire: Employee }>(mutation, { input, semianState }, semianState);
  return data.createNewHire;
}

export async function updateNewHire(id: string, input: EmployeeInput, semianState: SemianState): Promise<Employee> {
  const mutation = `mutation UpdateNewHire($id: ID!, $input: EmployeeInput!, $semianState: SemianState!) {
    updateNewHire(id: $id, input: $input, semianState: $semianState) { id firstName lastName residentState location division position }
  }`;
  const data = await gql<{ updateNewHire: Employee }>(mutation, { id, input, semianState }, semianState);
  return data.updateNewHire;
}

export async function deleteNewHire(id: string, semianState: SemianState): Promise<boolean> {
  const mutation = `mutation DeleteNewHire($id: ID!, $semianState: SemianState!) {
    deleteNewHire(id: $id, semianState: $semianState)
  }`;
  const data = await gql<{ deleteNewHire: boolean }>(mutation, { id, semianState }, semianState);
  return data.deleteNewHire;
}
