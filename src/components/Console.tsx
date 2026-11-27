import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "./Bits";
import { Mark } from "./Mark";
import { Dot, Hash, buildNo } from "./Build";
import { usePoll } from "../lib/hooks";
import { agoShort, short } from "../lib/format";
import { CHECKS } from "../../shared/brand";
import { shortSha } from "../../shared/build";
import type { ExampleResult, Pad, PadCoin } from "../lib/api";

// The hero: DEPLOYED's verify run, replayed for the latest builds that went through.
// Before the first coin launches it runs the checks live on LaunchLab itself.

type Line = { k: string; v: string; r: string; ok: boolean; tag?: string };
type Run = {
  key: string;
  title: string;
  build: string;
  cmd: { program: string; repo: string; app: string };
  lines: Line[];
  result: string;
  ok: boolean;
  coin?: PadCoin;
};

function fromCoin(c: PadCoin): Run {
  const b = c.build;
  return {
    key: c.mint,
    title: `$${c.symbol}`,
    build: buildNo(b.build),
    cmd: { program: short(b.program, 4), repo: b.repo, app: b.appHost },
    lines: [
      { k: "program", v: b.program, r: b.lastDeployAt ? `deployed ${agoShort(b.lastDeployAt)} ago` : "executable", ok: true },
      {
        k: "authority",
        v: b.immutable ? "immutable" : b.devVerified ? "= launching wallet" : "held by another wallet",
        r: b.devVerified ? "dev-verified" : "not linked",
        ok: true,
        tag: b.devVerified ? "dev" : undefined,
      },
      { k: "repo", v: `${b.repo} @ ${shortSha(b.head?.sha || "")}`, r: `${b.capped ? "100+" : b.commits} commits / ${CHECKS.repoWindowDays}d`, ok: b.commits > 0 },
      { k: "app", v: b.app.replace(/^https:\/\//, "").replace(/\/$/, ""), r: b.appUp ? `${b.appStatus ?? 200} · ${b.appMs ?? "–"} ms` : "down", ok: b.appUp },
    ],
    result: `build ${buildNo(b.build)} passed · $${c.symbol} ${c.status === "curve" ? `on the curve, ${Math.round(c.fill * 100)}% to graduation` : "graduated to Raydium"}`,
    ok: true,
    coin: c,
  };
}

function fromExample(e: ExampleResult): Run {
  const { program: p, repo: r, app: a } = e.check;
  return {
    key: "example",
    title: e.label,
    build: "example",
    cmd: { program: short(p.address, 4), repo: r.full, app: a.host },
    lines: [
      { k: "program", v: p.address, r: p.ok ? (p.lastDeployAt ? `deployed ${agoShort(p.lastDeployAt)} ago` : "executable") : p.reason || "failed", ok: p.ok },
      { k: "authority", v: p.immutable ? "immutable" : short(p.upgradeAuthority || "", 4), r: "upgrade key", ok: p.ok },
      { k: "repo", v: r.last ? `${r.full} @ ${shortSha(r.last.sha)}` : r.full, r: r.ok ? `${r.capped ? "100+" : r.commits} commits / ${CHECKS.repoWindowDays}d` : r.reason || "failed", ok: r.ok },
      { k: "app", v: a.host, r: a.ok ? `${a.status} · ${a.ms} ms` : a.reason || "down", ok: a.ok },
    ],
    result: e.check.ok ? "example passed · this is the program every coin here launches through" : "example run · one check did not pass right now",
    ok: e.check.ok,
  };
}

const STEP_MS = 520;
const HOLD_MS = 2600;

export function Console() {
  const { data: pad } = usePoll<Pad>("/api/coins", 30_000);
  const none = !!pad && pad.coins.length === 0;
  const { data: example } = usePoll<ExampleResult>(none ? "/api/verify?example=1" : null, 0);

  const runs = useMemo<Run[]>(() => {
    if (pad?.coins.length) return pad.coins.slice(0, 5).map(fromCoin);
    if (example) return [fromExample(example)];
    return [];
  }, [pad, example]);

  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0); // 0 command, 1-4 checks, 5 result, 6 hold
  const [nudge, setNudge] = useState(0); // re-arms the timer while the console is off screen
  const ref = useRef<HTMLDivElement>(null);
  const visible = useRef(true);
  const reduce = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!runs.length) return;
    if (reduce) {
      setStep(6);
      return;
    }
    const t = setTimeout(
      () => {
        if (!visible.current || document.hidden) return setNudge((n) => n + 1); // paused: look again shortly
        if (step < 6) setStep(step + 1);
        else if (runs.length > 1) {
          setIdx((i) => (i + 1) % runs.length);
          setStep(0);
        }
      },
      step === 6 ? HOLD_MS : step === 0 ? STEP_MS * 1.4 : STEP_MS,
    );
    return () => clearTimeout(t);
  }, [step, runs.length, reduce, idx, nudge]);

  const run = runs[idx % Math.max(1, runs.length)];
  const checking = step > 0 && step < 5;

  return (
    <div className="console" ref={ref}>
      <div className="con-bar">
        <span className="con-tab">
          <Mark size={16} />
          deployed verify
        </span>
        <span className="con-state mono">
          {run ? (
            <>
              <Dot tone={step >= 5 ? (run.ok ? "pass" : "fail") : "run"} />
              {run.build === "example" ? "example" : `build ${run.build}`} · {step >= 5 ? (run.ok ? "passed" : "done") : "checking"}
            </>
          ) : (
            <>
              <Dot tone="run" /> reading mainnet
            </>
          )}
        </span>
        <span className="con-net mono">solana mainnet</span>
      </div>

      <div className="con-body">
        <div className="con-log mono" aria-live="off">
          {run ? (
            <>
              <div className="ln ln-cmd">
                <span className="pr">$</span> deployed verify <span className="fl">--program</span> {run.cmd.program} <span className="fl">--repo</span> {run.cmd.repo}{" "}
                <span className="fl">--app</span> {run.cmd.app}
              </div>
              {run.lines.map((l, i) => {
                const shown = step > i;
                const done = step > i + 1 || step >= 5;
                return (
                  <div key={l.k} className={`ln ln-chk${shown ? " on" : ""}${done ? (l.ok ? " ok" : " bad") : ""}`}>
                    <span className="lk">{l.k}</span>
                    <span className="lv">{l.v}</span>
                    <span className="lr">
                      {done ? (
                        <>
                          {l.tag && <b className="ltag">dev-verified</b>}
                          <span className="lr-t">{l.tag ? "" : l.r}</span>
                          <span className="lr-i">{l.ok ? "✓" : "×"}</span>
                        </>
                      ) : shown ? (
                        <span className="spin">checking</span>
                      ) : null}
                    </span>
                  </div>
                );
              })}
              <div className={`ln ln-res${step >= 5 ? " on" : ""}${run.ok ? "" : " bad"}`}>
                <span className="res-bar" />
                {run.result}
              </div>
              {checking && <span className="caret" />}
            </>
          ) : (
            <div className="ln ln-cmd on">
              <span className="pr">$</span> deployed verify <span className="caret" />
            </div>
          )}
        </div>

        <aside className="con-side">
          <div className="cs-h mono">
            <span>Passed builds</span>
            {pad && pad.coins.length > 0 && <Link to="/explore">all {pad.stats.builds} →</Link>}
          </div>
          {pad && pad.coins.length > 0 ? (
            <ol className="cs-list">
              {runs.map((r, i) =>
                r.coin ? (
                  <li key={r.key} className={i === idx % runs.length ? "on" : ""}>
                    <Link to={`/c/${r.coin.mint}`}>
                      <Avatar coin={r.coin} size={30} />
                      <span className="cs-id">
                        <b>{r.title}</b>
                        <span className="mono dim">{r.build}</span>
                      </span>
                      <Hash sha={r.coin.build.head?.sha} />
                      <span className="cs-ago mono">{agoShort(r.coin.build.lastShippedAt)}</span>
                    </Link>
                  </li>
                ) : null,
              )}
            </ol>
          ) : (
            <div className="cs-empty">
              <p>
                <b>The first build lands here.</b> Until then, the log runs the same checks on Raydium LaunchLab, the program every coin here launches through.
              </p>
              <Link className="btn-ghost small" to="/launch">
                Ship the first coin
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
