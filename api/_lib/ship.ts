import { CHECKS } from "../../shared/brand";
import { type BuildRecord, type ShipLog, lastShipped } from "../../shared/build";
import { listJson, putJson, readJson } from "./store";
import { checkApp, checkProgram, repoCommits } from "./verify";

// The registry (one build per launched coin) and the ship log (the build read again after launch).

export async function registry(): Promise<BuildRecord[]> {
  const rows = await listJson<BuildRecord>("launches/", 1000);
  return rows.filter((r) => r && r.mint && r.check && typeof r.build === "number");
}

export async function buildFor(mint: string): Promise<BuildRecord | null> {
  const r = await readJson<BuildRecord>(`launches/${mint}.json`);
  return r && r.check ? r : null;
}

export async function readShip(mint: string): Promise<ShipLog | null> {
  return readJson<ShipLog>(`ship/${mint}.json`);
}

export function isStale(ship: ShipLog | null) {
  return !ship || Date.now() - ship.at > CHECKS.shipStaleMin * 60_000;
}

// Reads the program, the repo's newest commits and the app again, and saves the result.
export async function refreshShip(rec: BuildRecord, prev: ShipLog | null = null): Promise<ShipLog> {
  const full = rec.check.repo.full;
  const since = Date.now() - CHECKS.repoWindowDays * 86_400_000;
  const [program, app, inWindow] = await Promise.all([checkProgram(rec.program, rec.owner), checkApp(rec.app), repoCommits(full, { since })]);

  let commits = inWindow.ok ? inWindow.data : prev?.commits ?? [];
  const count = inWindow.ok ? inWindow.data.length : prev?.repo.commits ?? rec.check.repo.commits;
  if (inWindow.ok && commits.length < 6) {
    const latest = await repoCommits(full, { perPage: 6 });
    if (latest.ok) commits = latest.data;
  }
  commits = commits.slice(0, 6);

  const repo = {
    ...rec.check.repo,
    commits: count,
    capped: count >= 100,
    last: commits[0] ?? rec.check.repo.last,
    ok: count > 0,
    limited: !inWindow.ok && inWindow.limited,
    reason: count > 0 ? undefined : `No commits in the last ${CHECKS.repoWindowDays} days.`,
  };
  // When GitHub or Solana can't be read this round, keep what was read before instead of showing a gap.
  const keepProgram = !program.ok && /did not answer/i.test(program.reason || "") && prev?.program;
  const ship: ShipLog = {
    mint: rec.mint,
    at: Date.now(),
    program: keepProgram ? prev!.program : program,
    app,
    repo,
    commits,
    lastShippedAt: lastShipped(keepProgram ? prev!.program : program, commits),
  };
  await putJson(`ship/${rec.mint}.json`, ship);
  return ship;
}

export async function shipFor(rec: BuildRecord): Promise<ShipLog | null> {
  const prev = await readShip(rec.mint);
  if (!isStale(prev)) return prev;
  try {
    return await refreshShip(rec, prev);
  } catch {
    return prev;
  }
}
