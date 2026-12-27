import { Client } from 'pg';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { migrateDatabase, migrationsFolder } from './migrate.ts';
import { createEmptyDatabase } from './testing.ts';

let database: Awaited<ReturnType<typeof createEmptyDatabase>>;
let folder: string;

beforeEach(async () => {
  database = await createEmptyDatabase();
  folder = await mkdtemp(join(tmpdir(), 'hns-migrations-'));
});

afterEach(async () => {
  await database.drop();
  await rm(folder, { recursive: true });
});

async function query(text: string): Promise<unknown[]> {
  const client = new Client({ connectionString: database.url });
  await client.connect();
  try {
    return (await client.query<Record<string, unknown>>(text)).rows;
  } finally {
    await client.end();
  }
}

async function writeMigrations(...statements: string[]): Promise<void> {
  await mkdir(join(folder, 'meta'), { recursive: true });
  const entries = statements.map((_, idx) => ({
    idx,
    version: '7',
    when: idx + 1,
    tag: `000${idx}_test`,
    breakpoints: true,
  }));
  await writeFile(
    join(folder, 'meta/_journal.json'),
    JSON.stringify({ version: '7', dialect: 'postgresql', entries }),
  );
  await Promise.all(
    statements.map((statement, idx) => writeFile(join(folder, `000${idx}_test.sql`), statement)),
  );
}

const history = () => query('select id, hash, created_at from drizzle.__drizzle_migrations');

test('the committed migrations run on an empty database, and again without changes', async () => {
  await migrateDatabase(database.url);
  const first = await history();
  await migrateDatabase(database.url);
  expect(await history()).toEqual(first);
});

test('runs each migration once, and only new ones later', async () => {
  const create = 'create table visits (id int); insert into visits values (1);';
  await writeMigrations(create);
  await migrateDatabase(database.url, folder);
  await migrateDatabase(database.url, folder);
  expect(await query('select * from visits')).toEqual([{ id: 1 }]);
  expect(await history()).toHaveLength(1);

  await writeMigrations(create, 'insert into visits values (2);');
  await migrateDatabase(database.url, folder);
  expect(await query('select * from visits order by id')).toEqual([{ id: 1 }, { id: 2 }]);
  expect(await history()).toHaveLength(2);
});

test('leaves nothing behind when a migration fails', async () => {
  await writeMigrations('create table visits (id int);', 'insert into missing values (1);');
  await expect(migrateDatabase(database.url, folder)).rejects.toThrow();
  expect(await query("select to_regclass('visits') as visits")).toEqual([{ visits: null }]);
  expect(await history()).toEqual([]);
});

test('rejects when the connection is lost during a migration', async () => {
  await writeMigrations('select pg_terminate_backend(pg_backend_pid());');
  await expect(migrateDatabase(database.url, folder)).rejects.toThrow();
});

test('the committed migrations are in time order, or Drizzle would skip some', async () => {
  const journal = JSON.parse(
    await readFile(join(migrationsFolder, 'meta/_journal.json'), 'utf8'),
  ) as { entries: { when: number }[] };
  const times = journal.entries.map((entry) => entry.when);
  expect(times).toEqual([...new Set(times)].sort((a, b) => a - b));
});

test('every time column in the committed migrations has a time zone', async () => {
  await migrateDatabase(database.url);
  const columns = await query(`
    select table_name, column_name from information_schema.columns
    where data_type = 'timestamp without time zone'
      and table_schema not in ('pg_catalog', 'information_schema')
  `);
  expect(columns).toEqual([]);
});
