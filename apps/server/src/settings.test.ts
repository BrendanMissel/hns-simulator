import { expect, test } from 'vitest';
import { apiSettings, readSettings } from './settings.ts';

const valid = { HOST: '127.0.0.1', PORT: '3000', DATABASE_URL: 'postgres://db/hns' };

test('reads valid settings and fills in the optional ones', () => {
  expect(readSettings(apiSettings, valid)).toEqual({
    HOST: '127.0.0.1',
    PORT: 3000,
    DATABASE_URL: 'postgres://db/hns',
    LOG_LEVEL: 'info',
  });
});

test('names every missing setting', () => {
  expect(() => readSettings(apiSettings, {})).toThrow(/HOST: missing\n.*PORT: missing/);
});

test('treats an empty setting as missing', () => {
  expect(() => readSettings(apiSettings, { ...valid, PORT: '' })).toThrow('PORT: missing');
});

test('names a wrong setting without repeating its value', () => {
  const read = () => readSettings(apiSettings, { ...valid, PORT: 'hunter2' });
  expect(read).toThrow('PORT: must be a whole number');
  expect(read).not.toThrow('hunter2');
});

test.each(['mysql://user:hunter2@db/hns', 'hunter2'])(
  'refuses a database address that is not Postgres: %s',
  (DATABASE_URL) => {
    const read = () => readSettings(apiSettings, { ...valid, DATABASE_URL });
    expect(read).toThrow('DATABASE_URL: must look like postgres://');
    expect(read).not.toThrow('hunter2');
  },
);
