import Fastify, { type FastifyInstance } from 'fastify';

/** Builds the API without starting it, so tests can call it directly. */
export function buildApp(): FastifyInstance {
  return Fastify();
}
