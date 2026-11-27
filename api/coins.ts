import { waitUntil } from "@vercel/functions";
import { WATCH } from "../shared/curve";
import { type BuildRecord, type BuildSummary, type ShipLog, summarize } from "../shared/build";
import { HttpError, handle, ownPlatformId, pk, rpcBatch } from "./_lib/solana";
import { cached } from "./_lib/store";
import { type CoinRow, loadCoins } from "./_lib/coins";
import { buildFor, isStale, readShip, refreshShip, registry, shipFor } from "./_lib/ship";

// Every coin launched on DEPLOYED with a build that passed: DEPLOYED's own platform, the standard
// curve, and a build record saved at launch. A coin launched on the platform some other way never
// got a build, so it never shows here. The $DEPLOYED token itself is not listed.

// Per warm instance: which ship logs this instance already started reading again.
const refreshing = new Map<string, number>();

export type PadCoin = CoinRow & { build: BuildSummary };

async function ships(recs: BuildRecord[]) {
  const out = new Map<string, ShipLog | null>();
  await Promise.all(recs.map(async (r) => out.set(r.mint, await readShip(r.mint))));
  return out;
}

export async function padCoins(): Promise<{ coins: PadCoin[]; records: BuildRecord[]; stale: BuildRecord[] }> {
  return cached("coins", 15_000, async () => {
    const records = await registry();
    const own = ownPlatformId()?.toBase58();
    const rows = await loadCoins(records.map((r) => r.mint));
    const byMint = new Map(records.map((r) => [r.mint, r]));
    const shipLogs = await ships(records);
    const eligible = rows.filter((r) => r.isStd && (!own || r.platformId === own) && byMint.has(r.mint));
    const coins: PadCoin[] = eligible.map((r) => ({ ...r, build: summarize(byMint.get(r.mint)!, shipLogs.get(r.mint) ?? null) }));
    // Newest ship first: the coin whose team pushed or deployed most recently leads.
    coins.sort((a, b) => (b.build.lastShippedAt ?? 0) - (a.build.lastShippedAt ?? 0) || (b.createdAt ?? 0) - (a.createdAt ?? 0));
    const stale = records.filter((r) => isStale(shipLogs.get(r.mint) ?? null));
    return { coins, records, stale };
  });
}

// Taken while a coin launched here with it has traded in the last 24 hours.
async function stillTrading(list: { mint: string; name: string }[]) {
  if (!list.length) return null;
  const lasts = await rpcBatch<{ blockTime: number | null }[]>(list.map((c) => ({ method: "getSignaturesForAddress", params: [c.mint, { limit: 1 }] })));
  const now = Date.now() / 1000;
  for (let i = 0; i < list.length; i++) {
    const last = lasts[i]?.[0]?.blockTime ?? null;
    if (last == null || now - last < WATCH.tickerFreeHours * 3600) return { mint: list[i].mint, name: list[i].name, lastTradeAt: last };
  }
  return null;
}

// One coin per ticker.
export async function tickerStatus(symbol: string) {
  const t = symbol.trim().replace(/^\$/, "").toUpperCase();
  if (!t) throw new HttpError(400, "Ticker is empty.");
  const { coins } = await padCoins();
  const by = await stillTrading(coins.filter((c) => (c.symbol || "").toUpperCase() === t));
  return by ? { ticker: t, free: false as const, by } : { ticker: t, free: true as const };
}

// One coin per program: a program can't be recycled into a second coin while the first still trades.
export async function programStatus(program: string) {
  const { coins } = await padCoins();
  const by = await stillTrading(coins.filter((c) => c.build.program === program));
  return by ? { program, free: false as const, by } : { program, free: true as const };
}

export default handle(async (req, res) => {
  if (req.query.ticker) {
    res.setHeader("Cache-Control", "no-store");
    return tickerStatus(String(req.query.ticker).slice(0, 12));
  }
  if (req.query.mint) {
    // One coin with its build and its ship log.
    const mint = pk(req.query.mint, "mint").toBase58();
    const [coin] = await loadCoins([mint]);
    if (!coin) throw new HttpError(404, "This coin is not on LaunchLab.");
    const build = await buildFor(mint);
    const ship = build ? await shipFor(build) : null;
    res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=60");
    return { coin, build, ship, summary: build ? summarize(build, ship) : null, now: Date.now() };
  }
  const { coins, stale } = await padCoins();
  // Ship logs older than a few minutes are read again after the response, a few per request.
  const due = stale.filter((r) => Date.now() - (refreshing.get(r.mint) ?? 0) > 5 * 60_000).slice(0, 4);
  for (const r of due) refreshing.set(r.mint, Date.now());
  if (due.length) waitUntil(Promise.all(due.map((r) => readShip(r.mint).then((prev) => refreshShip(r, prev)).catch(() => null))));
  res.setHeader("Cache-Control", "s-maxage=10, stale-while-revalidate=30");
  const day = Date.now() - 86_400_000;
  return {
    at: Date.now(),
    coins,
    stats: {
      builds: coins.length,
      devVerified: coins.filter((c) => c.build.devVerified).length,
      commits: coins.reduce((s, c) => s + c.build.commits, 0),
      appsUp: coins.filter((c) => c.build.appUp).length,
      shippedToday: coins.filter((c) => (c.build.lastShippedAt ?? 0) > day).length,
      graduated: coins.filter((c) => c.status !== "curve").length,
      lastShippedAt: coins[0]?.build.lastShippedAt ?? null,
    },
  };
});
