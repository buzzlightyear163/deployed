// A build: what DEPLOYED reads about a coin's product before launch and keeps reading after.
// Shared by the API (which fills it) and the site (which shows it).

export type ProgramCheck = {
  ok: boolean;
  address: string;
  reason?: string; // why it did not pass
  loader: "upgradeable" | "v4" | "legacy" | "native" | "none" | "other";
  executable: boolean;
  upgradeAuthority: string | null; // null when the program is immutable
  immutable: boolean;
  lastDeploySlot: number | null;
  lastDeployAt: number | null; // ms
  devVerified: boolean; // the launching wallet is the program's upgrade authority
};

export type Commit = { sha: string; message: string; author: string; at: number; url: string };

export type RepoCheck = {
  ok: boolean;
  full: string; // owner/name
  url: string;
  reason?: string;
  fork: boolean;
  parent: string | null;
  archived: boolean;
  stars: number;
  commits: number; // commits in the window, capped at 100
  capped: boolean;
  last: Commit | null;
  limited?: boolean; // GitHub's rate limit was hit, so the check could not run
};

export type AppCheck = {
  ok: boolean;
  url: string;
  host: string;
  reason?: string;
  status: number | null;
  ms: number | null;
};

export type BuildCheck = {
  ok: boolean;
  at: number;
  owner: string | null; // the wallet the dev check ran against
  program: ProgramCheck;
  repo: RepoCheck;
  app: AppCheck;
  example?: boolean;
};

// What a launcher submits.
export type BuildInput = { program: string; repo: string; app: string };

// Saved when a coin launches: the build as it passed.
export type BuildRecord = BuildInput & {
  mint: string;
  build: number; // sequence number on DEPLOYED
  owner: string;
  launchedAt: number;
  check: BuildCheck;
};

// Read again every few minutes after launch.
export type ShipLog = {
  mint: string;
  at: number;
  program: ProgramCheck;
  app: AppCheck;
  repo: RepoCheck;
  commits: Commit[]; // newest first, up to 6
  lastShippedAt: number | null; // newest of the last commit and the last program deploy
};

export function lastShipped(program: Pick<ProgramCheck, "lastDeployAt"> | null, commits: Pick<Commit, "at">[] | null): number | null {
  const times = [program?.lastDeployAt ?? 0, ...(commits || []).map((c) => c.at)].filter((t) => t > 0);
  return times.length ? Math.max(...times) : null;
}

// "owner/name" from anything a person pastes: owner/name, github.com/owner/name, a full URL, .git, extra paths.
export function parseRepo(raw: string): string | null {
  const v = String(raw || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/[?#].*$/, "");
  const m = /^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]{1,100})/.exec(v);
  return m ? `${m[1]}/${m[2]}` : null;
}

export function shortSha(sha: string) {
  return (sha || "").slice(0, 7);
}

// One line per coin for lists: the build as it stands now.
export type BuildSummary = {
  build: number;
  launchedAt: number;
  owner: string;
  program: string;
  repo: string; // owner/name
  app: string;
  appHost: string;
  devVerified: boolean;
  immutable: boolean;
  commits: number; // in the window
  capped: boolean;
  head: Commit | null; // newest commit
  lastDeployAt: number | null;
  lastShippedAt: number | null;
  appUp: boolean;
  appStatus: number | null;
  appMs: number | null;
  checkedAt: number;
};

export function summarize(rec: BuildRecord, ship: ShipLog | null): BuildSummary {
  const program = ship?.program ?? rec.check.program;
  const repo = ship?.repo ?? rec.check.repo;
  const app = ship?.app ?? rec.check.app;
  const head = ship?.commits?.[0] ?? repo.last ?? null;
  return {
    build: rec.build,
    launchedAt: rec.launchedAt,
    owner: rec.owner,
    program: rec.program,
    repo: repo.full,
    app: app.url,
    appHost: app.host,
    devVerified: program.devVerified,
    immutable: program.immutable,
    commits: repo.commits,
    capped: repo.capped,
    head,
    lastDeployAt: program.lastDeployAt,
    lastShippedAt: ship?.lastShippedAt ?? lastShipped(program, head ? [head] : []),
    appUp: app.ok,
    appStatus: app.status,
    appMs: app.ms,
    checkedAt: ship?.at ?? rec.check.at,
  };
}
