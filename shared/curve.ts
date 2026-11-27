// DEPLOYED launch math. Shared by the site (live numbers) and the API (the real launch).
// Raydium LaunchLab constant-product curve, checked against LaunchLab's own pool math.
//
// Every DEPLOYED coin launches on LaunchLab's standard curve: 1B supply, 79.31% sold on the curve,
// 85 SOL raised to graduate. The platform writes this into LaunchLab as an on-chain rule, so no
// coin here launches with an odd supply, a thin raise or a locked team bag.

import { ECON } from "./brand";

export const SUPPLY_TOKENS = 1_000_000_000; // 1B, 6 decimals
export const DECIMALS = 6;
export const HOUR = 3600;
export const DAY = 86_400;

// LaunchLab SOL global config (6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX)
export const LL = {
  configId: "6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX",
  protocolFee: ECON.protocolFee,
};

// What a curve trade pays, all fees in.
export const FEE_RATE = ECON.protocolFee + ECON.platformFee + ECON.creatorFee;

// LaunchLab's standard launch, raw on-chain numbers.
export const STANDARD = {
  supplyRaw: "1000000000000000",
  totalSellARaw: "793100000000000", // 793.1M tokens sold on the curve
  raiseLamports: "85000000000", // 85 SOL raised to graduate
};

// Rule bands written on chain (ppm of supply for the sell rate, lamports for the raise).
// Tight around the standard curve: no shallow raise, no odd supply, no locked team bag.
export const RULE = {
  sellRateMinPpm: 792_500,
  sellRateMaxPpm: 793_700,
  raiseMinLamports: 84_900_000_000,
  raiseMaxLamports: 85_100_000_000,
};

export type Curve = {
  openMcSol: number;
  gradMcSol: number;
  run: number;
  raiseSol: number;
  soldRate: number;
  poolRate: number;
  virtualA: number; // tokens
  virtualB: number; // SOL
};

// A constant-product curve from the share sold and the SOL raised, with the graduation price
// equal to the pool price after migration (raise / tokens left for the pool).
export function curveFromSale(soldRate: number, raiseSol: number): Curve {
  const N = SUPPLY_TOKENS;
  const sold = soldRate * N;
  const pool = N - sold;
  const pGrad = raiseSol / pool;
  // x*y = k with x = A0 - sold, y = B0 + raise, y/x = pGrad, and B0/A0 = p0.
  // Solving: A0 = sold + (B0 + raise) / pGrad and B0 = A0 * p0 with k fixed by both ends.
  // LaunchLab's curve: B0 * A0 = (B0 + raise) * (A0 - sold)  =>  B0 * sold = raise * (A0 - sold).
  // With (B0 + raise) / (A0 - sold) = pGrad: B0 = pGrad * (A0 - sold) - raise.
  // Substituting: (pGrad * (A0 - sold) - raise) * sold = raise * (A0 - sold)
  //   => (A0 - sold) * (pGrad * sold - raise) = raise * sold
  const rest = (raise: number) => (raise * sold) / (pGrad * sold - raise);
  const aRest = rest(raiseSol); // A0 - sold
  const A0 = aRest + sold;
  const B0 = pGrad * aRest - raiseSol;
  const p0 = B0 / A0;
  return {
    openMcSol: p0 * N,
    gradMcSol: pGrad * N,
    run: pGrad / p0,
    raiseSol,
    soldRate,
    poolRate: pool / N,
    virtualA: A0,
    virtualB: B0,
  };
}

export const STD_CURVE = curveFromSale(Number(STANDARD.totalSellARaw) / Number(STANDARD.supplyRaw), Number(STANDARD.raiseLamports) / 1e9);

// SOL it costs to buy a fraction of supply from a fresh curve, fee included.
export function costToBuy(c: Curve, fraction: number, feeRate = FEE_RATE) {
  const a = fraction * SUPPLY_TOKENS;
  if (a >= c.soldRate * SUPPLY_TOKENS) return Infinity;
  const k = c.virtualA * c.virtualB;
  return (k / (c.virtualA - a) - c.virtualB) * (1 + feeRate);
}

// Tokens a buy of `solIn` (fee included) gets from a fresh curve.
export function tokensFor(c: Curve, solIn: number, feeRate = FEE_RATE) {
  if (!(solIn > 0)) return 0;
  const k = c.virtualA * c.virtualB;
  const B = c.virtualB + solIn / (1 + feeRate);
  return Math.min(c.virtualA - k / B, c.soldRate * SUPPLY_TOKENS);
}

// The first coin launched on DEPLOYED's platform, kept live as proof that the platform works.
// Empty until that launch happens. It is not the $DEPLOYED token, which is set with TOKEN_CA.
export const PROOF_LAUNCH = "";

// Ticker and program rule: one coin per ticker and one coin per program while it still trades.
export const WATCH = {
  tickerFreeHours: 24, // a ticker or program frees up after this long with no trades
};
