import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

function run(env: Record<string, string>) {
  const entry = fileURLToPath(new URL('./api.ts', import.meta.url));
  const child = spawn(process.execPath, ['--conditions=hns-source', entry], { env });
  const output = { stdout: '', stderr: '' };
  child.stdout.on('data', (data: Buffer) => (output.stdout += data.toString()));
  child.stderr.on('data', (data: Buffer) => (output.stderr += data.toString()));
  return { child, output, closed: once(child, 'close') };
}

test('refuses to start without a required setting, and names it', async () => {
  const { output, closed } = run({ HOST: '127.0.0.1' });
  expect(await closed).toEqual([1, null]);
  expect(output.stderr).toContain('PORT: missing');
  expect(output.stderr).not.toContain('HOST');
});

test('starts, answers, and stops cleanly on SIGTERM', async () => {
  const { child, output, closed } = run({ HOST: '127.0.0.1', PORT: '0' });
  try {
    await expect.poll(() => output.stdout, { timeout: 4000 }).toContain('listening');
    const address = /http:\/\/127\.0\.0\.1:\d+/.exec(output.stdout)?.[0];
    expect((await fetch(`${address}/api/health`)).status).toBe(200);
    child.kill('SIGTERM');
    expect(await closed).toEqual([0, null]);
    expect(output.stdout).toContain('"msg":"stopped"');
  } finally {
    child.kill('SIGKILL');
  }
});
