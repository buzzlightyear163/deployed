import { Link } from "react-router-dom";
import { Console } from "../components/Console";
import { BuildRow } from "../components/Build";
import { TokenPill } from "../components/Bits";
import { usePoll } from "../lib/hooks";
import { ago, pct } from "../lib/format";
import { CHECKS, ECON } from "../../shared/brand";
import { STD_CURVE } from "../../shared/curve";
import type { Pad } from "../lib/api";

const PIPE = [
  {
    n: "01",
    k: "Program",
    t: "On chain, executable",
    d: "The program ID has to exist on Solana mainnet as an executable program you can still ship to. Core programs and big protocols are blocked.",
    reads: "getAccountInfo · programdata",
    extra: "Dev-verified when the launching wallet holds the upgrade key.",
  },
  {
    n: "02",
    k: "Repo",
    t: `Commits in ${CHECKS.repoWindowDays} days`,
    d: `A public GitHub repo, not archived, with at least one commit in the last ${CHECKS.repoWindowDays} days. Forks pass but carry a label.`,
    reads: `GET /repos/{repo}/commits?since=${CHECKS.repoWindowDays}d`,
    extra: "The newest commit hash goes on the coin page.",
  },
  {
    n: "03",
    k: "App",
    t: "Live and answering",
    d: `A public https URL that answers within ${CHECKS.appTimeoutMs / 1000} seconds. Socials, GitHub pages and charts don't count as an app.`,
    reads: "GET https://your.app",
    extra: `Pinged again every ${CHECKS.shipStaleMin} minutes after launch.`,
  },
];

const LEDGER = [
  { bad: "Roadmap in a tweet", good: "A program on Solana before the coin exists. No program ID, no launch transaction.", tag: "Program check" },
  { bad: "Anyone can claim any product", good: "Dev-verified when the launching wallet is the program's upgrade authority. Everyone else is labelled.", tag: "Dev-verified" },
  { bad: "GitHub link to a dead repo", good: `At least one commit in the last ${CHECKS.repoWindowDays} days, and the newest hash shown on the coin.`, tag: "Repo check" },
  { bad: "Website gone two days later", good: `The app answers before launch and is pinged every ${CHECKS.shipStaleMin} minutes after.`, tag: "App check" },
  { bad: "Dev goes quiet after the pump", good: "Every coin carries a ship log: last commits, last program deploy, app status.", tag: "Ship log" },
  { bad: "Ten coins on one repo", good: "One coin per program and one coin per ticker while it trades.", tag: "No recycling" },
];

export default function Home() {
  const { data: pad } = usePoll<Pad>("/api/coins", 30_000);
  const s = pad?.stats;
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-grid" aria-hidden="true" />
        <div className="wrap hero-in">
          <div className="hero-meta mono">
            <span className="hm-live">
              <i className="live-dot" /> Live on Solana
            </span>
            <span className="hm-sep" />
            <span>Raydium LaunchLab</span>
            <span className="hm-sep hm-x" />
            <span className="hm-x">{s && s.lastShippedAt ? `last ship ${ago(s.lastShippedAt)} ago` : "3 checks before every launch"}</span>
          </div>
          <h1 className="hero-title">
            No <em>deploy</em>,
            <br />
            no coin.
          </h1>
          <p className="hero-lead">
            A launchpad that only opens for teams that shipped. A live Solana program, a public repo with fresh commits and an app that answers. All three are checked
            before the coin exists.
          </p>
          <div className="hero-cta">
            <Link className="btn-primary" to="/launch">
              Ship a coin <span aria-hidden="true">→</span>
            </Link>
            <Link className="btn-ghost" to="/explore">
              See the builds
            </Link>
          </div>
          <Console />
          <div className="strip mono">
            <div>
              <b>{s ? s.builds : "–"}</b>
              <span>builds passed</span>
            </div>
            <div>
              <b>{s ? s.devVerified : "–"}</b>
              <span>dev-verified</span>
            </div>
            <div>
              <b>{s ? s.commits.toLocaleString("en-US") : "–"}</b>
              <span>commits in {CHECKS.repoWindowDays} days</span>
            </div>
            <div>
              <b>{s ? `${s.appsUp}/${s.builds}` : "–"}</b>
              <span>apps answering</span>
            </div>
            <div>
              <b>{s ? s.shippedToday : "–"}</b>
              <span>shipped today</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="checks">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow mono">The gate</span>
            <h2 className="h-sec">
              Three checks. Before the coin <em>exists</em>.
            </h2>
            <p className="sec-lead">
              The launch transaction is only built after all three pass, and the server runs them again on its own before it builds it. A failed check is a closed door,
              not a warning.
            </p>
          </div>
          <div className="pipe">
            {PIPE.map((p) => (
              <article key={p.k} className="pipe-node">
                <div className="pn-top">
                  <span className="pn-n mono">{p.n}</span>
                  <span className="pn-k mono">{p.k}</span>
                  <span className="pn-ok" aria-hidden="true">
                    ✓
                  </span>
                </div>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
                <code className="pn-reads">{p.reads}</code>
                <p className="pn-extra">{p.extra}</p>
              </article>
            ))}
            <article className="pipe-node pipe-end">
              <div className="pn-top">
                <span className="pn-n mono">04</span>
                <span className="pn-k mono">Launch</span>
              </div>
              <h3>Then the coin</h3>
              <p>
                One signature creates the coin, its pool and your dev buy on LaunchLab's standard curve. It opens at about {Math.round(STD_CURVE.openMcSol)} SOL and graduates
                with {Math.round(STD_CURVE.raiseSol)} SOL in the pool.
              </p>
              <Link className="btn-primary small" to="/launch">
                Run the checks <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="sec sec-now">
        <div className="wrap now">
          <div className="now-l">
            <span className="eyebrow mono">Why now</span>
            <p className="now-big">
              Solana put a playground in the browser. Learn, build and deploy a program in one tab, with an AI agent next to the code.
            </p>
            <p className="now-small">
              Shipping a program takes an afternoon now. A ticker without a product has no excuse left, and a team that did ship deserves a pad where that is the first
              thing a trader sees.
            </p>
            <div className="now-src mono">
              <a href="https://playground.solana.com" target="_blank" rel="noreferrer">
                playground.solana.com
              </a>
              <a href="https://crypto.news/solana-introduces-ai-powered-playground-for-blockchain-developers/" target="_blank" rel="noreferrer">
                crypto.news
              </a>
              <a href="https://kucoin.com/news/flash/solana-launches-ai-assisted-playground-for-on-chain-development" target="_blank" rel="noreferrer">
                KuCoin News
              </a>
            </div>
          </div>
          <div className="now-r mono" aria-hidden="true">
            <div className="tl">
              <span className="tl-t">playground</span>
              <span className="tl-l">anchor build</span>
              <span className="tl-r pass-c">ok</span>
            </div>
            <div className="tl">
              <span className="tl-t">playground</span>
              <span className="tl-l">solana program deploy</span>
              <span className="tl-r pass-c">ok</span>
            </div>
            <div className="tl">
              <span className="tl-t">git</span>
              <span className="tl-l">push origin main</span>
              <span className="tl-r pass-c">ok</span>
            </div>
            <div className="tl">
              <span className="tl-t">vercel</span>
              <span className="tl-l">deploy --prod</span>
              <span className="tl-r pass-c">ok</span>
            </div>
            <div className="tl tl-last">
              <span className="tl-t">deployed</span>
              <span className="tl-l">verify && launch</span>
              <span className="tl-r">
                <span className="caret" />
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow mono">Trenches vs DEPLOYED</span>
            <h2 className="h-sec">
              Proof, not <em>promises</em>.
            </h2>
          </div>
          <div className="ledger">
            {LEDGER.map((r) => (
              <div key={r.tag} className="lg-row">
                <span className="lg-bad">{r.bad}</span>
                <span className="lg-arrow mono" aria-hidden="true">
                  →
                </span>
                <span className="lg-good">{r.good}</span>
                <span className="lg-tag mono">{r.tag}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head row">
            <div>
              <span className="eyebrow mono">Builds</span>
              <h2 className="h-sec">
                Last <em>shipped</em> first.
              </h2>
            </div>
            <Link className="btn-ghost small" to="/explore">
              All builds <span aria-hidden="true">→</span>
            </Link>
          </div>
          {pad && pad.coins.length > 0 ? (
            <div className="blist">
              <div className="brow brow-head mono">
                <span>Build</span>
                <span>Coin</span>
                <span>Newest commit</span>
                <span>Program</span>
                <span>App</span>
                <span>Shipped</span>
                <span>Market</span>
              </div>
              {pad.coins.slice(0, 6).map((c) => (
                <BuildRow key={c.mint} c={c} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <b>{pad ? "No build has gone through yet." : "Reading the pad…"}</b>
              {pad && (
                <>
                  <span className="muted">The first coin that passes all three checks shows up here, with its commit hash and program address.</span>
                  <Link className="btn-primary small" to="/launch">
                    Ship the first coin
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow mono">Live vs larp</span>
            <h2 className="h-sec">
              What runs, and what <em>doesn't</em>.
            </h2>
          </div>
          <div className="truth">
            <div className="truth-col">
              <div className="truth-h">
                <span className="sdot sdot-pass" /> Runs live
              </div>
              <ul>
                <li>Program check and upgrade authority, read from Solana</li>
                <li>Repo check on GitHub's public API</li>
                <li>App check from our own server</li>
                <li>Ship log on every coin, read again every {CHECKS.shipStaleMin} minutes</li>
                <li>Builds sorted by last shipped</li>
                <li>One coin per program and per ticker</li>
                <li>Standard curve and burned LP, written into LaunchLab on chain</li>
              </ul>
            </div>
            <div className="truth-col larp">
              <div className="truth-h">
                <span className="vtag larp">Larp</span> Concept only
              </div>
              <ul>
                <li>AI review and grade of the product. No model reads any coin today. Coin pages show it as a labelled placeholder.</li>
              </ul>
              <p className="muted small">
                The checks prove that a product exists and that someone is still working on it. They don't prove that it is good. Read the code before you ape.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sec-end">
        <div className="wrap">
          <TokenPill />
          <div className="end">
            <h2 className="h-sec">
              Shipped something? <em>Launch</em> it.
            </h2>
            <p className="sec-lead">
              Program, repo, app. Three fields, three checks, one signature. Trades pay {pct(ECON.platformFee)} to the treasury and the LP is burned at graduation.
            </p>
            <div className="hero-cta">
              <Link className="btn-primary" to="/launch">
                Ship a coin <span aria-hidden="true">→</span>
              </Link>
              <Link className="btn-ghost" to="/docs">
                Read the docs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
