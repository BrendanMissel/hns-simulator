import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, test } from 'vitest';
import { z } from 'zod';
import { buildApp, type App, type AppOptions } from './app.ts';
import { createLogger } from './logger.ts';

let app: App;
let logs: string;

function start(options: Omit<AppOptions, 'logger'> = {}): App {
  logs = '';
  const logger = createLogger('trace', { write: (line) => void (logs += line) });
  app = buildApp({ logger, ...options });
  return app;
}

afterEach(() => app.close());

const place = z.object({ lat: z.number(), stop: z.string() });

test('reports health', async () => {
  const response = await start().inject('/api/health');
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });
});

test('is ready when every check passes', async () => {
  const response = await start({
    readinessChecks: { database: () => Promise.resolve() },
  }).inject('/api/ready');
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ready' });
});

test('is not ready when a check fails, but is still healthy', async () => {
  start({ readinessChecks: { database: () => Promise.reject(new Error('secret-host is down')) } });
  const response = await app.inject('/api/ready');
  expect(response.statusCode).toBe(503);
  expect(response.json()).toEqual({
    error: { code: 'not_ready', message: 'Not available: database' },
  });
  expect(logs).toContain('readiness check failed');
  expect((await app.inject('/api/health')).statusCode).toBe(200);
});

test('does not log health checks that pass', async () => {
  start();
  await app.inject('/api/health');
  await app.inject('/api/ready');
  expect(logs).toBe('');
});

test('answers 404 for an unknown route', async () => {
  const response = await start().inject('/api/nothing-here');
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({
    error: { code: 'not_found', message: 'There is nothing at this address' },
  });
});

test('says which field of a bad request is wrong', async () => {
  start().post('/api/place', { schema: { body: place } }, () => 'unused');
  const response = await app.inject({
    method: 'POST',
    url: '/api/place',
    payload: { lat: 'north', stop: 'A' },
  });
  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({
    error: { code: 'bad_request', message: expect.stringMatching(/^body\.lat: /) as string },
  });
});

test.each([
  ['malformed JSON', '/api/place', 'application/json', '{"lat":', 400, 'bad_request'],
  ['a malformed URL', '/api/%zz', 'application/json', '{}', 400, 'bad_request'],
  ['an unknown body type', '/api/place', 'text/csv', 'a,b', 415, 'unsupported_media_type'],
  [
    'a huge body',
    '/api/place',
    'application/json',
    JSON.stringify('x'.repeat(2 ** 20)),
    413,
    'body_too_large',
  ],
  ['a long parameter', `/api/near/${'x'.repeat(101)}`, 'text/plain', '', 414, 'url_too_long'],
])('uses the one error format for %s', async (_name, url, type, payload, status, code) => {
  start().post('/api/place', { schema: { body: place } }, () => 'unused');
  app.post('/api/near/:where', () => 'unused');
  const response = await app.inject({
    method: 'POST',
    url,
    headers: { 'content-type': type },
    payload,
  });
  expect(response.statusCode).toBe(status);
  expect(response.json()).toEqual({ error: { code, message: expect.any(String) as string } });
});

test('hides the details of an unexpected error', async () => {
  start().get('/api/broken', () => {
    throw Object.assign(new Error('secret detail'), { statusCode: 404 });
  });
  const response = await app.inject('/api/broken');
  expect(response.statusCode).toBe(500);
  expect(response.json()).toEqual({
    error: { code: 'internal_error', message: 'Something went wrong' },
  });
  expect(logs).toContain('app.test.ts');
});

test('does not log a request that was cut off as a failure', async () => {
  let failed = false;
  start().addHook('onError', (_request, _reply, _error, done) => {
    failed = true;
    done();
  });
  app.post('/api/place', { schema: { body: place } }, () => 'unused');
  await app.listen({ host: '127.0.0.1', port: 0 });
  const { port } = app.server.address() as AddressInfo;
  const request = httpRequest({
    host: '127.0.0.1',
    port,
    path: '/api/place',
    method: 'POST',
    headers: { 'content-type': 'application/json', 'content-length': 100 },
  }).on('error', () => {});
  request.write('{"lat":');
  await expect.poll(() => logs).toContain('incoming request');
  request.destroy();
  await expect.poll(() => failed).toBe(true);
  expect(logs).not.toContain('request failed');
});

test('treats a response that does not match its schema as an unexpected error', async () => {
  start().get('/api/wrong', { schema: { response: { 200: place } } }, () => ({}) as never);
  const response = await app.inject('/api/wrong');
  expect(response.statusCode).toBe(500);
  expect(response.json()).toMatchObject({ error: { code: 'internal_error' } });
});

test('gives each request its own ID in JSON logs', async () => {
  start().get('/api/place', () => 'ok');
  await app.inject('/api/place');
  await app.inject('/api/place');
  const lines = logs
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as { reqId?: string; req?: object });
  const received = lines.filter((line) => line.req);
  expect(received).toHaveLength(2);
  expect(received[0]?.req).toEqual({ method: 'GET', route: '/api/place' });
  expect(new Set(received.map((line) => line.reqId)).size).toBe(2);
});

test('never logs what a player sent', async () => {
  start();
  const seen: unknown[] = [];
  app.post('/api/place', { schema: { body: place } }, (request) => {
    seen.push(request.body);
    return 'ok';
  });
  app.post('/api/broken', { schema: { body: place } }, (request) => {
    const sent = JSON.stringify(request.body);
    throw new Error(`no route\n    at ${sent}`, { cause: new Error(sent) });
  });
  app.post('/api/careless', { schema: { body: place } }, (request) => {
    request.log.error(new Error(request.body.stop));
    request.log.error({ err: new Error(request.body.stop) });
    return 'ok';
  });
  app.get('/api/near/:where', () => 'ok');

  const payload = { lat: 44.98765, stop: 'SECRET-STOP' };
  const post = (url: string, body: object | string) =>
    app.inject({
      method: 'POST',
      url,
      headers: { 'content-type': 'application/json' },
      payload: body,
    });
  const statuses = [
    await post('/api/place', payload),
    await post('/api/place', { ...payload, lat: '44.98765' }),
    await post('/api/place', '44.98765 SECRET-STOP'),
    await post('/api/broken', payload),
    await post('/api/careless', payload),
    await post('/api/unknown/44.98765', payload),
    await post('/api/%zz44.98765', payload),
    await app.inject('/api/near/44.98765?stop=SECRET-STOP'),
  ].map((response) => response.statusCode);

  expect(statuses).toEqual([200, 400, 400, 500, 200, 404, 400, 200]);
  expect(seen).toEqual([payload]);
  expect(logs).toContain('/api/near/:where');
  expect(logs).not.toContain('44.98765');
  expect(logs).not.toContain('SECRET-STOP');
});

test('finishes a request that is running when the app closes', async () => {
  start();
  let finish = () => {};
  const started = new Promise<void>((resolveStarted) => {
    app.get('/api/slow', async () => {
      resolveStarted();
      await new Promise<void>((resolve) => (finish = resolve));
      return 'done';
    });
  });
  await app.listen({ host: '127.0.0.1', port: 0 });
  const { port } = app.server.address() as AddressInfo;
  const status = new Promise((resolve, reject) => {
    httpRequest({ host: '127.0.0.1', port, path: '/api/slow' }, (response) => {
      response.resume();
      resolve(response.statusCode);
    })
      .on('error', reject)
      .end();
  });
  await started;
  const closed = app.close();
  finish();
  expect(await status).toBe(200);
  await closed;
});
