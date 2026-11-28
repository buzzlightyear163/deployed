import { Keypair } from "@solana/web3.js";
import { checkLaunchAgainstCurveRule } from "@raydium-io/raydium-sdk-v2";
import BN from "bn.js";
import { STD_CURVE, STANDARD } from "../shared/curve";
import { activePlatform, connection, getConfigInfo, handle } from "./_lib/solana";
import { loadCoins } from "./_lib/coins";
import { verifyBuild } from "./_lib/verify";
import { EXAMPLE } from "../shared/brand";
import { buildLaunch } from "./build-launch";
import { RULE_CONSTRAINTS, buildSetupTx } from "./setup";
import { PublicKey } from "@solana/web3.js";

// Simulates full DEPLOYED launches against mainnet without sending them.
// ?setup=<wallet> simulates the platform setup. ?mint=<LaunchLab coin> reads that coin's pool.
// The build checks run on LaunchLab itself (program, repo, app), so a broken RPC or GitHub shows up here.
export default handle(async (req) => {
  const conn = connection();
  if (req.query.setup) {
    const admin = new PublicKey(String(req.query.setup));
    const out = await buildSetupTx(admin, "all", {}, { skipBalance: true });
    const sim = await conn.simulateTransaction(out.tx, { sigVerify: false, replaceRecentBlockhash: true, commitment: "processed" });
    return {
      status: out.status,
      bytes: out.bytes,
      err: sim.value.err,
      units: sim.value.unitsConsumed,
      logs: (sim.value.logs || []).filter((l) => /Instruction:|error|Error|failed|insufficient/i.test(l)).slice(-16),
    };
  }
  if (req.query.mint) {
    const [coin] = await loadCoins([String(req.query.mint)]);
    if (!coin) return { error: "not a LaunchLab coin" };
    return { coin };
  }
  const owner = String(req.query.owner || "5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9");
  const [platform, cfg, example] = await Promise.all([
    activePlatform(),
    getConfigInfo(),
    verifyBuild({ program: EXAMPLE.program, repo: EXAMPLE.repo, app: EXAMPLE.app }, null, { example: true, fresh: true }),
  ]);
  const ruleCheck = checkLaunchAgainstCurveRule({
    rule: { groups: [{ groupId: 0, constraints: RULE_CONSTRAINTS }] } as any,
    context: {
      curveType: 0,
      migrateType: 1,
      migrateCpmmFeeOn: 0,
      supply: new BN(STANDARD.supplyRaw),
      totalSellA: new BN(STANDARD.totalSellARaw),
      totalFundRaisingB: new BN(STANDARD.raiseLamports),
      totalLockedAmount: new BN(0),
      cliffPeriod: new BN(0),
      unlockPeriod: new BN(0),
      baseTokenProgram: 0,
      transferFeeEnabled: 0,
      transferFeeBasisPoints: 0,
      transferFeeMaximumFee: new BN(0),
      unixTimestamp: new BN(Math.floor(Date.now() / 1000)),
    } as any,
  });
  const config = {
    minSellRateA: Number(cfg.minSellRateA.toString()) / 1e6,
    minMigrateRateA: Number(cfg.minMigrateRateA.toString()) / 1e6,
    minFundRaisingSol: Number(cfg.minFundRaisingB.toString()) / 1e9,
    migrateFeeSol: Number(cfg.migrateFee.toString()) / 1e9,
    tradeFeeRate: Number(cfg.tradeFeeRate.toString()) / 1e6,
  };
  const cases = [
    { label: "Standard curve, no dev buy", devBuySol: 0 },
    { label: "Standard curve, 1 SOL dev buy", devBuySol: 1 },
  ];
  const results = [];
  for (const k of cases) {
    try {
      const out = await buildLaunch({ owner, name: "Deployed Test", symbol: "DTEST", uri: "https://example.com/meta.json", program: EXAMPLE.program, repo: EXAMPLE.repo, app: EXAMPLE.app, ...k }, { mint: Keypair.generate(), skipTicker: true, skipBuild: true });
      const sim = await conn.simulateTransaction(out.tx, { sigVerify: false, replaceRecentBlockhash: true, commitment: "processed" });
      results.push({
        label: k.label,
        bytes: out.tx.serialize().length,
        err: sim.value.err,
        units: sim.value.unitsConsumed,
        logs: (sim.value.logs || []).filter((l) => /Instruction:|error|Error|failed|success/i.test(l)).slice(-14),
      });
    } catch (e: any) {
      results.push({ label: k.label, buildError: String(e?.message || e) });
    }
  }
  const checks = {
    ok: example.ok,
    github: process.env.GITHUB_TOKEN ? "token" : "no token (60 calls an hour)",
    program: { ok: example.program.ok, reason: example.program.reason ?? null, lastDeployAt: example.program.lastDeployAt },
    repo: { ok: example.repo.ok, reason: example.repo.reason ?? null, commits: example.repo.commits },
    app: { ok: example.app.ok, reason: example.app.reason ?? null, status: example.app.status, ms: example.app.ms },
  };
  return { platform, config, curve: { ...STD_CURVE, raw: STANDARD }, ruleCheck, results, checks };
});
