import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Avatar, Mc, Panel, Pill, Progress } from "../components/Bits";
import { Addr, CommitIcon, Dot, Hash, ProgramIcon, Tick, buildNo, solscan } from "../components/Build";
import { usePoll, useCopy } from "../lib/hooks";
import { ago, agoShort, date, short, sol } from "../lib/format";
import { BRAND, CHECKS } from "../../shared/brand";
import { shortSha, type BuildRecord, type ShipLog } from "../../shared/build";
import type { Coin, CoinDetail } from "../lib/api";

export default function CoinPage() {
  const { mint = "" } = useParams();
  const { data, error } = usePoll<CoinDetail>(`/api/coins?mint=${mint}`, 30_000);
  const c = data?.coin;

  useEffect(() => {
    if (c?.symbol) document.title = `$${c.symbol} · ${BRAND.name}`;
  }, [c?.symbol]);

  if (error && !data)
    return (
      <main className="page">
        <div className="wrap">
          <div className="empty">
            <b>{error.includes("not on LaunchLab") ? "This coin is not on Raydium LaunchLab." : "Could not load this coin right now."}</b>
            <Link to="/explore">Back to the builds →</Link>
          </div>
        </div>
      </main>
    );
  if (!c || !data)
    return (
      <main className="page">
        <div className="wrap">
          <div className="empty">
            <b>Reading the chain…</b>
          </div>
        </div>
      </main>
    );

  return (
    <main className="page coin">
      <div className="wrap">
        <CoinHead c={c} build={data.build} ship={data.ship} />
        {data.build ? (
          <>
            <BuildCard build={data.build} ship={data.ship} />
            <div className="coin-grid">
              <div className="coin-l">
                <MarketPanel c={c} />
                <ReviewPanel />
              </div>
              <ShipLogPanel build={data.build} ship={data.ship} />
            </div>
          </>
        ) : (
          <div className="empty">
            <b>No build on {BRAND.name}.</b>
            <span className="muted">This coin is on LaunchLab, but it never passed DEPLOYED's checks, so there is no program, repo or app on record for it.</span>
            <Link to="/explore">See the builds that went through →</Link>
          </div>
        )}
      </div>
    </main>
  );
}

function CoinHead({ c, build, ship }: { c: Coin; build: BuildRecord | null; ship: ShipLog | null }) {
  const { copied, copy } = useCopy();
  const dev = (ship?.program ?? build?.check.program)?.devVerified;
  return (
    <div className="coin-head">
      <Avatar coin={c} size={60} />
      <div className="coin-id">
        <div className="coin-t">
          <h1>${c.symbol}</h1>
          <span className="muted">{c.name}</span>
          {build && <Pill tone="pass">Build {buildNo(build.build)} passed</Pill>}
          {build && (dev ? <Pill tone="pass">Dev-verified</Pill> : <Pill tone="dim">Launcher is not the upgrade authority</Pill>)}
          <Pill tone="dim">{c.status === "curve" ? `On the curve · ${Math.round(c.fill * 100)}%` : "Graduated"}</Pill>
        </div>
        <div className="coin-links mono">
          <button className="btn-mini" onClick={() => copy(c.mint)}>
            {copied === c.mint ? "Copied" : `CA ${short(c.mint, 5)}`}
          </button>
          <a className="btn-mini" href={`https://raydium.io/launchpad/token/?mint=${c.mint}`} target="_blank" rel="noreferrer">
            Trade on Raydium
          </a>
          <a className="btn-mini" href={`https://dexscreener.com/solana/${c.mint}`} target="_blank" rel="noreferrer">
            DexScreener
          </a>
          {build && (
            <a className="btn-mini" href={build.check.app.url} target="_blank" rel="noreferrer">
              App
            </a>
          )}
          {build && (
            <a className="btn-mini" href={build.check.repo.url} target="_blank" rel="noreferrer">
              GitHub
            </a>
          )}
          {c.twitter && (
            <a className="btn-mini" href={c.twitter} target="_blank" rel="noreferrer">
              X
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// The signature: the coin as the build that went through, with its hash and program address in view.
function BuildCard({ build, ship }: { build: BuildRecord; ship: ShipLog | null }) {
  const { copied, copy } = useCopy();
  const p = ship?.program ?? build.check.program;
  const repo = ship?.repo ?? build.check.repo;
  const app = ship?.app ?? build.check.app;
  const head = ship?.commits?.[0] ?? repo.last;
  return (
    <section className="bcard">
      <div className="bc-pass">
        <span className="bc-badge">
          <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <b>Passed</b>
          <span className="mono">build {buildNo(build.build)}</span>
          <span className="mono dim">launched {date(build.launchedAt / 1000)}</span>
        </div>
      </div>
      <div className="bc-cell">
        <span className="bc-k mono">
          <ProgramIcon /> Program
        </span>
        <button className="bc-addr mono" onClick={() => copy(p.address)} title="Copy the program ID">
          {p.address}
        </button>
        <span className="bc-sub mono">
          {copied === p.address ? <span className="pass-c">Copied</span> : <>{p.loader === "v4" ? "loader v4" : "upgradeable"}</>}
          {" · "}
          {p.immutable ? "immutable" : <>authority {short(p.upgradeAuthority || "", 4)}</>}
          {" · "}
          <a href={solscan(p.address)} target="_blank" rel="noreferrer">
            Solscan ↗
          </a>
        </span>
      </div>
      <div className="bc-cell">
        <span className="bc-k mono">
          <CommitIcon /> Head
        </span>
        <span className="bc-head">
          <Hash commit={head} />
          <span className="bc-msg">{head?.message || "No commit read yet"}</span>
        </span>
        <span className="bc-sub mono">
          <a href={repo.url} target="_blank" rel="noreferrer">
            {repo.full}
          </a>
          {head && <> · {head.author} · {ago(head.at)} ago</>}
          {repo.fork && <span className="vtag warn">Fork{repo.parent ? ` of ${repo.parent}` : ""}</span>}
        </span>
      </div>
      <div className="bc-cell">
        <span className="bc-k mono">
          <Dot tone={app.ok ? "pass" : "fail"} /> App
        </span>
        <a className="bc-app" href={app.url} target="_blank" rel="noreferrer">
          {app.host}
        </a>
        <span className="bc-sub mono">
          {app.ok ? (
            <>
              <span className="pass-c">up</span> · {app.status} · {app.ms} ms
            </>
          ) : (
            <span className="fail-c">{app.reason || "down"}</span>
          )}
          {ship && <> · checked {agoShort(ship.at)} ago</>}
        </span>
      </div>
    </section>
  );
}

function MarketPanel({ c }: { c: Coin }) {
  if (c.status !== "curve")
    return (
      <section className="panel chart-panel">
        <iframe
          title="Price chart"
          src={`https://dexscreener.com/solana/${c.mint}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=5`}
          loading="lazy"
        />
      </section>
    );
  return (
    <Panel title="On the curve" aside="Raydium LaunchLab">
      <div className="curve-row">
        <div>
          <span className="k">Market cap</span>
          <b className="mono">
            <Mc solValue={c.mcSol} usdValue={c.mcUsd} />
          </b>
        </div>
        <div>
          <span className="k">In the curve</span>
          <b className="mono">{sol(c.raisedSol, 1)}</b>
        </div>
        <div>
          <span className="k">Graduates at</span>
          <b className="mono">{sol(c.raiseSol, 0)}</b>
        </div>
      </div>
      <Progress value={c.fill} tone="pass" />
      <p className="hint">
        {Math.round(c.fill * 100)}% of the way. At {Math.round(c.raiseSol)} SOL the pool moves to Raydium and the LP is burned.
      </p>
      <a className="btn-primary wide" href={`https://raydium.io/launchpad/token/?mint=${c.mint}`} target="_blank" rel="noreferrer">
        Trade on Raydium <span aria-hidden="true">↗</span>
      </a>
    </Panel>
  );
}

// Larp, and labelled as such: no model reviews any coin.
function ReviewPanel() {
  const rows = ["Product", "Code activity", "Docs", "Security"];
  return (
    <section className="panel review">
      <header className="panel-h">
        <h3>
          AI review <span className="vtag larp">Larp</span>
        </h3>
        <span className="panel-aside">concept only</span>
      </header>
      <div className="panel-b">
        <p className="hint">No AI has reviewed this coin. This panel shows where a review and grade would sit. The bars are placeholders and say nothing about the product.</p>
        <div className="rv-rows" aria-hidden="true">
          {rows.map((r) => (
            <div key={r} className="rv-row">
              <span className="mono">{r}</span>
              <span className="rv-bar">
                <i />
              </span>
              <span className="mono dim">–</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type Ev = { at: number; kind: "commit" | "deploy" | "launch"; node: React.ReactNode };

function ShipLogPanel({ build, ship }: { build: BuildRecord; ship: ShipLog | null }) {
  const p = ship?.program ?? build.check.program;
  const launchSlot = build.check.program.lastDeploySlot ?? 0;
  const upgraded = !!p.lastDeploySlot && p.lastDeploySlot > launchSlot;
  const events = useMemo<Ev[]>(() => {
    const ev: Ev[] = [];
    for (const c of ship?.commits ?? (build.check.repo.last ? [build.check.repo.last] : [])) {
      ev.push({
        at: c.at,
        kind: "commit",
        node: (
          <>
            <Hash commit={c} /> <span className="ev-msg">{c.message}</span> <span className="dim mono">{c.author}</span>
          </>
        ),
      });
    }
    if (p.lastDeployAt)
      ev.push({
        at: p.lastDeployAt,
        kind: "deploy",
        node: (
          <>
            <Addr value={p.address} /> {upgraded ? "program upgraded" : "program deployed"} <span className="dim mono">slot {p.lastDeploySlot?.toLocaleString("en-US")}</span>
          </>
        ),
      });
    ev.push({
      at: build.launchedAt,
      kind: "launch",
      node: (
        <>
          <span className="mono pass-c">{buildNo(build.build)}</span> passed all three checks and the coin launched
        </>
      ),
    });
    return ev.sort((a, b) => b.at - a.at);
  }, [ship, build, p, upgraded]);

  const shipped = ship?.lastShippedAt;
  return (
    <aside className="panel shiplog">
      <header className="panel-h">
        <h3>Ship log</h3>
        <span className="panel-aside">{ship ? `read ${agoShort(ship.at)} ago` : "at launch"}</span>
      </header>
      <div className="panel-b">
        <div className="sl-top">
          <div>
            <span className="k">Last shipped</span>
            <b className="mono">{shipped ? `${ago(shipped)} ago` : "–"}</b>
          </div>
          <div>
            <span className="k">Commits · {CHECKS.repoWindowDays}d</span>
            <b className="mono">{(ship?.repo ?? build.check.repo).capped ? "100+" : (ship?.repo ?? build.check.repo).commits}</b>
          </div>
          <div>
            <span className="k">Program</span>
            <b className="mono">{upgraded ? "upgraded" : "as launched"}</b>
          </div>
        </div>
        <div className="sl-checks">
          <div className={`slc ${(ship?.program ?? p).ok ? "ok" : "bad"}`}>
            <Tick state={(ship?.program ?? p).ok ? "ok" : "fail"} /> Program executable
          </div>
          <div className={`slc ${(ship?.repo ?? build.check.repo).ok ? "ok" : "bad"}`}>
            <Tick state={(ship?.repo ?? build.check.repo).ok ? "ok" : "fail"} /> Commits in {CHECKS.repoWindowDays} days
          </div>
          <div className={`slc ${(ship?.app ?? build.check.app).ok ? "ok" : "bad"}`}>
            <Tick state={(ship?.app ?? build.check.app).ok ? "ok" : "fail"} /> App answering
          </div>
        </div>
        <ol className="events">
          {events.map((e, i) => (
            <li key={i} className={`ev ev-${e.kind}`}>
              <span className="ev-t mono">{agoShort(e.at)}</span>
              <span className="ev-dot" aria-hidden="true" />
              <span className="ev-b">
                <span className="ev-k mono">{e.kind}</span>
                {e.node}
              </span>
            </li>
          ))}
        </ol>
        <p className="hint small">
          Read from GitHub and Solana every {CHECKS.shipStaleMin} minutes. Head at launch was <span className="mono">{shortSha(build.check.repo.last?.sha || "") || "–"}</span>.
        </p>
      </div>
    </aside>
  );
}
