export function usd(v: number | null | undefined, opts: { exact?: boolean } = {}) {
  if (v == null || !isFinite(v)) return "–";
  if (!opts.exact && v >= 1_000_000) return `$${(v / 1_000_000).toFixed(v >= 10_000_000 ? 1 : 2)}M`;
  if (!opts.exact && v >= 10_000) return `$${(v / 1000).toFixed(v >= 100_000 ? 0 : 1)}K`;
  return `$${Math.round(v).toLocaleString("en-US")}`;
}

export function sol(v: number | null | undefined, digits = 1) {
  if (v == null || !isFinite(v)) return "–";
  return `${v.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits })} SOL`;
}

export function pct(v: number, digits = 0) {
  return `${(v * 100).toFixed(digits)}%`;
}

export function tokens(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
  if (v >= 1000) return `${(v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}K`;
  return Math.round(v).toLocaleString("en-US");
}

export function days(d: number) {
  const r = Math.round(d);
  return `${r} day${r === 1 ? "" : "s"}`;
}

export function short(a: string, n = 4) {
  return a ? `${a.slice(0, n)}…${a.slice(-n)}` : "";
}

export function until(secs: number) {
  if (secs <= 0) return "now";
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (d > 0) return `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

export function ago(ms: number | null) {
  if (!ms) return "–";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d`;
}

export function date(secs: number) {
  return new Date(secs * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Token prices: $1.23, $0.0123, or $0.0₅123 for very small ones (subscript = zeros after the point).
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export function price(v: number | null | undefined, unit = "$") {
  if (v == null || !isFinite(v) || v <= 0) return "–";
  if (v >= 1000) return `${unit}${Math.round(v).toLocaleString("en-US")}`;
  if (v >= 1) return `${unit}${v.toFixed(2)}`;
  if (v >= 0.001) return `${unit}${v.toPrecision(3)}`;
  const zeros = Math.floor(-Math.log10(v));
  const digits = Math.round(v * 10 ** (zeros + 3)).toString().slice(0, 3);
  return `${unit}0.0${String(zeros).split("").map((d) => SUB[Number(d)]).join("")}${digits}`;
}

export function signed(v: number, digits = 2) {
  return `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}`;
}

// Largest unit only: 12m, 3h, 2d.
export function agoShort(ms: number | null) {
  if (!ms) return "–";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
