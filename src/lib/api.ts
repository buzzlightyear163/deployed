import type { BuildCheck, BuildRecord, BuildSummary, ShipLog } from "../../shared/build";
export type { BuildCheck, BuildRecord, BuildSummary, ShipLog, Commit, ProgramCheck, RepoCheck, AppCheck } from "../../shared/build";

export async function getJSON<T = any>(url: string): Promise<T> {
  const r = await fetch(url);
  const j = await r.json().catch(() => null);
  if (!r.ok || j == null) throw new Error(j?.error || `Request failed (${r.status})`);
  return j as T;
}

export async function postJSON<T = any>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error || `Request failed (${r.status})`);
  return j as T;
}

export type Platform = {
  id: string;
  own: boolean;
  name: string;
  feeRate: number;
  creatorFeeRate: number;
  restrictCurveParam: boolean;
};

export type SiteConfig = {
  ticker: string;
  ca: string | null;
  x: string | null;
  platform: Platform | null;
  ownPlatformExpected: string | null;
  platformAdmin: string | null;
  ruleLive: boolean;
  treasury: string | null;
  protocolFee: number;
  rpc?: string;
  solUsd: number;
};

export type Coin = {
  mint: string;
  poolId: string;
  name: string;
  symbol: string;
  image: string | null;
  creator: string;
  createdAt: number | null;
  platformId: string;
  status: "curve" | "graduating" | "graduated";
  mcSol: number | null;
  mcUsd: number | null;
  fill: number;
  raiseSol: number;
  raisedSol: number;
  startMcSol: number;
  gradMcSol: number;
  isStd: boolean;
  website?: string;
  twitter?: string;
  telegram?: string;
  description?: string;
};

export type PadCoin = Coin & { build: BuildSummary };

export type Pad = {
  at: number;
  coins: PadCoin[];
  stats: { builds: number; devVerified: number; commits: number; appsUp: number; shippedToday: number; graduated: number; lastShippedAt: number | null };
};

export type CoinDetail = { coin: Coin; build: BuildRecord | null; ship: ShipLog | null; summary: BuildSummary | null; now: number };

export type VerifyResult = { check: BuildCheck; programTaken: { mint: string; name: string } | null };
export type ExampleResult = { label: string; check: BuildCheck };
