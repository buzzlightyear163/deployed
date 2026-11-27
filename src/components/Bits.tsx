import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Mark } from "./Mark";
import { useSite } from "../lib/site";
import { useCopy } from "../lib/hooks";
import { short, usd, sol } from "../lib/format";
import { BRAND } from "../../shared/brand";
import type { Coin } from "../lib/api";

export function Avatar({ coin, size = 32 }: { coin: Pick<Coin, "image" | "symbol">; size?: number }) {
  return coin.image ? (
    <img className="ava" src={coin.image} alt="" width={size} height={size} loading="lazy" style={{ width: size, height: size }} />
  ) : (
    <span className="ava ava-txt" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {(coin.symbol || "?").slice(0, 2)}
    </span>
  );
}

export function Pill({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "pass" | "warn" | "fail" | "dim" | "larp" }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow mono">{children}</span>;
}

export function Panel({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <header className="panel-h">
          <h3>{title}</h3>
          {aside && <span className="panel-aside mono">{aside}</span>}
        </header>
      )}
      <div className="panel-b">{children}</div>
    </section>
  );
}

// Market cap in USD when the SOL price is known, SOL otherwise.
export function Mc({ solValue, usdValue }: { solValue: number | null; usdValue?: number | null }) {
  const { solUsd } = useSite();
  if (usdValue != null) return <>{usd(usdValue)}</>;
  if (solValue == null) return <>–</>;
  if (solUsd > 0) return <>{usd(solValue * solUsd)}</>;
  return <>{sol(solValue, 0)}</>;
}

// SOL amount, with USD beside it when the SOL price is known.
export function Sol({ v, digits = 1 }: { v: number; digits?: number }) {
  const { solUsd } = useSite();
  return (
    <>
      {sol(v, digits)}
      {solUsd > 0 && <span className="dim"> · {usd(v * solUsd)}</span>}
    </>
  );
}

export function TokenPill() {
  const { config } = useSite();
  const { copied, copy } = useCopy();
  const ca = config?.ca;
  return (
    <div className="tokenpill" id="token">
      <div className="tokenpill-l">
        <Mark size={24} />
        <b>${BRAND.ticker}</b>
        <span className="muted">The token behind the pad</span>
      </div>
      <div className="tokenpill-r">
        {ca ? (
          <>
            <span className="mono ca-short">{short(ca, 4)}</span>
            <button className="btn-mini" onClick={() => copy(ca)}>
              {copied === ca ? "Copied" : "Copy CA"}
            </button>
            <Link className="btn-mini" to={`/c/${ca}`}>
              Chart
            </Link>
          </>
        ) : (
          <a className="btn-mini" href={config?.x || BRAND.x} target="_blank" rel="noreferrer">
            CA on X
          </a>
        )}
      </div>
    </div>
  );
}

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "pass" }) {
  return (
    <div className={`prog prog-${tone}`} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}
