/** An agency's ID prefixed with its system, such as "msp:901", so cities never collide. */
export type Id = string;

export function makeId(systemId: string, agencyId: string): Id {
  return `${systemId}:${agencyId}`;
}
