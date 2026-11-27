import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useWallet } from "@solana/wallet-adapter-react";
import { Eyebrow, Panel, Pill } from "../components/Bits";
import { Addr, CheckLines, Dot, Hash } from "../components/Build";
import { getJSON, postJSON, type BuildCheck, type VerifyResult } from "../lib/api";
import { useSendTx, useSite } from "../lib/site";
import { FEE_RATE, STD_CURVE, SUPPLY_TOKENS, costToBuy, tokensFor } from "../../shared/curve";
import { CHECKS, ECON } from "../../shared/brand";
import { parseRepo } from "../../shared/build";
import { pct, sol, tokens, usd } from "../lib/format";

type Stage = "idle" | "verify" | "upload" | "build" | "sign" | "send" | "confirm" | "register" | "done";
const STAGES: { id: Stage; label: string }[] = [
  { id: "verify", label: "Check the build again" },
  { id: "upload", label: "Upload image and details" },
  { id: "build", label: "Build the launch on DEPLOYED's platform" },
  { id: "sign", label: "Approve in your wallet" },
  { id: "send", label: "Send to Solana" },
  { id: "confirm", label: "Confirm on chain" },
  { id: "register", label: "Save the build" },
];
const MAX_DEV = Math.floor(costToBuy(STD_CURVE, 0.1) * 10) / 10;

type CheckState = { state: "idle" | "running" | "done" | "error"; result?: VerifyResult; key?: string; err?: string };
const MAX_IMG = 1_500_000;

type TickerState = { state: "idle" | "checking" | "free" | "taken" | "error"; by?: { mint: string; name: string } };

function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Could not read the image."));
    r.readAsDataURL(file);
  });
}

export default function Launch() {
  const { publicKey } = useWallet();
  const { openWallet, solUsd, toast } = useSite();
  const sendTx = useSendTx();

  const [program, setProgram] = useState("");
  const [repo, setRepo] = useState("");
  const [app, setApp] = useState("");
  const [check, setCheck] = useState<CheckState>({ state: "idle" });
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [dev, setDev] = useState("0");
  const [ticker, setTicker] = useState<TickerState>({ state: "idle" });
  const [stage, setStage] = useState<Stage>("idle");
  const [err, setErr] = useState<string | null>(null);
  const [launched, setLaunched] = useState<{ mint: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const sym = symbol.trim().replace(/^\$/, "").toUpperCase();
  const devSol = Math.max(0, Number(dev) || 0);
  const devTokens = tokensFor(STD_CURVE, devSol);
  const owner = publicKey?.toBase58() ?? "";
  const buildKey = `${program.trim()}|${parseRepo(repo) ?? repo.trim()}|${app.trim()}|${owner}`;
  const fresh = check.key === buildKey;
  const passed = fresh && check.state === "done" && !!check.result?.check.ok && !check.result.programTaken;
  const res: BuildCheck | null = fresh ? check.result?.check ?? null : null;
  const buildFilled = !!program.trim() && !!repo.trim() && !!app.trim();

  async function runChecks() {
    if (!buildFilled) return;
    const key = buildKey;
    setCheck({ state: "running", key });
    try {
      const q = new URLSearchParams({ program: program.trim(), repo: repo.trim(), app: app.trim(), ...(owner ? { owner } : {}) });
      const r = await getJSON<VerifyResult>(`/api/verify?${q}`);
      setCheck({ state: "done", result: r, key });
    } catch (e: any) {
      setCheck({ state: "error", key, err: String(e?.message || e) });
    }
  }
  const devTooBig = devSol > MAX_DEV;

  // Live ticker check: one coin per ticker.
  useEffect(() => {
    if (!sym) return setTicker({ state: "idle" });
    if (!/^[A-Z0-9]{1,10}$/.test(sym)) return setTicker({ state: "error" });
    setTicker({ state: "checking" });
    const t = setTimeout(() => {
      getJSON<{ free: boolean; by?: { mint: string; name: string } }>(`/api/coins?ticker=${encodeURIComponent(sym)}`)
        .then((r) => setTicker(r.free ? { state: "free" } : { state: "taken", by: r.by }))
        .catch(() => setTicker({ state: "idle" }));
    }, 400);
    return () => clearTimeout(t);
  }, [sym]);

  async function pickFile(f: File | undefined) {
    setImgErr(null);
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setImgErr("Use a PNG, JPG, WEBP or GIF.");
    if (f.size > MAX_IMG) return setImgErr("The image has to be under 1.5 MB.");
    setImage(await readImage(f));
  }

  const ready = passed && !!name.trim() && /^[A-Z0-9]{1,10}$/.test(sym) && ticker.state !== "taken" && !!image && !devTooBig;
  const busy = stage !== "idle" && stage !== "done";

  async function launch() {
    if (!publicKey) return openWallet();
    if (!ready || busy) return;
    setErr(null);
    try {
      const b = { program: program.trim(), repo: repo.trim(), app: app.trim() };
      setStage("verify");
      const v = await getJSON<VerifyResult>(`/api/verify?${new URLSearchParams({ ...b, owner: publicKey.toBase58() })}`);
      if (!v.check.ok || v.programTaken) {
        setCheck({ state: "done", result: v, key: buildKey });
        throw new Error(v.programTaken ? `This program already backs ${v.programTaken.name}. One coin per program.` : "The build did not pass when it was checked again.");
      }
      setStage("upload");
      const up = await postJSON<{ uri: string }>("/api/upload", { name: name.trim(), symbol: sym, description, website: website || v.check.app.url, twitter, telegram, image });
      setStage("build");
      const built = await postJSON<{ tx: string; mint: string }>("/api/build-launch", {
        owner: publicKey.toBase58(),
        name: name.trim(),
        symbol: sym,
        uri: up.uri,
        devBuySol: devSol,
        ...b,
      });
      await sendTx(built.tx, (s) => setStage(s));
      setStage("register");
      let saved = false;
      for (let i = 0; i < 3 && !saved; i++) {
        saved = await postJSON("/api/register", { mint: built.mint, owner: publicKey.toBase58(), ...b })
          .then(() => true)
          .catch(() => new Promise<boolean>((r) => setTimeout(() => r(false), 2500)));
      }
      if (!saved) toast("Launched. The build is saved in a moment.");
      setLaunched({ mint: built.mint });
      setStage("done");
    } catch (e: any) {
      setErr(String(e?.message || e).replace(/^Error: /, ""));
      setStage("idle");
    }
  }

  const stageIndex = STAGES.findIndex((s) => s.id === stage);

  return (
    <main className="page">
      <div className="wrap">
        <div className="page-head">
          <Eyebrow>Launch</Eyebrow>
          <h1 className="h-page">
            Show the <em>build</em> first.
          </h1>
          <p className="lead">
            Program, repo and app go first. When all three pass, the coin form opens and one signature launches it on LaunchLab's standard curve. It graduates with{" "}
            {Math.round(STD_CURVE.raiseSol)} SOL in the pool.
          </p>
        </div>

        <div className="launch-grid">
          <div className="launch-l">
            <Panel title={<><span className="mono step">01</span> Your build</>} aside="checked before anything else" className="build-panel">
              <p className="hint">
                Connect the wallet that holds your program's upgrade key and the coin gets the Dev-verified label. Any wallet can launch if the three checks pass.
              </p>
              <label className="field">
                <span className="field-l">Program ID</span>
                <input className="input mono" value={program} placeholder="Your program's address on Solana mainnet" spellCheck={false} onChange={(e) => setProgram(e.target.value.trim())} />
              </label>
              <div className="row2">
                <label className="field">
                  <span className="field-l">GitHub repo</span>
                  <input className="input mono" value={repo} placeholder="owner/name or github.com link" spellCheck={false} onChange={(e) => setRepo(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">App URL</span>
                  <input className="input mono" value={app} placeholder="https://your.app" spellCheck={false} onChange={(e) => setApp(e.target.value)} />
                </label>
              </div>
              <div className="check-run">
                <button className="btn-ghost" disabled={!buildFilled || check.state === "running"} onClick={runChecks}>
                  {check.state === "running" && fresh ? "Checking…" : fresh && check.state === "done" ? "Run the checks again" : "Run the checks"}
                </button>
                <span className="mono small muted">
                  {passed ? (
                    <span className="pass-c">All three passed. The coin form is open.</span>
                  ) : fresh && check.state === "done" && check.result?.programTaken ? (
                    <span className="fail-c">This program already backs {check.result.programTaken.name}. One coin per program.</span>
                  ) : fresh && check.state === "done" ? (
                    <span className="fail-c">Not yet. Fix what is marked and run it again.</span>
                  ) : fresh && check.state === "error" ? (
                    <span className="fail-c">{check.err}</span>
                  ) : check.key && !fresh && check.state !== "idle" ? (
                    "Something changed. Run the checks again."
                  ) : (
                    `Program on chain, commits in ${CHECKS.repoWindowDays} days, app answering.`
                  )}
                </span>
              </div>
              <CheckLines check={res} running={check.state === "running" && fresh} owner={owner || null} />
            </Panel>

            <div className={`gated${passed ? " open" : ""}`}>
            {!passed && (
              <div className="gate-note mono">
                <Dot tone="dim" /> No deploy, no coin. The coin form opens when the build passes.
              </div>
            )}
            <Panel title={<><span className="mono step">02</span> Your coin</>}>
              <p className="hint">Name, ticker and image go on chain for good once it launches.</p>
              <div className="row2">
                <label className="field">
                  <span className="field-l">Coin name</span>
                  <input className="input" value={name} maxLength={32} placeholder="Name your coin" onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">Ticker</span>
                  <div className="input-wrap">
                    <span className="input-pre">$</span>
                    <input className="input has-pre" value={symbol} maxLength={11} placeholder="TICKER" onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
                  </div>
                  <span className={`field-note t-${ticker.state}`}>
                    {ticker.state === "checking" && "Checking…"}
                    {ticker.state === "free" && `$${sym} is free here`}
                    {ticker.state === "taken" && (
                      <>
                        Still trading here{ticker.by ? <> as <Link to={`/c/${ticker.by.mint}`}>{ticker.by.name}</Link></> : null}. One coin per ticker.
                      </>
                    )}
                    {ticker.state === "error" && "Letters and digits, up to 10."}
                  </span>
                </label>
              </div>
              <label className="field">
                <span className="field-l">
                  Description <span className="dim">(optional)</span>
                </span>
                <textarea className="input" rows={3} maxLength={600} value={description} placeholder="Write a short description" onChange={(e) => setDescription(e.target.value)} />
              </label>
              <div className="field">
                <span className="field-l">Coin image</span>
                <button
                  type="button"
                  className={`drop${drag ? " drag" : ""}${image ? " has" : ""}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  {image ? (
                    <>
                      <img src={image} alt="" />
                      <span>Change image</span>
                    </>
                  ) : (
                    <>
                      <b>Choose a PNG, JPG or WEBP</b>
                      <span className="dim">Square artwork, up to 1.5 MB</span>
                    </>
                  )}
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
                {imgErr && <span className="field-note t-taken">{imgErr}</span>}
              </div>
              <div className="row3">
                <label className="field">
                  <span className="field-l">
                    Website <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={website} placeholder={app.trim() || "Your app is used"} onChange={(e) => setWebsite(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">
                    X <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={twitter} placeholder="https://x.com/…" onChange={(e) => setTwitter(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-l">
                    Telegram <span className="dim">(optional)</span>
                  </span>
                  <input className="input" value={telegram} placeholder="https://t.me/…" onChange={(e) => setTelegram(e.target.value)} />
                </label>
              </div>
            </Panel>

            <Panel title={<><span className="mono step">03</span> Dev buy</>} aside="optional">
              <p className="hint">Bought in the same transaction as the launch, at the opening price. Up to 10% of supply.</p>
              <div className="devbuy">
                <div className="input-wrap devbuy-in">
                  <input className="input mono" inputMode="decimal" value={dev} onChange={(e) => setDev(e.target.value.replace(/[^0-9.]/g, ""))} />
                  <span className="input-post">SOL</span>
                </div>
                <div className="chips">
                  {[0, 0.5, 1, 2, 5, 10].map((v) => (
                    <button key={v} className={`chip${devSol === v ? " on" : ""}`} onClick={() => setDev(String(v))}>
                      {v === 0 ? "None" : `${v} SOL`}
                    </button>
                  ))}
                </div>
              </div>
              <p className={`field-note ${devTooBig ? "t-taken" : ""}`}>
                {devTooBig
                  ? `At most ${MAX_DEV} SOL on this curve.`
                  : devSol > 0
                    ? `About ${tokens(devTokens)} tokens, ${pct(devTokens / SUPPLY_TOKENS, 1)} of supply.`
                    : "No dev buy. You can still buy on the curve after launch like everyone else."}
              </p>
            </Panel>

            </div>
          </div>

          <aside className="launch-r">
            <section className={`bprev${passed ? " ok" : res ? " bad" : ""}`}>
              <div className="bprev-h mono">
                <Dot tone={passed ? "pass" : check.state === "running" && fresh ? "run" : res ? "fail" : "dim"} />
                {passed ? "build passed" : check.state === "running" && fresh ? "checking" : res ? "build failed" : "not checked"}
                <span className="bprev-sym">{sym ? `$${sym}` : "$TICKER"}</span>
              </div>
              <div className="bprev-row">
                <span className="k mono">program</span>
                {res?.program.ok ? <Addr value={res.program.address} n={6} /> : <span className="dim mono">{program ? `${program.slice(0, 6)}…` : "–"}</span>}
              </div>
              <div className="bprev-row">
                <span className="k mono">head</span>
                {res?.repo.last ? <Hash commit={res.repo.last} /> : <span className="dim mono">–</span>}
              </div>
              <div className="bprev-row">
                <span className="k mono">app</span>
                <span className={`mono ${res?.app.ok ? "pass-c" : "dim"}`}>{res?.app.host || app.replace(/^https?:\/\//, "") || "–"}</span>
              </div>
              <div className="bprev-row">
                <span className="k mono">dev</span>
                <span className={`mono ${res?.program.devVerified ? "pass-c" : "dim"}`}>{res?.program.devVerified ? "verified" : res?.program.ok ? "not linked" : "–"}</span>
              </div>
            </section>
            <Panel title="Launch summary" className="summary">
              <dl className="sum">
                <div>
                  <dt>Coin</dt>
                  <dd>{name.trim() || <span className="dim">Name your coin</span>} {sym && <span className="mono brand-c">${sym}</span>}</dd>
                </div>
                <div>
                  <dt>Curve</dt>
                  <dd className="mono">
                    {sol(STD_CURVE.openMcSol, 0)} → {sol(STD_CURVE.gradMcSol, 0)}
                  </dd>
                </div>
                <div>
                  <dt>Trade fee</dt>
                  <dd>
                    <span className="mono">{pct(FEE_RATE, 2)}</span>{" "}
                    <span className="dim">{pct(ECON.protocolFee, 2)} LaunchLab · {pct(ECON.platformFee)} to the treasury</span>
                  </dd>
                </div>
                <div>
                  <dt>Dev buy</dt>
                  <dd className="mono">{devSol > 0 ? sol(devSol, devSol < 1 ? 2 : 1) : "None"}</dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd>
                    <span className="mono">≈ 0.03 SOL</span> <span className="dim">accounts and fees</span>
                  </dd>
                </div>
              </dl>
              <div className="sum-on">
                <span className="k">What's on</span>
                <div className="pills">
                  <Pill>Build checked twice</Pill>
                  <Pill>Ship log on the coin page</Pill>
                  <Pill>Standard curve, on chain</Pill>
                  <Pill>LP burned</Pill>
                  <Pill>One coin per program and ticker</Pill>
                </div>
              </div>

              {stage === "done" && launched ? (
                <div className="done">
                  <b>Deployed. Live on the curve.</b>
                  <Link className="btn-primary wide" to={`/c/${launched.mint}`}>
                    Open your coin <span aria-hidden="true">→</span>
                  </Link>
                </div>
              ) : (
                <button className="btn-primary wide" disabled={(!!publicKey && !ready) || busy} onClick={launch}>
                  {!publicKey ? "Connect a wallet" : busy ? "Launching…" : !passed ? "Pass the checks first" : !name.trim() ? "Name your coin" : !sym ? "Pick a ticker" : !image ? "Add an image" : ticker.state === "taken" ? "Ticker is taken" : "Launch coin"}
                </button>
              )}
              {busy && (
                <ol className="stages">
                  {STAGES.map((s, i) => (
                    <li key={s.id} className={i < stageIndex ? "done" : i === stageIndex ? "on" : ""}>
                      {s.label}
                    </li>
                  ))}
                </ol>
              )}
              {err && <p className="err">{err}</p>}
              <p className="hint small">Your wallet signs once. The server checks the build again, then the coin, its pool and the dev buy are created in that one transaction.</p>
            </Panel>
          </aside>
        </div>
      </div>
    </main>
  );
}
