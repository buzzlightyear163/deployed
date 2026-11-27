# DEPLOYED

No deploy, no coin. A launchpad on Raydium LaunchLab where a coin only launches if its team shipped something real:

- **Program.** The program ID exists on Solana mainnet as an executable program (upgradeable loader or loader v4). Core programs and big protocols are blocked. When the launching wallet is the program's upgrade authority, the coin is **Dev-verified**.
- **Repo.** A public GitHub repo, not archived, with at least one commit in the last 14 days. Forks pass with a label.
- **App.** A public https URL that answers within 7 seconds. Socials, code hosts and charts don't count.

All three are checked on the launch page and again on the server before the launch transaction is built. After launch every coin keeps a **ship log** (newest commits, last program deploy, app status), read again every 20 minutes, and the builds list is sorted by last shipped.

Larp, and labelled as such on the site: the AI review and grade of each product.

## How it is built

- `src/` Vite + React site: home with the verify console, builds (explore), coin page with build card and ship log, launch, docs, setup.
- `shared/brand.ts` name, fees, check windows, the example build, blocked programs and app hosts. `shared/build.ts` the build types. `shared/curve.ts` LaunchLab's standard curve and its on-chain rule bands.
- `api/` Vercel functions (9 of the 12 Hobby allows). Transactions are built server-side with `@raydium-io/raydium-sdk-v2`; the user's wallet signs.
  - `verify` runs the three checks (`?program=&repo=&app=&owner=`), or the example on LaunchLab itself (`?example=1`).
  - `build-launch` checks the build again, then builds the coin on DEPLOYED's platform (one coin per program and per ticker), optional dev buy.
  - `register` saves the build once the coin is on chain (creator has to match). `coins` lists builds, `?mint=` one coin with its ship log, `?ticker=` the ticker check.
  - `upload`, `send`, `config`, `setup`, `selftest` as in the MOAT engine. `selftest` also runs the checks on LaunchLab so a broken RPC or GitHub shows up.

## Environment

| Variable | What |
| --- | --- |
| `RPC_URL` | Solana RPC. A Helius key works (full link or just the key). |
| `GITHUB_TOKEN` | A GitHub token with no scopes. Without it GitHub allows 60 calls an hour, shared by every visitor. |
| `BLOB_READ_WRITE_TOKEN` | Set automatically when a Vercel Blob store is connected. Builds and ship logs live there. |
| `PLATFORM_ADMIN` | Wallet that ran `/setup`. Launches go through DEPLOYED's platform. |
| `TREASURY` | Optional. Treasury wallet shown in the docs (defaults to `PLATFORM_ADMIN`). |
| `TOKEN_CA` | $DEPLOYED contract address. |
| `X_URL` | X profile link. |
| `SITE_URL` | Public site URL, used in token metadata. |

## Own platform

1. Open `/setup` with the wallet that should receive the platform fees and approve once.
2. Set `PLATFORM_ADMIN` in Vercel to that wallet and redeploy.

## Screenshots

`python3 scripts/shoot.py / /explore /launch /docs` takes desktop and mobile shots into `qa/` with sample data from `scripts/fixtures.py` (the sandbox can't reach Solana or GitHub). `python3 scripts/interact.py` shows the launch page with a checked build. `python3 scripts/brand_assets.py` makes the favicon, mark and og image.
