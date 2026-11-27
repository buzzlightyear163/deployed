import { Link } from "react-router-dom";
import { TokenPill } from "../components/Bits";
import { useSite } from "../lib/site";
import { pct, short, sol } from "../lib/format";
import { BRAND, CHECKS, ECON } from "../../shared/brand";
import { FEE_RATE, STD_CURVE, WATCH } from "../../shared/curve";

const NAV = [
  ["how", "How it works"],
  ["checks", "The three checks"],
  ["dev", "Dev-verified"],
  ["ship", "Ship log"],
  ["rules", "Rules"],
  ["fees", "Fees and curve"],
  ["larp", "Live vs larp"],
  ["limits", "What it doesn't prove"],
  ["faq", "FAQ"],
];

const FAQ = [
  {
    q: "My program is on devnet. Can I launch?",
    a: "No. The program has to be on Solana mainnet. Deploying a small program to mainnet costs a little SOL for rent, and that is the point: it shows up where traders can read it.",
  },
  {
    q: "Can I launch with someone else's program?",
    a: "The checks would pass, but the coin is labelled: the launching wallet is not the upgrade authority, and that shows on the coin, in every list and in the hero. Core programs and big protocols are blocked outright.",
  },
  {
    q: "My repo is private.",
    a: "It has to be public. The commit count and the newest hash are read from GitHub's public API, and anyone can open the repo from the coin page.",
  },
  {
    q: "What happens if the team stops shipping after launch?",
    a: "The coin stays live on its curve or its Raydium pool, since nobody can stop a token. Its ship log shows it: the last commit and deploy age, failed checks marked red, and it sinks in the builds list, which is sorted by last shipped.",
  },
  {
    q: "Is the AI review real?",
    a: "No. It is a concept and is labelled Larp everywhere it appears. No model reads any coin.",
  },
];

export default function Docs() {
  const { config } = useSite();
  return (
    <main className="page">
      <div className="wrap docs">
        <aside className="docs-nav mono">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </aside>
        <article className="docs-body">
          <span className="eyebrow mono">Docs</span>
          <h1 className="h-page">
            How a coin gets <em>deployed</em>.
          </h1>
          <p className="lead">
            {BRAND.name} is a launchpad on Raydium LaunchLab with one rule: no deploy, no coin. A coin only launches after its program, its repo and its app pass three
            checks, and every coin keeps showing what its team ships after launch.
          </p>

          <section id="how">
            <h2>How it works</h2>
            <ol className="docs-steps">
              <li>
                <b>Submit the build.</b> Program ID, GitHub repo and app URL on the launch page.
              </li>
              <li>
                <b>Run the checks.</b> Solana, GitHub and the app are read live. Each check passes or shows why it didn't.
              </li>
              <li>
                <b>Fill in the coin.</b> The coin form opens only when all three pass.
              </li>
              <li>
                <b>Sign once.</b> The server runs the checks again on its own. Only then does it build the launch transaction: coin, pool and optional dev buy in one
                signature.
              </li>
              <li>
                <b>The build is saved.</b> It gets a build number, and its ship log starts.
              </li>
            </ol>
          </section>

          <section id="checks">
            <h2>The three checks</h2>
            <div className="docs-check">
              <h3>
                <span className="mono">01</span> Program
              </h3>
              <ul>
                <li>The address exists on Solana mainnet and is an executable program.</li>
                <li>Deployed with the upgradeable loader or loader v4. Built-in and legacy-loader programs don't count.</li>
                <li>Not retracted, and not on the blocked list (LaunchLab, Raydium, Jupiter, Orca, pump.fun, Metaplex, the token programs and Solana's core programs).</li>
                <li>Read with getAccountInfo on the program and its programdata account: last deploy slot and the upgrade authority.</li>
              </ul>
            </div>
            <div className="docs-check">
              <h3>
                <span className="mono">02</span> Repo
              </h3>
              <ul>
                <li>A public GitHub repo, not archived.</li>
                <li>At least one commit in the last {CHECKS.repoWindowDays} days on the default branch.</li>
                <li>Forks pass, and the coin page says what they were forked from.</li>
                <li>Read from GitHub's public API: the repo, then its commits since {CHECKS.repoWindowDays} days ago.</li>
              </ul>
            </div>
            <div className="docs-check">
              <h3>
                <span className="mono">03</span> App
              </h3>
              <ul>
                <li>A public https URL that answers with a 2xx or 3xx within {CHECKS.appTimeoutMs / 1000} seconds. A bot wall from Cloudflare or Vercel in front of a live app counts as an answer.</li>
                <li>Socials, code hosts, charts and launchpads don't count: GitHub, X, Telegram, Discord, DexScreener, Birdeye, pump.fun, Raydium, Solscan, Linktree and video sites.</li>
                <li>The domain has to point at a public server. One request goes out from our server, and nothing else is read.</li>
              </ul>
            </div>
          </section>

          <section id="dev">
            <h2>Dev-verified</h2>
            <p>
              A Solana program has an upgrade authority: the one wallet that can ship new versions of it. When the wallet that launches the coin is that wallet, the coin
              is <b>Dev-verified</b>. It is the strongest link between a coin and a product that the chain can show, and it can't be faked by pasting an address.
            </p>
            <p>
              It is optional. A team that deploys from one wallet and launches from another still passes, and the coin says that the launcher is not the upgrade authority.
              An immutable program has no authority, so it can't be Dev-verified.
            </p>
          </section>

          <section id="ship">
            <h2>Ship log</h2>
            <p>
              Every coin page keeps reading the build after launch, every {CHECKS.shipStaleMin} minutes: the newest commits with their hashes, the program's last deploy
              slot (and whether it was upgraded since launch), and whether the app still answers. The builds list is sorted by <b>last shipped</b>, the newest of the last
              commit and the last program deploy.
            </p>
          </section>

          <section id="rules">
            <h2>Rules</h2>
            <ul>
              <li>
                <b>One coin per program.</b> A program can't back a second coin while the first has traded in the last {WATCH.tickerFreeHours} hours.
              </li>
              <li>
                <b>One coin per ticker</b>, on the same terms.
              </li>
              <li>
                <b>Checked twice.</b> On the launch page, and again on the server right before the transaction is built.
              </li>
              <li>
                <b>Only launches with a build show here.</b> A coin created on the platform some other way never got a build, so it never appears on {BRAND.name}.
              </li>
            </ul>
          </section>

          <section id="fees">
            <h2>Fees and curve</h2>
            <dl className="docs-dl">
              <div>
                <dt>Trade fee on the curve</dt>
                <dd>
                  <span className="mono">{pct(FEE_RATE, 2)}</span>: {pct(ECON.protocolFee, 2)} to LaunchLab and {pct(ECON.platformFee)} to the {BRAND.name} treasury
                </dd>
              </div>
              <div>
                <dt>Curve</dt>
                <dd>
                  LaunchLab's standard curve: 1B supply, {pct(STD_CURVE.soldRate, 1)} sold on the curve, opens at about <span className="mono">{sol(STD_CURVE.openMcSol, 0)}</span>{" "}
                  and graduates at about <span className="mono">{sol(STD_CURVE.gradMcSol, 0)}</span> market cap with <span className="mono">{sol(STD_CURVE.raiseSol, 0)}</span> in the
                  pool
                </dd>
              </div>
              <div>
                <dt>On chain</dt>
                <dd>The curve is written into LaunchLab as a rule on {BRAND.name}'s platform, so the program itself refuses odd supplies, thin raises and locked team bags</dd>
              </div>
              <div>
                <dt>LP at graduation</dt>
                <dd>Burned, all of it</dd>
              </div>
              <div>
                <dt>Treasury</dt>
                <dd className="mono">{config?.treasury ? short(config.treasury, 6) : "set at launch"}</dd>
              </div>
            </dl>
          </section>

          <section id="larp">
            <h2>Live vs larp</h2>
            <p>
              Live: the three checks, Dev-verified, the ship log, the builds list sorted by last shipped, one coin per program and ticker, and the curve rule on chain.
            </p>
            <p>
              <span className="vtag larp">Larp</span> The AI review and grade of each product is a concept. No model reads any coin, and coin pages show it as a labelled
              placeholder.
            </p>
          </section>

          <section id="limits">
            <h2>What it doesn't prove</h2>
            <p>
              The checks prove that a product exists and that someone is still working on it. They don't prove that the product is good, that the code is safe, or that
              the team won't sell. A repo can get empty commits and a program can be a hello world. Open the repo, use the app and read the program before you buy.
            </p>
          </section>

          <section id="faq">
            <h2>FAQ</h2>
            <div className="faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <div className="docs-end">
            <TokenPill />
            <Link className="btn-primary" to="/launch">
              Ship a coin <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
