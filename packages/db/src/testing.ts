import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { connect, type DatabaseConnection } from './connect.ts';
import { migrateDatabase } from './migrate.ts';

const serverUrl = process.env.DATABASE_URL || 'postgres://hns:hns@localhost:5432/hns';

export interface EmptyDatabase {
  url: string;
  drop: () => Promise<void>;
}

export interface TestDatabase extends DatabaseConnection, EmptyDatabase {}

async function runOnServer(statement: string): Promise<void> {
  const client = new Client({ connectionString: serverUrl, connectionTimeoutMillis: 5_000 });
  try {
    await client.connect();
  } catch (cause) {
    throw new Error('Tests could not reach Postgres. Start it with "pnpm db:start".', { cause });
  }
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

export async function createEmptyDatabase(): Promise<EmptyDatabase> {
  const name = `hns_test_${randomUUID().replaceAll('-', '')}`;
  await runOnServer(`create database ${name}`);
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  return {
    url: url.href,
    drop: () => runOnServer(`drop database if exists ${name} with (force)`),
  };
}

export async function createTestDatabase(): Promise<TestDatabase> {
  const { url, drop } = await createEmptyDatabase();
  try {
    await migrateDatabase(url);
  } catch (error) {
    await drop();
    throw error;
  }
  const connection = connect({ url, onConnectionError: () => {} });
  return {
    ...connection,
    url,
    drop: async () => {
      await connection.close();
      await drop();
    },
  };
}
