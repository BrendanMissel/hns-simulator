export const minWeeklyDownloads = 50_000;
export const minAgeDays = 90;

export interface PackageFacts {
  weeklyDownloads: number;
  created: Date;
}

export function directPackages(lockfile: string): Map<string, string> {
  const packages = new Map<string, string>();
  let inImporters = false;
  let name = '';
  for (const line of lockfile.split('\n')) {
    if (/^\S/.test(line)) inImporters = line === 'importers:';
    if (!inImporters) continue;

    const key = /^ {6}(\S+):$/.exec(line)?.[1];
    if (key) name = unquote(key);

    const value = /^ {8}version: (\S+)$/.exec(line)?.[1];
    if (!value) continue;
    const version = unquote(value).replace(/\(.*$/, '');
    if (version.startsWith('link:')) continue;
    const alias = /^(@?[^@:]+)@(.+)$/.exec(version);
    const [realName, realVersion] = alias?.[1] && alias[2] ? [alias[1], alias[2]] : [name, version];
    const known = packages.get(realName);
    if (!known || isFromRegistry(known)) packages.set(realName, realVersion);
  }
  if (packages.size === 0) throw new Error('Found no packages in the lockfile');
  return packages;
}

export function packagesToCheck(
  before: Map<string, string>,
  after: Map<string, string>,
): [name: string, version: string][] {
  return [...after].filter(
    ([name, version]) =>
      !before.has(name) || (!isFromRegistry(version) && before.get(name) !== version),
  );
}

function unquote(text: string): string {
  return text.replace(/^'(.*)'$/, '$1');
}

export function findProblems(facts: PackageFacts, now: Date): string[] {
  const problems: string[] = [];
  if (facts.weeklyDownloads < minWeeklyDownloads) {
    problems.push(
      `has ${facts.weeklyDownloads} downloads a week, and the minimum is ${minWeeklyDownloads}`,
    );
  }
  const ageDays = Math.floor((now.getTime() - facts.created.getTime()) / 86_400_000);
  if (ageDays < minAgeDays) {
    problems.push(`was first published ${ageDays} days ago, and the minimum is ${minAgeDays}`);
  }
  return problems;
}

export function isFromRegistry(version: string): boolean {
  return /^\d+\.\d+\.\d+/.test(version);
}
