export function clock(epochSeconds: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone })
    .format(epochSeconds * 1000)
    .replace(/\s/g, ' ')
    .toLowerCase();
}

export function clockWithoutPeriod(epochSeconds: number, timeZone: string): string {
  return clock(epochSeconds, timeZone).replace(/ [ap]m$/, '');
}
