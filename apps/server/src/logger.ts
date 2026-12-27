import type { FastifyReply, FastifyRequest } from 'fastify';
import { pino, type DestinationStream, type Level, type Logger } from 'pino';

export function createLogger(
  level: Level | 'silent',
  destination: DestinationStream = pino.destination(1),
): Logger {
  return pino(
    {
      level,
      serializers: { req: describeRequest, res: describeReply, err: describeError },
      hooks: {
        logMethod(args, method) {
          const [first, text] = args as unknown[];
          if (text === undefined && hasError(first)) method.apply(this, [first, 'error']);
          else method.apply(this, args);
        },
      },
    },
    destination,
  );
}

function hasError(value: unknown): value is object {
  return value instanceof Error || (typeof value === 'object' && value !== null && 'err' in value);
}

function describeRequest(request: FastifyRequest) {
  return { method: request.method, route: request.routeOptions.url ?? null };
}

function describeReply(reply: FastifyReply) {
  return { statusCode: reply.statusCode };
}

export function describeError(error: unknown): object {
  if (!(error instanceof Error)) return { type: typeof error };
  const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined;
  return {
    type: error.name,
    code,
    stack: error.stack
      ?.replace(error.message, '')
      .split('\n')
      .filter((line) => /^ {4}at /.test(line))
      .join('\n'),
    cause: error.cause === undefined ? undefined : describeError(error.cause),
  };
}
