import { expect, test } from 'vitest';
import { apiSettings, readSettings } from './settings.ts';

const valid = { HOST: '127.0.0.1', PORT: '3000' };

test('reads valid settings and fills in the optional ones', () => {
  expect(readSettings(apiSettings, valid)).toEqual({
    HOST: '127.0.0.1',
    PORT: 3000,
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
