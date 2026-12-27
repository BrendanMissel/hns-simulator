import { z } from 'zod';
import type { App } from './app.ts';
import { ApiError } from './errors.ts';

export type ReadinessChecks = Record<string, () => Promise<unknown>>;

export function healthRoutes(api: App, checks: ReadinessChecks): void {
  api.get(
    '/health',
    { logLevel: 'warn', schema: { response: { 200: z.object({ status: z.literal('ok') }) } } },
    () => ({ status: 'ok' as const }),
  );

  api.get(
    '/ready',
    { logLevel: 'warn', schema: { response: { 200: z.object({ status: z.literal('ready') }) } } },
    async (request) => {
      const failed: string[] = [];
      await Promise.all(
        Object.entries(checks).map(async ([name, check]) => {
          try {
            await check();
          } catch (error) {
            failed.push(name);
            request.log.error({ err: error, check: name }, 'readiness check failed');
          }
        }),
      );
      if (failed.length > 0) {
        throw new ApiError(503, 'not_ready', `Not available: ${failed.sort().join(', ')}`);
      }
      return { status: 'ready' as const };
    },
  );
}
