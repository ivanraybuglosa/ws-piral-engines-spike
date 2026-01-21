import { createYoga, createSchema } from 'graphql-yoga';
import { createServer } from 'node:http';
import { GraphQLError } from 'graphql';

const PORT = Number(process.env.PORT || 4000);
const RAILS_BASE_URL = process.env.RAILS_BASE_URL || 'http://localhost:3000';

type SemianState = 'ok' | 'timeout' | 'failed';
type VerifyMode = 'in_process' | 'http';

type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  residentState: string;
  location: string;
  division: string;
  position: string;
};

type EmployeeInput = Omit<Employee, 'id'>;

type DropdownOptions = {
  residentStates: string[];
  locations: string[];
  divisions: string[];
  positions: string[];
};

type DashboardStats = {
  newHiresCount: number;
  rehiresCount: number;
  terminationsCount: number;
};

const dropdownOptions: DropdownOptions = {
  residentStates: ['CA', 'NY', 'TX', 'WA', 'FL'],
  locations: ['SF', 'NYC', 'Austin', 'Seattle', 'Remote'],
  divisions: ['Engineering', 'HR', 'Finance', 'Operations'],
  positions: ['Manager', 'Engineer', 'Analyst', 'Coordinator'],
};

async function railsJson<T>(path: string, init?: RequestInit, semianState?: SemianState): Promise<T> {
  const url = `${RAILS_BASE_URL}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      'content-type': 'application/json',
      ...(semianState ? { 'x-semian-state': semianState } : {}),
    },
  });

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = body?.error || body?.message || `Rails error ${res.status}`;
    throw new GraphQLError(message, {
      extensions: {
        code: 'RAILS_ERROR',
        http: { status: res.status },
      },
    });
  }

  return body as T;
}

const typeDefs = /* GraphQL */ `
  enum SemianState {
    ok
    timeout
    failed
  }

  enum VerifyMode {
    in_process
    http
  }

  type Employee {
    id: ID!
    firstName: String!
    lastName: String!
    residentState: String!
    location: String!
    division: String!
    position: String!
  }

  input EmployeeInput {
    firstName: String!
    lastName: String!
    residentState: String!
    location: String!
    division: String!
    position: String!
  }

  type DropdownOptions {
    residentStates: [String!]!
    locations: [String!]!
    divisions: [String!]!
    positions: [String!]!
  }

  type DashboardStats {
    newHiresCount: Int!
    rehiresCount: Int!
    terminationsCount: Int!
  }

  type Query {
    dropdownOptions: DropdownOptions!
    dashboardStats: DashboardStats!

    newHires: [Employee!]!
    newHire(id: ID!): Employee!

    rehires: [Employee!]!
    rehire(id: ID!): Employee!

    terminations: [Employee!]!
    termination(id: ID!): Employee!
  }

  type Mutation {
    createNewHire(input: EmployeeInput!, semianState: SemianState!): Employee!
    updateNewHire(id: ID!, input: EmployeeInput!, semianState: SemianState!): Employee!
    deleteNewHire(id: ID!, semianState: SemianState!): Boolean!

    createRehire(input: EmployeeInput!, semianState: SemianState!, verifyMode: VerifyMode = in_process): Employee!
    updateRehire(id: ID!, input: EmployeeInput!, semianState: SemianState!): Employee!
    deleteRehire(id: ID!, semianState: SemianState!): Boolean!

    createTermination(input: EmployeeInput!, semianState: SemianState!): Employee!
    updateTermination(id: ID!, input: EmployeeInput!, semianState: SemianState!): Employee!
    deleteTermination(id: ID!, semianState: SemianState!): Boolean!
  }
`;

const schema = createSchema({
  typeDefs,
  resolvers: {
    SemianState: {
      ok: 'ok',
      timeout: 'timeout',
      failed: 'failed',
    },
    VerifyMode: {
      in_process: 'in_process',
      http: 'http',
    },

    Query: {
      dropdownOptions: () => dropdownOptions,

      dashboardStats: async (): Promise<DashboardStats> => {
        const [newHires, rehires, terminations] = await Promise.all([
          railsJson<Employee[]>('/new_hires'),
          railsJson<Employee[]>('/rehires'),
          railsJson<Employee[]>('/terminations'),
        ]);
        return {
          newHiresCount: newHires.length,
          rehiresCount: rehires.length,
          terminationsCount: terminations.length,
        };
      },

      newHires: () => railsJson<Employee[]>('/new_hires'),
      newHire: (_: unknown, args: { id: string }) => railsJson<Employee>(`/new_hires/${args.id}`),

      rehires: () => railsJson<Employee[]>('/rehires'),
      rehire: (_: unknown, args: { id: string }) => railsJson<Employee>(`/rehires/${args.id}`),

      terminations: () => railsJson<Employee[]>('/terminations'),
      termination: (_: unknown, args: { id: string }) => railsJson<Employee>(`/terminations/${args.id}`),
    },

    Mutation: {
      createNewHire: (_: unknown, args: { input: EmployeeInput; semianState: SemianState }) =>
        railsJson<Employee>('/new_hires', { method: 'POST', body: JSON.stringify(args.input) }, args.semianState),
      updateNewHire: (_: unknown, args: { id: string; input: EmployeeInput; semianState: SemianState }) =>
        railsJson<Employee>(`/new_hires/${args.id}`, { method: 'PATCH', body: JSON.stringify(args.input) }, args.semianState),
      deleteNewHire: async (_: unknown, args: { id: string; semianState: SemianState }) => {
        await railsJson<void>(`/new_hires/${args.id}`, { method: 'DELETE' }, args.semianState);
        return true;
      },

      createRehire: (_: unknown, args: { input: EmployeeInput; semianState: SemianState; verifyMode?: VerifyMode }) =>
        railsJson<Employee>(
          '/rehires',
          {
            method: 'POST',
            body: JSON.stringify(args.input),
            headers: { 'x-verify-mode': args.verifyMode ?? 'in_process' },
          },
          args.semianState,
        ),
      updateRehire: (_: unknown, args: { id: string; input: EmployeeInput; semianState: SemianState }) =>
        railsJson<Employee>(`/rehires/${args.id}`, { method: 'PATCH', body: JSON.stringify(args.input) }, args.semianState),
      deleteRehire: async (_: unknown, args: { id: string; semianState: SemianState }) => {
        await railsJson<void>(`/rehires/${args.id}`, { method: 'DELETE' }, args.semianState);
        return true;
      },

      createTermination: (_: unknown, args: { input: EmployeeInput; semianState: SemianState }) =>
        railsJson<Employee>('/terminations', { method: 'POST', body: JSON.stringify(args.input) }, args.semianState),
      updateTermination: (_: unknown, args: { id: string; input: EmployeeInput; semianState: SemianState }) =>
        railsJson<Employee>(`/terminations/${args.id}`, { method: 'PATCH', body: JSON.stringify(args.input) }, args.semianState),
      deleteTermination: async (_: unknown, args: { id: string; semianState: SemianState }) => {
        await railsJson<void>(`/terminations/${args.id}`, { method: 'DELETE' }, args.semianState);
        return true;
      },
    },
  },
});

const yoga = createYoga({
  schema,
  graphiql: true,
});

const server = createServer(yoga);
server.listen(PORT, () => {
  console.log(`[gateway] GraphQL listening on http://localhost:${PORT}/graphql`);
  console.log(`[gateway] Rails base URL: ${RAILS_BASE_URL}`);
});
