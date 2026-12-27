import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

export class ApiError extends Error {
  override name = 'ApiError';
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

const rejected: Record<number, ApiError> = {
  400: new ApiError(400, 'bad_request', 'The request could not be read'),
  413: new ApiError(413, 'body_too_large', 'The request body is too large'),
  414: new ApiError(414, 'url_too_long', 'Part of the address is too long'),
  415: new ApiError(415, 'unsupported_media_type', 'Send the request body as JSON'),
};

const interrupted = new ApiError(400, 'bad_request', 'The request was cut off');

const unexpected = new ApiError(500, 'internal_error', 'Something went wrong');

function toApiError(error: unknown, request: FastifyRequest): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error && error === request.raw.errored) return interrupted;
  if (error instanceof Error && 'code' in error && String(error.code).startsWith('FST_')) {
    return rejected[(error as FastifyError).statusCode ?? 500] ?? unexpected;
  }
  return unexpected;
}

export function sendError(error: unknown, request: FastifyRequest, reply: FastifyReply): void {
  const { statusCode, code, message } = toApiError(error, request);
  if (statusCode >= 500) request.log.error({ err: error }, 'request failed');
  void reply.code(statusCode).send({ error: { code, message } });
}

export function sendNotFound(request: FastifyRequest, reply: FastifyReply): void {
  sendError(new ApiError(404, 'not_found', 'There is nothing at this address'), request, reply);
}
