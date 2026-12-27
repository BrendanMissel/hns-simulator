import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type QueryConfig } from 'pg';

const poolLimits = {
  max: 10,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  statement_timeout: 30_000,
  query_timeout: 35_000,
  idle_in_transaction_session_timeout: 30_000,
};

const pingQuery: QueryConfig & { query_timeout: number } = {
  text: 'select 1',
  query_timeout: 2_000,
};

export type Database = NodePgDatabase;

export interface DatabaseConnection {
  db: Database;
  ping: () => Promise<void>;
  close: () => Promise<void>;
}

export interface ConnectOptions {
  url: string;
  onConnectionError: (error: Error) => void;
}

export function connect({ url, onConnectionError }: ConnectOptions): DatabaseConnection {
  const pool = new Pool({ connectionString: url, ...poolLimits });
  pool.on('connect', (client) => client.on('error', onConnectionError));
  pool.on('error', () => {});
  return {
    db: drizzle({ client: pool }),
    ping: async () => {
      await pool.query(pingQuery);
    },
    close: () => pool.end(),
  };
}
