import { EXAMPLE } from "../shared/brand";
import { parseRepo } from "../shared/build";
import { HttpError, handle } from "./_lib/solana";
import { verifyBuild } from "./_lib/verify";
import { programStatus } from "./coins";
import { PublicKey } from "@solana/web3.js";

// GET ?program=&repo=&app=&owner=  runs the three checks a launch has to pass.
// GET ?example=1                    runs them on LaunchLab itself, for the hero before the first coin launches.
export default handle(async (req, res) => {
  if (req.query.example) {
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=900");
    const check = await verifyBuild({ program: EXAMPLE.program, repo: EXAMPLE.repo, app: EXAMPLE.app }, null, { example: true });
    return { label: EXAMPLE.label, check };
  }
  const program = String(req.query.program || "").trim().slice(0, 60);
  const repo = String(req.query.repo || "").trim().slice(0, 200);
  const app = String(req.query.app || "").trim().slice(0, 200);
  if (!program || !repo || !app) throw new HttpError(400, "Add the program, the repo and the app.");
  if (!parseRepo(repo)) throw new HttpError(400, "Paste the GitHub repo as owner/name or its link.");
  let owner: string | null = null;
  if (req.query.owner) {
    try {
      owner = new PublicKey(String(req.query.owner)).toBase58();
    } catch {
      owner = null;
    }
  }
  res.setHeader("Cache-Control", "no-store");
  const check = await verifyBuild({ program, repo, app }, owner);
  const taken = check.program.ok ? await programStatus(check.program.address).catch(() => null) : null;
  return { check, programTaken: taken && !taken.free ? taken.by : null };
});
