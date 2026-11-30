// DEPLOYED: who we are, what a launch pays, and what a build has to show before it can launch.
// Shared by the site and the API. Change a number here and every page follows.

export const BRAND = {
  name: "DEPLOYED", // wordmark and the platform name on chain
  ticker: "DEPLOYED",
  tagline: "No deploy, no coin.",
  domain: "deployedpad.fun",
  x: "https://x.com/DeployedPad",
  xHandle: "@DeployedPad",
  ca: "HB7CaSPyGJD3wSZ65Dyy7PQQceMwnGxmZJSMd7fb1SUN", // the $DEPLOYED token. TOKEN_CA in Vercel overrides it
};

// What a launch on DEPLOYED's platform pays.
export const ECON = {
  platformFee: 0.01, // 1% of every curve trade, to the treasury
  creatorFee: 0,
  protocolFee: 0.0025, // LaunchLab's own fee
  lp: { burn: 1, platform: 0, creator: 0 }, // graduated LP is burned for good
};

// The checks every launch has to pass. The same numbers run in /api/verify and on the site.
export const CHECKS = {
  repoWindowDays: 14, // the repo needs at least one commit in this window
  appTimeoutMs: 7000, // the app has this long to answer
  shipStaleMin: 20, // a coin's ship log is read again after this many minutes
};

// The example build the hero runs live before the first coin launches here:
// LaunchLab itself, the program every DEPLOYED coin launches through.
export const EXAMPLE = {
  label: "Raydium LaunchLab",
  program: "LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj",
  repo: "raydium-io/raydium-sdk-V2",
  app: "https://raydium.io/launchpad/",
};

// Loaders the program check reads. A launch needs a program someone deployed and can still ship to.
export const LOADERS = {
  upgradeable: "BPFLoaderUpgradeab1e11111111111111111111111",
  v4: "LoaderV411111111111111111111111111111111111",
  legacy: ["BPFLoader2111111111111111111111111111111111", "BPFLoader1111111111111111111111111111111111"],
  native: "NativeLoader1111111111111111111111111111111",
};

// Programs nobody can launch a coin on here: Solana's core programs and the big protocols.
// A coin on DEPLOYED has to point at its own product.
export const BLOCKED_PROGRAMS = new Set([
  "LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj", // Raydium LaunchLab
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8", // Raydium AMM v4
  "CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C", // Raydium CPMM
  "CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK", // Raydium CLMM
  "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4", // Jupiter
  "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc", // Orca Whirlpools
  "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P", // pump.fun
  "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA", // PumpSwap
  "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s", // Metaplex Token Metadata
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", // Token program
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", // Token-2022
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL", // Associated token accounts
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr", // Memo
  "ComputeBudget111111111111111111111111111111",
  "11111111111111111111111111111111", // System program
]);

// App URLs that are not a product: socials, code hosts, charts and launchpads.
export const BLOCKED_APP_HOSTS = [
  "github.com",
  "gitlab.com",
  "x.com",
  "twitter.com",
  "t.me",
  "telegram.me",
  "discord.gg",
  "discord.com",
  "dexscreener.com",
  "birdeye.so",
  "pump.fun",
  "raydium.io",
  "solscan.io",
  "linktr.ee",
  "youtube.com",
  "youtu.be",
  "medium.com",
  "instagram.com",
  "tiktok.com",
];
