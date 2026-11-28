import { PublicKey } from "@solana/web3.js";
import { lookup } from "dns/promises";
import { BLOCKED_APP_HOSTS, BLOCKED_PROGRAMS, CHECKS, LOADERS } from "../../shared/brand";
import { type AppCheck, type BuildCheck, type BuildInput, type Commit, type ProgramCheck, type RepoCheck, parseRepo } from "../../shared/build";
import { connection } from "./solana";
import { cached } from "./store";

// The three checks a build has to pass before DEPLOYED builds its launch transaction.
// Program: Solana RPC. Repo: GitHub's public API. App: one request from this function.

// ---------- Program ----------

async function blockTime(slot: number | null): Promise<number | null> {
  if (!slot) return null;
  try {
    const t = await connection().getBlockTime(slot);
    return t ? t * 1000 : null;
  } catch {
    return null;
  }
}

export async function checkProgram(address: string, owner: string | null, opts: { example?: boolean } = {}): Promise<ProgramCheck> {
  const base: ProgramCheck = {
    ok: false,
    address: String(address || "").trim(),
    loader: "none",
    executable: false,
    upgradeAuthority: null,
    immutable: false,
    lastDeploySlot: null,
    lastDeployAt: null,
    devVerified: false,
  };
  let pk: PublicKey;
  try {
    pk = new PublicKey(base.address);
  } catch {
    return { ...base, reason: "Not a valid program address." };
  }
  base.address = pk.toBase58();
  if (!opts.example && BLOCKED_PROGRAMS.has(base.address)) return { ...base, reason: "This is a core Solana program or a big protocol. Point at your own program." };

  const conn = connection();
  const acc = await conn.getAccountInfo(pk).catch(() => undefined);
  if (acc === undefined) return { ...base, reason: "Solana did not answer. Try again in a moment." };
  if (!acc) return { ...base, reason: "Nothing lives at this address on Solana mainnet." };
  const loaderId = acc.owner.toBase58();
  base.executable = acc.executable;
  if (!acc.executable) return { ...base, loader: "other", reason: "This account exists but is not a program." };

  if (loaderId === LOADERS.native) return { ...base, loader: "native", reason: "This is a built-in Solana program." };
  if (LOADERS.legacy.includes(loaderId)) return { ...base, loader: "legacy", reason: "Legacy loader. Point at a program deployed with the upgradeable loader." };

  if (loaderId === LOADERS.upgradeable) {
    // Program account: u32 tag (2) + programdata address. ProgramData: u32 tag (3), u64 slot, Option<Pubkey>.
    if (acc.data.length < 36 || acc.data.readUInt32LE(0) !== 2) return { ...base, loader: "upgradeable", reason: "Could not read this program's data account." };
    const dataAddr = new PublicKey(acc.data.subarray(4, 36));
    const pd = await conn.getAccountInfo(dataAddr, { dataSlice: { offset: 0, length: 45 } }).catch(() => null);
    if (!pd || pd.data.length < 13) return { ...base, loader: "upgradeable", reason: "Could not read this program's data account." };
    const slot = Number(pd.data.readBigUInt64LE(4));
    const hasAuth = pd.data[12] === 1 && pd.data.length >= 45;
    const authority = hasAuth ? new PublicKey(pd.data.subarray(13, 45)).toBase58() : null;
    return {
      ...base,
      ok: true,
      loader: "upgradeable",
      upgradeAuthority: authority,
      immutable: !authority,
      lastDeploySlot: slot || null,
      lastDeployAt: await blockTime(slot),
      devVerified: !!owner && !!authority && authority === owner,
    };
  }

  if (loaderId === LOADERS.v4) {
    // LoaderV4 state: u64 slot, authority (or next version), u64 status (0 retracted, 1 deployed, 2 finalized).
    if (acc.data.length < 48) return { ...base, loader: "v4", reason: "Could not read this program." };
    const slot = Number(acc.data.readBigUInt64LE(0));
    const status = Number(acc.data.readBigUInt64LE(40));
    if (status === 0) return { ...base, loader: "v4", reason: "This program is retracted and does not run." };
    const authority = status === 2 ? null : new PublicKey(acc.data.subarray(8, 40)).toBase58();
    return {
      ...base,
      ok: true,
      loader: "v4",
      upgradeAuthority: authority,
      immutable: status === 2,
      lastDeploySlot: slot || null,
      lastDeployAt: await blockTime(slot),
      devVerified: !!owner && !!authority && authority === owner,
    };
  }

  return { ...base, loader: "other", reason: "Unknown program loader." };
}

// ---------- Repo ----------

type GhResult<T> = { ok: true; data: T } | { ok: false; status: number; limited: boolean };

async function gh<T>(path: string): Promise<GhResult<T>> {
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "deployedpad",
    "x-github-api-version": "2022-11-28",
  };
  const token = (process.env.GITHUB_TOKEN || "").trim();
  if (token) headers.authorization = `Bearer ${token}`;
  try {
    const r = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(8000) });
    if (r.ok) return { ok: true, data: (await r.json()) as T };
    const limited = (r.status === 403 || r.status === 429) && (r.headers.get("x-ratelimit-remaining") === "0" || r.status === 429);
    return { ok: false, status: r.status, limited };
  } catch {
    return { ok: false, status: 0, limited: false };
  }
}

function toCommit(c: any): Commit {
  return {
    sha: String(c?.sha || ""),
    message: String(c?.commit?.message || "").split("\n")[0].slice(0, 140),
    author: String(c?.author?.login || c?.commit?.author?.name || "unknown").slice(0, 40),
    at: Date.parse(c?.commit?.committer?.date || c?.commit?.author?.date || "") || 0,
    url: String(c?.html_url || ""),
  };
}

export async function repoCommits(full: string, opts: { since?: number; perPage?: number } = {}): Promise<GhResult<Commit[]>> {
  const q = new URLSearchParams({ per_page: String(opts.perPage ?? 100) });
  if (opts.since) q.set("since", new Date(opts.since).toISOString());
  const r = await gh<any[]>(`/repos/${full}/commits?${q}`);
  if (!r.ok) return r.status === 409 ? { ok: true, data: [] } : r; // 409: the repo has no commits
  return { ok: true, data: (Array.isArray(r.data) ? r.data : []).map(toCommit).filter((c) => c.sha) };
}

export async function checkRepo(raw: string): Promise<RepoCheck> {
  const full = parseRepo(raw);
  const base: RepoCheck = { ok: false, full: full || String(raw || "").trim(), url: full ? `https://github.com/${full}` : "", fork: false, parent: null, archived: false, stars: 0, commits: 0, capped: false, last: null };
  if (!full) return { ...base, reason: "Paste a GitHub repo as owner/name or its link." };

  const info = await gh<any>(`/repos/${full}`);
  if (!info.ok) {
    if (info.limited) return { ...base, limited: true, reason: "GitHub's rate limit was hit. Try again in a minute." };
    if (info.status === 404) return { ...base, reason: "No public repo here. It has to be public on GitHub." };
    return { ...base, reason: "GitHub did not answer. Try again in a moment." };
  }
  const d = info.data;
  const real = String(d.full_name || full);
  const repo: RepoCheck = {
    ...base,
    full: real,
    url: String(d.html_url || `https://github.com/${real}`),
    fork: !!d.fork,
    parent: d.parent?.full_name ?? null,
    archived: !!d.archived,
    stars: Number(d.stargazers_count || 0),
  };
  if (d.private) return { ...repo, reason: "This repo is private. It has to be public." };
  if (repo.archived) return { ...repo, reason: "This repo is archived." };

  const since = Date.now() - CHECKS.repoWindowDays * 86_400_000;
  const commits = await repoCommits(real, { since });
  if (!commits.ok) return { ...repo, limited: commits.limited, reason: commits.limited ? "GitHub's rate limit was hit. Try again in a minute." : "Could not read the commits." };
  let last = commits.data[0] ?? null;
  if (!last) {
    const any = await repoCommits(real, { perPage: 1 });
    if (any.ok) last = any.data[0] ?? null;
  }
  const n = commits.data.length;
  return {
    ...repo,
    ok: n > 0,
    commits: n,
    capped: n >= 100,
    last,
    reason: n > 0 ? undefined : `No commits in the last ${CHECKS.repoWindowDays} days.`,
  };
}

// ---------- App ----------

function privateIp(ip: string) {
  if (/^(::1|::|0\.0\.0\.0)$/.test(ip)) return true;
  if (/^(fc|fd|fe8|fe9|fea|feb)/i.test(ip)) return true;
  const v4 = ip.replace(/^::ffff:/i, "");
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v4);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

export async function checkApp(raw: string, opts: { example?: boolean } = {}): Promise<AppCheck> {
  const input = String(raw || "").trim();
  const withScheme = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const base: AppCheck = { ok: false, url: input, host: "", status: null, ms: null };
  let u: URL;
  try {
    u = new URL(withScheme);
  } catch {
    return { ...base, reason: "Not a valid link." };
  }
  if (u.protocol !== "https:") return { ...base, reason: "The app has to be on https." };
  const host = u.hostname.toLowerCase();
  base.url = u.toString();
  base.host = host;
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || /(^|\.)(localhost|local|internal|lan)$/.test(host))
    return { ...base, reason: "Use the public domain your app runs on." };
  if (!opts.example && BLOCKED_APP_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)))
    return { ...base, reason: "That is a social, code or chart page. Link the app itself." };
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => privateIp(a.address))) return { ...base, reason: "This domain does not point at a public server." };
  } catch {
    return { ...base, reason: "This domain does not resolve." };
  }
  const t0 = Date.now();
  try {
    const r = await fetch(base.url, {
      redirect: "follow",
      signal: AbortSignal.timeout(CHECKS.appTimeoutMs),
      headers: { "user-agent": "Mozilla/5.0 (compatible; deployedpad/1.0; +https://deployedpad.fun)", accept: "text/html,*/*" },
    });
    const ms = Date.now() - t0;
    r.body?.cancel().catch(() => {});
    // A bot wall in front of a live app still means the app answers.
    const shielded = (r.status === 403 || r.status === 401 || r.status === 503) && /cloudflare|vercel/i.test(r.headers.get("server") || "") && !!(r.headers.get("cf-mitigated") || r.headers.get("x-vercel-mitigated") || r.headers.get("x-vercel-challenge-token"));
    const ok = (r.status >= 200 && r.status < 400) || shielded;
    return { ...base, ok, status: r.status, ms, reason: ok ? undefined : `The app answered ${r.status}.` };
  } catch (e: any) {
    const ms = Date.now() - t0;
    const timeout = /timeout|abort/i.test(String(e?.name || e?.message || ""));
    return { ...base, ms, reason: timeout ? `No answer within ${CHECKS.appTimeoutMs / 1000} seconds.` : "The app did not answer." };
  }
}

// ---------- All three ----------

export async function verifyBuild(input: BuildInput, owner: string | null, opts: { example?: boolean; fresh?: boolean } = {}): Promise<BuildCheck> {
  const key = `verify:${input.program}|${parseRepo(input.repo) || input.repo}|${input.app}|${owner || ""}`;
  const run = async (): Promise<BuildCheck> => {
    const [program, repo, app] = await Promise.all([checkProgram(input.program, owner, opts), checkRepo(input.repo), checkApp(input.app, opts)]);
    return { ok: program.ok && repo.ok && app.ok, at: Date.now(), owner, program, repo, app, ...(opts.example ? { example: true } : {}) };
  };
  if (opts.fresh) return run();
  return cached(key, opts.example ? 10 * 60_000 : 90_000, run);
}
