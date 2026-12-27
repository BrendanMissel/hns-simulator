import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type RawReplyDefaultExpression,
  type RawRequestDefaultExpression,
  type RawServerDefault,
} from 'fastify';
import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { sendError, sendNotFound } from './errors.ts';
import { healthRoutes, type ReadinessChecks } from './health.ts';
import { serializeWithZod, validateWithZod, type ZodTypeProvider } from './schemas.ts';

export type App = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyBaseLogger,
  ZodTypeProvider
>;

export interface AppOptions {
  logger: Logger;
  readinessChecks?: ReadinessChecks;
}

/** Builds the API without starting it, so tests can call it directly. */
export function buildApp({ logger, readinessChecks = {} }: AppOptions): App {
  const app = Fastify<
    RawServerDefault,
    RawRequestDefaultExpression,
    RawReplyDefaultExpression,
    FastifyBaseLogger
  >({
    loggerInstance: logger,
    genReqId: () => randomUUID(),
    return503OnClosing: false,
    frameworkErrors: sendError,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validateWithZod);
  app.setSerializerCompiler(serializeWithZod);
  app.setErrorHandler(sendError);
  app.setNotFoundHandler(sendNotFound);

  app.register(
    (api: App, _options, done) => {
      healthRoutes(api, readinessChecks);
      done();
    },
    { prefix: '/api' },
  );

  return app;
}
