import { HttpError, body, handle, pk } from "./_lib/solana";
import { putFile } from "./_lib/store";
import { loadCoins } from "./_lib/coins";
import { verifyBuild } from "./_lib/verify";
import { refreshShip, registry } from "./_lib/ship";
import type { BuildRecord } from "../shared/build";

// Saves a coin's build once the coin is on chain with DEPLOYED's curve.
// The wallet that created the coin has to be the wallet the build was checked against.
export default handle(async (req) => {
  const b = body(req);
  const mint = pk(b.mint, "mint").toBase58();
  const owner = pk(b.owner, "owner").toBase58();
  const input = { program: String(b.program ?? "").trim(), repo: String(b.repo ?? "").trim(), app: String(b.app ?? "").trim() };
  let row = null;
  for (let i = 0; i < 5 && !row; i++) {
    [row] = await loadCoins([mint]);
    if (!row) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!row) throw new HttpError(404, "The launch is not on chain yet. Try again in a few seconds.");
  if (!row.isStd) throw new HttpError(400, "This coin was not launched on DEPLOYED's curve.");
  if (row.creator !== owner) throw new HttpError(403, "Only the wallet that launched this coin can register its build.");
  const check = await verifyBuild(input, owner);
  if (!check.ok) throw new HttpError(412, "The build did not pass when it was checked again.");
  const all = await registry();
  const existing = all.find((r) => r.mint === mint);
  if (existing) return { ok: true, mint, build: existing.build };
  const rec: BuildRecord = { ...input, mint, owner, build: all.length + 1, launchedAt: row.createdAt ?? Date.now(), check };
  await putFile(`launches/${mint}.json`, JSON.stringify(rec), "application/json");
  await refreshShip(rec).catch(() => null);
  return { ok: true, mint, build: rec.build };
});
