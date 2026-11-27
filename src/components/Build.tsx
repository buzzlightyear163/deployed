import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Avatar, Mc } from "./Bits";
import { ago, agoShort, short } from "../lib/format";
import { CHECKS } from "../../shared/brand";
import { shortSha, type BuildCheck, type BuildSummary, type Commit } from "../../shared/build";
import type { PadCoin } from "../lib/api";

export const solscan = (a: string) => `https://solscan.io/account/${a}`;

export function buildNo(n: number) {
  return `#${String(n).padStart(4, "0")}`;
}

export function CommitIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="ico">
      <path d="M0 8h4.6M11.4 8H16" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function ProgramIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="ico">
      <path d="M8 1.5 14 5v6l-6 3.5L2 11V5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M2 5l6 3.5L14 5M8 8.5v6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function Hash({ commit, sha }: { commit?: Commit | null; sha?: string }) {
  const s = commit?.sha ?? sha ?? "";
  if (!s) return <span className="hash dim">no commit</span>;
  const inner = (
    <>
      <CommitIcon />
      {shortSha(s)}
    </>
  );
  return commit?.url ? (
    <a className="hash" href={commit.url} target="_blank" rel="noreferrer" title={commit.message}>
      {inner}
    </a>
  ) : (
    <span className="hash">{inner}</span>
  );
}

export function Addr({ value, n = 4, link = true }: { value: string; n?: number; link?: boolean }) {
  const inner = (
    <>
      <ProgramIcon />
      {short(value, n)}
    </>
  );
  return link ? (
    <a className="addr" href={solscan(value)} target="_blank" rel="noreferrer" title={value}>
      {inner}
    </a>
  ) : (
    <span className="addr" title={value}>
      {inner}
    </span>
  );
}

export function Dot({ tone = "pass" }: { tone?: "pass" | "run" | "fail" | "dim" }) {
  return <i className={`sdot sdot-${tone}`} aria-hidden="true" />;
}

export function Tick({ state }: { state: "ok" | "fail" | "run" | "idle" }) {
  return (
    <span className={`tick tick-${state}`} aria-label={state}>
      {state === "ok" ? (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : state === "fail" ? (
        <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      ) : null}
    </span>
  );
}

// The checks of one build as lines: program, authority, repo, app.
export function CheckLines({ check, running = false, owner }: { check: BuildCheck | null; running?: boolean; owner?: string | null }) {
  const st = (ok: boolean | undefined): "ok" | "fail" | "run" | "idle" => (running ? "run" : check == null ? "idle" : ok ? "ok" : "fail");
  const p = check?.program;
  const r = check?.repo;
  const a = check?.app;
  const lines: { k: string; v: ReactNode; s: "ok" | "fail" | "run" | "idle"; tag?: ReactNode }[] = [
    {
      k: "Program",
      s: st(p?.ok),
      v: p ? (
        p.ok ? (
          <>
            <Addr value={p.address} /> executable · {p.loader === "v4" ? "loader v4" : "upgradeable"} · deployed {p.lastDeployAt ? `${agoShort(p.lastDeployAt)} ago` : "–"}
          </>
        ) : (
          p.reason
        )
      ) : (
        "Exists on chain as an executable program"
      ),
    },
    {
      k: "Authority",
      s: running ? "run" : !p?.ok ? "idle" : p.devVerified ? "ok" : "idle",
      v: p?.ok ? (
        p.immutable ? (
          "Immutable. Nobody can upgrade it."
        ) : (
          <>
            <span className="mono">{short(p.upgradeAuthority || "", 4)}</span>
            {p.devVerified ? " is the launching wallet" : owner ? " is not the launching wallet" : " holds the upgrade key"}
          </>
        )
      ) : (
        "Launching wallet holds the upgrade key"
      ),
      tag: p?.ok && p.devVerified ? <span className="vtag">Dev-verified</span> : p?.ok && owner ? <span className="vtag dim">Optional</span> : null,
    },
    {
      k: "Repo",
      s: st(r?.ok),
      v: r ? (
        r.ok ? (
          <>
            <a href={r.url} target="_blank" rel="noreferrer">
              {r.full}
            </a>{" "}
            · {r.capped ? "100+" : r.commits} commit{r.commits === 1 ? "" : "s"} in {CHECKS.repoWindowDays} days · <Hash commit={r.last} />
            {r.fork && <span className="vtag warn">Fork</span>}
          </>
        ) : (
          r.reason
        )
      ) : (
        `Public, with commits in the last ${CHECKS.repoWindowDays} days`
      ),
    },
    {
      k: "App",
      s: st(a?.ok),
      v: a ? (
        a.ok ? (
          <>
            {a.host} · <span className="mono">{a.status}</span> · <span className="mono">{a.ms} ms</span>
          </>
        ) : (
          a.reason
        )
      ) : (
        "Answers on https"
      ),
    },
  ];
  return (
    <ul className="checklines">
      {lines.map((l) => (
        <li key={l.k} className={`cl cl-${l.s}`}>
          <Tick state={l.s} />
          <span className="cl-k mono">{l.k}</span>
          <span className="cl-v">{l.v}</span>
          {l.tag}
        </li>
      ))}
    </ul>
  );
}

export function ShipBadge({ b }: { b: BuildSummary }) {
  return (
    <span className="shipped mono">
      <Dot tone={b.lastShippedAt && Date.now() - b.lastShippedAt < 86_400_000 ? "pass" : "dim"} />
      {b.lastShippedAt ? `shipped ${ago(b.lastShippedAt)} ago` : "not shipped since launch"}
    </span>
  );
}

// One coin as one passed build, the way it shows in lists.
export function BuildRow({ c }: { c: PadCoin }) {
  const b = c.build;
  return (
    <Link to={`/c/${c.mint}`} className="brow">
      <span className="brow-st">
        <Dot tone={b.appUp ? "pass" : "fail"} />
        <span className="mono">{buildNo(b.build)}</span>
      </span>
      <span className="brow-coin">
        <Avatar coin={c} size={34} />
        <span>
          <b>${c.symbol}</b>
          <span className="muted">{c.name}</span>
        </span>
      </span>
      <span className="brow-commit">
        <Hash sha={b.head?.sha} />
        <span className="brow-msg">{b.head?.message || "–"}</span>
      </span>
      <span className="brow-prog">
        <Addr value={b.program} link={false} />
        {b.devVerified ? <span className="vtag">Dev-verified</span> : <span className="vtag dim">Unverified dev</span>}
      </span>
      <span className="brow-app mono">
        <span className={b.appUp ? "pass-c" : "fail-c"}>{b.appUp ? "up" : "down"}</span> {b.appHost}
      </span>
      <span className="brow-ship mono">{b.lastShippedAt ? `${ago(b.lastShippedAt)} ago` : "–"}</span>
      <span className="brow-mc mono">
        {c.status === "curve" ? (
          <span className="curve-mini">
            <i style={{ width: `${Math.round(c.fill * 100)}%` }} />
            <em>{Math.round(c.fill * 100)}%</em>
          </span>
        ) : (
          <Mc solValue={c.mcSol} usdValue={c.mcUsd} />
        )}
      </span>
    </Link>
  );
}
