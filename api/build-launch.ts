import { ComputeBudgetProgram, Keypair, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import BN from "bn.js";
import { LAUNCHPAD_PROGRAM, TxVersion, getMainLookupTableCache, getPdaLaunchpadPoolId } from "@raydium-io/raydium-sdk-v2";
import { NATIVE_MINT } from "@solana/spl-token";
import { STD_CURVE, STANDARD, costToBuy } from "../shared/curve";
import { HttpError, SOL_CONFIG, activePlatform, body, connection, getConfigInfo, handle, pk, raydiumFor, txToBase64 } from "./_lib/solana";
import { programStatus, tickerStatus } from "./coins";
import { verifyBuild } from "./_lib/verify";

const PRIORITY_MICROLAMPORTS = Number(process.env.PRIORITY_MICROLAMPORTS || 30_000);
const CU_LIMIT = 500_000;
// The dev buy can take at most 10% of supply.
export const MAX_DEV_BUY_SOL = Math.floor(costToBuy(STD_CURVE, 0.1) * 10) / 10;

export function validateLaunch(b: Record<string, any>) {
  const name = String(b.name ?? "").trim();
  const symbol = String(b.symbol ?? "").trim().replace(/^\$/, "").toUpperCase();
  const uri = String(b.uri ?? "").trim();
  if (!name || name.length > 32) throw new HttpError(400, "Name has to be 1 to 32 characters.");
  if (!/^[A-Z0-9]{1,10}$/.test(symbol)) throw new HttpError(400, "Ticker has to be 1 to 10 letters or digits.");
  if (!/^https:\/\//.test(uri) || uri.length > 200) throw new HttpError(400, "Upload the coin image first.");
  const program = String(b.program ?? "").trim();
  const repo = String(b.repo ?? "").trim();
  const app = String(b.app ?? "").trim();
  if (!program || !repo || !app) throw new HttpError(400, "Add the program, the repo and the app first.");
  const devBuySol = Math.max(0, Number(b.devBuySol || 0));
  if (!(devBuySol <= MAX_DEV_BUY_SOL)) throw new HttpError(400, `The dev buy can be at most ${MAX_DEV_BUY_SOL} SOL (10% of supply).`);
  return { name, symbol, uri, devBuySol, build: { program, repo, app } };
}

export async function buildLaunch(b: Record<string, any>, opts: { mint?: Keypair; skipTicker?: boolean; skipBuild?: boolean } = {}) {
  const owner = pk(b.owner, "owner");
  const v = validateLaunch(b);
  // No deploy, no coin: the build is checked again here, on the server, before any transaction exists.
  if (!opts.skipBuild) {
    const check = await verifyBuild(v.build, owner.toBase58());
    if (!check.ok) {
      const why = [check.program, check.repo, check.app].find((c) => !c.ok)?.reason || "The build did not pass.";
      throw new HttpError(412, `The build did not pass: ${why}`);
    }
    const p = await programStatus(check.program.address);
    if (!p.free) throw new HttpError(409, `This program already backs ${p.by?.name || "another coin"} here. One coin per program.`);
  }
  if (!opts.skipTicker) {
    const t = await tickerStatus(v.symbol);
    if (!t.free) throw new HttpError(409, `$${v.symbol} is still trading here (${t.by?.name || "another coin"}). One coin per ticker.`);
  }
  const conn = connection();
  const [platform, configInfo, raydium] = await Promise.all([activePlatform(), getConfigInfo(), raydiumFor(owner)]);
  if (process.env.PLATFORM_ADMIN && !platform.own) throw new HttpError(503, "DEPLOYED's platform is not live yet. Try again shortly.");

  const mint = opts.mint ?? Keypair.generate();
  const { publicKey: poolId } = getPdaLaunchpadPoolId(LAUNCHPAD_PROGRAM, mint.publicKey, NATIVE_MINT);

  const res = await raydium.launchpad.createLaunchpad({
    programId: LAUNCHPAD_PROGRAM,
    mintA: mint.publicKey,
    name: v.name,
    symbol: v.symbol,
    uri: v.uri,
    decimals: 6,
    migrateType: "cpmm",
    configId: SOL_CONFIG,
    configInfo,
    platformId: new PublicKey(platform.id),
    txVersion: TxVersion.V0,
    slippage: new BN(300), // 3% on the dev buy
    buyAmount: new BN(Math.floor(v.devBuySol * 1e9)),
    createOnly: v.devBuySol <= 0,
    extraSigners: [mint],
    supply: new BN(STANDARD.supplyRaw),
    totalSellA: new BN(STANDARD.totalSellARaw),
    totalFundRaisingB: new BN(STANDARD.raiseLamports),
    totalLockedAmount: new BN(0),
    cliffPeriod: new BN(0),
    unlockPeriod: new BN(0),
  });

  const sdkIx: TransactionInstruction[] = res.builder.allInstructions.filter((ix) => !ix.programId.equals(ComputeBudgetProgram.programId));
  const instructions = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: CU_LIMIT }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: PRIORITY_MICROLAMPORTS }),
    ...sdkIx,
  ];
  const [luts, { blockhash, lastValidBlockHeight }] = await Promise.all([getMainLookupTableCache(conn), conn.getLatestBlockhash("confirmed")]);
  const msg = new TransactionMessage({ payerKey: owner, recentBlockhash: blockhash, instructions }).compileToV0Message(Object.values(luts));
  const tx = new VersionedTransaction(msg);
  tx.sign([mint]);
  const size = tx.serialize().length;
  if (size > 1232) throw new Error(`Launch transaction is too large (${size} bytes). Set the dev buy to 0 and try again.`);

  return { tx, mint: mint.publicKey.toBase58(), poolId: poolId.toBase58(), platformId: platform.id, lastValidBlockHeight };
}

export default handle(async (req) => {
  const b = body(req);
  const out = await buildLaunch(b);
  return { tx: txToBase64(out.tx), mint: out.mint, poolId: out.poolId, platformId: out.platformId, lastValidBlockHeight: out.lastValidBlockHeight };
});
