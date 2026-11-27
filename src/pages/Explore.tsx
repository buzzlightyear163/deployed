import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BuildRow } from "../components/Build";
import { usePoll } from "../lib/hooks";
import { CHECKS } from "../../shared/brand";
import type { Pad, PadCoin } from "../lib/api";

type Sort = "shipped" | "new" | "mc" | "grad";
const SORTS: { id: Sort; label: string }[] = [
  { id: "shipped", label: "Last shipped" },
  { id: "new", label: "Newest" },
  { id: "mc", label: "Market cap" },
  { id: "grad", label: "Near graduation" },
];

function mcOf(c: PadCoin, solUsd = 1) {
  return c.mcUsd ?? (c.mcSol ?? 0) * solUsd;
}

export default function Explore() {
  const { data: pad, error } = usePoll<Pad>("/api/coins", 20_000);
  const [sort, setSort] = useState<Sort>("shipped");
  const [devOnly, setDevOnly] = useState(false);
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    let l = pad?.coins ?? [];
    if (devOnly) l = l.filter((c) => c.build.devVerified);
    const t = q.trim().replace(/^\$/, "").toLowerCase();
    if (t) l = l.filter((c) => c.symbol.toLowerCase().includes(t) || c.name.toLowerCase().includes(t) || c.build.repo.toLowerCase().includes(t));
    const by = {
      shipped: (a: PadCoin, b: PadCoin) => (b.build.lastShippedAt ?? 0) - (a.build.lastShippedAt ?? 0),
      new: (a: PadCoin, b: PadCoin) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
      mc: (a: PadCoin, b: PadCoin) => mcOf(b, 180) - mcOf(a, 180),
      grad: (a: PadCoin, b: PadCoin) => (a.status === "curve" ? 0 : 1) - (b.status === "curve" ? 0 : 1) || b.fill - a.fill,
    }[sort];
    return [...l].sort(by);
  }, [pad, sort, devOnly, q]);

  return (
    <main className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="eyebrow mono">Builds</span>
          <h1 className="h-page">
            Every build that went <em>through</em>.
          </h1>
          <p className="lead">
            Each coin here passed the program, repo and app checks before it launched. The ship log is read again every {CHECKS.shipStaleMin} minutes, so the team that
            pushed or deployed most recently sits on top.
          </p>
        </div>

        <div className="toolbar">
          <div className="tabs" role="tablist">
            {SORTS.map((s) => (
              <button key={s.id} role="tab" aria-selected={sort === s.id} className={`tab${sort === s.id ? " on" : ""}`} onClick={() => setSort(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="toolbar-r">
            <button className={`chip${devOnly ? " on" : ""}`} onClick={() => setDevOnly((v) => !v)} aria-pressed={devOnly}>
              Dev-verified only
            </button>
            <input className="input search" placeholder="Ticker, name or repo" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {pad && pad.coins.length > 0 ? (
          list.length ? (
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
              {list.map((c) => (
                <BuildRow key={c.mint} c={c} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <b>No build matches.</b>
              <button className="btn-ghost small" onClick={() => (setQ(""), setDevOnly(false))}>
                Clear filters
              </button>
            </div>
          )
        ) : (
          <div className="empty">
            <b>{error && !pad ? "Could not read the pad right now." : pad ? "No build has gone through yet." : "Reading the pad…"}</b>
            {pad && (
              <>
                <span className="muted">The first coin that passes all three checks lands here.</span>
                <Link className="btn-primary small" to="/launch">
                  Ship the first coin
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
