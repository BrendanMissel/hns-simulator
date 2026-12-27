import { sql } from 'drizzle-orm';
import { date, pgTable, timestamp } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { connect } from './connect.ts';
import { createTestDatabase, type TestDatabase } from './testing.ts';

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(() => database.drop());

test('answers a ping', async () => {
  await expect(database.ping()).resolves.toBeUndefined();
});

test('fails a ping when nothing is listening', async () => {
  const connection = connect({
    url: 'postgres://hns:hns@127.0.0.1:1/hns',
    onConnectionError: () => {},
  });
  await expect(connection.ping()).rejects.toThrow('ECONNREFUSED');
  await connection.close();
});

test('limits how long a statement can run', async () => {
  const { rows } = await database.db.execute(sql`show statement_timeout`);
  expect(rows).toEqual([{ statement_timeout: '30s' }]);
});

test('survives losing its connection in the middle of a transaction', async () => {
  const errors: Error[] = [];
  const connection = connect({
    url: database.url,
    onConnectionError: (error) => errors.push(error),
  });
  await expect(
    connection.db.transaction(async (tx) => {
      const { rows } = await tx.execute(sql`select pg_backend_pid() as pid`);
      await database.db.execute(sql`select pg_terminate_backend(${rows[0]?.pid})`);
      await expect.poll(() => errors).not.toHaveLength(0);
      await tx.execute(sql`select 1`);
    }),
  ).rejects.toThrow();
  await expect(connection.ping()).resolves.toBeUndefined();
  await connection.close();
});

test('keeps the instant of a departure and the service date it belongs to', async () => {
  const departures = pgTable('departures', {
    serviceDate: date('service_date').notNull(),
    departsAt: timestamp('departs_at', { withTimezone: true }).notNull(),
  });
  await database.db.execute(
    sql`create table departures (service_date date not null, departs_at timestamptz not null)`,
  );
  const pastMidnight = {
    serviceDate: '2026-12-27',
    departsAt: new Date('2026-12-28T01:15:00-06:00'),
  };
  await database.db.insert(departures).values(pastMidnight);
  expect(await database.db.select().from(departures)).toEqual([pastMidnight]);
});

test('gives each caller its own database', async () => {
  const other = await createTestDatabase();
  try {
    await other.db.execute(sql`create table only_here (id int)`);
    const { rows } = await database.db.execute(sql`select to_regclass('only_here') as found`);
    expect(rows).toEqual([{ found: null }]);
  } finally {
    await other.drop();
  }
});
