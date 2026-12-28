/** An agency's ID prefixed with its system, such as "msp:901", so cities never collide. */
export type Id = string;

export const systemIdPattern = /^[^:]+$/;
export const idPattern = /^[^:]+:.+$/s;

export function makeId(systemId: string, agencyId: string): Id {
  if (!systemIdPattern.test(systemId) || agencyId === '') {
    throw new Error(`Cannot make an ID from "${systemId}" and "${agencyId}"`);
  }
  return `${systemId}:${agencyId}`;
}

export function splitId(id: Id): { systemId: string; agencyId: string } {
  if (!idPattern.test(id)) throw new Error(`"${id}" is not a prefixed ID such as "msp:901"`);
  const colon = id.indexOf(':');
  return { systemId: id.slice(0, colon), agencyId: id.slice(colon + 1) };
}
