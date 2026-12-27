/** Limits for packages this repo adds itself. Packages those bring with them are not checked. */
export const minWeeklyDownloads = 50_000;
export const minAgeDays = 90;

/** What npm says about a package. */
export interface PackageFacts {
  weeklyDownloads: number;
  created: Date;
}

/**
 * Finds the packages that this repo's own package.json files ask for, as a map from name to
 * version. Reads the lockfile because it holds real names, even for a package installed under an
 * alias. pnpm writes the file with a fixed layout, so indentation is enough to read it.
 */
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
    // Drop the list of peers: 8.4.6(@types/node@26.6.12)
    const version = unquote(value).replace(/\(.*$/, '');
    if (version.startsWith('link:')) continue;
    const alias = /^(@?[^@:]+)@(.+)$/.exec(version);
    if (alias?.[1] && alias[2]) packages.set(alias[1], alias[2]);
    else packages.set(name, version);
  }
  // Every version of our lockfile has some, so none means the layout changed.
  if (packages.size === 0) throw new Error('Found no packages in the lockfile');
  return packages;
}

function unquote(text: string): string {
  return text.replace(/^'(.*)'$/, '$1');
}

/** Lists what is wrong with one package, or nothing if it is fine. */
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

/** Packages from git or a link have an address in place of a version. */
export function isFromRegistry(version: string): boolean {
  return /^\d+\.\d+\.\d+/.test(version);
}
