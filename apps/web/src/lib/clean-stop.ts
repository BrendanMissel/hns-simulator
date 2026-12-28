export function cleanStop(name: string): string {
  return name.replace(/\s+(Platform|Gate|Layover|Busway|Station)\b.*$/, '');
}
