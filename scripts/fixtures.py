# Sample data for screenshots only. The sandbox can't reach Solana or GitHub, so the QA pages are fed
# these through Playwright's network interception. None of this ships to the live site.
import json, time, base64, random, hashlib

random.seed(7)
NOW = int(time.time() * 1000)
SOL_USD = 182.4
B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
MIN = 60_000
HOUR = 3_600_000


def b58(seed, n=44):
    h = hashlib.sha256(seed.encode()).digest() * 3
    return "".join(B58[b % 58] for b in h[:n])


def sha(seed):
    return hashlib.sha1(seed.encode()).hexdigest()


def avatar(sym, hue):
    svg = f"""<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl({hue},62%,52%)'/><stop offset='1' stop-color='hsl({(hue+50)%360},60%,24%)'/></linearGradient></defs><rect width='96' height='96' fill='url(#g)'/><text x='48' y='60' font-family='Arial' font-weight='900' font-size='34' text-anchor='middle' fill='white'>{sym[:2]}</text></svg>"""
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()


# symbol, name, hue, repo, app host, dev verified, commits 14d, last commit ago (min), deploy ago (h), status, fill, mc usd, app up
COINS = [
    ("RELAY", "Relay", 152, "relaylabs/relay-router", "relayswap.app", True, 41, 12, 5, "graduated", 1, 1_840_000, True),
    ("SPOOL", "Spool", 200, "spool-so/spool", "spool.so", True, 27, 38, 30, "curve", 0.81, None, True),
    ("TALLY", "Tally", 30, "tallyfi/tally-program", "tally.fi", False, 12, 95, 52, "graduated", 1, 612_000, True),
    ("QUILL", "Quill", 280, "quillhq/quill", "usequill.xyz", True, 64, 160, 9, "curve", 0.46, None, True),
    ("FERRY", "Ferry", 100, "ferrybridge/ferry", "ferry.exchange", True, 9, 420, 76, "curve", 0.22, None, False),
    ("BEACON", "Beacon", 330, "beacon-sol/beacon", "beaconalerts.app", False, 4, 1500, 190, "curve", 0.12, None, True),
]

MSGS = [
    ("fix: route split on thin pools", "mira-dev"),
    ("feat: limit orders on the curve", "jkato"),
    ("perf: batch the RPC reads", "mira-dev"),
    ("chore: bump anchor to 0.31", "ci-bot"),
    ("feat(app): wallet history view", "s0lfern"),
    ("docs: deploy guide for mainnet", "jkato"),
]


def commits(sym, first_ago_min, n=6):
    out = []
    t = NOW - first_ago_min * MIN
    for i in range(n):
        m, a = MSGS[(i + sum(map(ord, sym))) % len(MSGS)]
        s = sha(f"{sym}{i}")
        out.append({"sha": s, "message": m, "author": a, "at": t, "url": f"https://github.com/x/y/commit/{s}"})
        t -= random.randint(2, 30) * HOUR
    return out


def build(i, row):
    sym, name, hue, repo, host, dev, n14, cago, dago, status, fill, mc, up = row
    mint = b58(sym + "mint")
    program = b58(sym + "prog")
    owner = b58(sym + "owner")
    cs = commits(sym, cago)
    deploy_at = NOW - dago * HOUR
    head = cs[0]
    shipped = max(head["at"], deploy_at)
    coin = {
        "mint": mint, "poolId": b58(sym + "pool"), "name": name, "symbol": sym, "image": avatar(sym, hue),
        "creator": owner, "createdAt": NOW - (dago + 30) * HOUR, "platformId": b58("platform"),
        "status": status, "mcSol": None if status != "curve" else 28 + fill * 380, "mcUsd": mc, "fill": fill, "raiseSol": 85, "raisedSol": round(85 * fill, 1),
        "startMcSol": 27.96, "gradMcSol": 410.83, "isStd": True,
        "website": f"https://{host}", "twitter": "https://x.com/example",
        "description": f"{name} on Solana.",
    }
    prog = {"ok": True, "address": program, "loader": "upgradeable", "executable": True, "upgradeAuthority": owner if dev else b58(sym + "auth"),
            "immutable": False, "lastDeploySlot": 340_000_000 - dago * 9000, "lastDeployAt": deploy_at, "devVerified": dev}
    repo_c = {"ok": True, "full": repo, "url": f"https://github.com/{repo}", "fork": sym == "BEACON", "parent": "solana-labs/example" if sym == "BEACON" else None,
              "archived": False, "stars": random.randint(8, 400), "commits": n14, "capped": False, "last": head}
    app = {"ok": up, "url": f"https://{host}/", "host": host, "status": 200 if up else 502, "ms": random.randint(90, 420), **({} if up else {"reason": "The app answered 502."})}
    summary = {
        "build": 142 - i * 9, "launchedAt": coin["createdAt"], "owner": owner, "program": program, "repo": repo, "app": f"https://{host}/", "appHost": host,
        "devVerified": dev, "immutable": False, "commits": n14, "capped": False, "head": head, "lastDeployAt": deploy_at, "lastShippedAt": shipped,
        "appUp": up, "appStatus": app["status"], "appMs": app["ms"], "checkedAt": NOW - 4 * MIN,
    }
    check = {"ok": True, "at": coin["createdAt"], "owner": owner, "program": prog, "repo": repo_c, "app": {**app, "ok": True, "status": 200}}
    record = {"program": program, "repo": repo, "app": f"https://{host}/", "mint": mint, "build": summary["build"], "owner": owner, "launchedAt": coin["createdAt"], "check": check}
    ship = {"mint": mint, "at": NOW - 4 * MIN, "program": prog, "app": app, "repo": repo_c, "commits": cs, "lastShippedAt": shipped}
    return coin, summary, record, ship


BUILDS = [build(i, r) for i, r in enumerate(COINS)]


def pad():
    coins = [{**c, "build": s} for c, s, _, _ in BUILDS]
    coins.sort(key=lambda c: -c["build"]["lastShippedAt"])
    return {
        "at": NOW, "coins": coins,
        "stats": {"builds": len(coins), "devVerified": sum(1 for c in coins if c["build"]["devVerified"]), "commits": sum(c["build"]["commits"] for c in coins),
                  "appsUp": sum(1 for c in coins if c["build"]["appUp"]), "shippedToday": sum(1 for c in coins if NOW - c["build"]["lastShippedAt"] < 24 * HOUR),
                  "graduated": sum(1 for c in coins if c["status"] != "curve"), "lastShippedAt": coins[0]["build"]["lastShippedAt"]},
    }


def config():
    return {"ticker": "DEPLOYED", "ca": None, "x": None, "platform": {"id": b58("platform"), "own": True, "name": "DEPLOYED", "feeRate": 0.01, "creatorFeeRate": 0, "restrictCurveParam": True},
            "ownPlatformExpected": None, "platformAdmin": None, "ruleLive": True, "treasury": None, "protocolFee": 0.0025, "solUsd": SOL_USD}


def verify(url):
    c, s, rec, ship = BUILDS[0]
    chk = json.loads(json.dumps(rec["check"]))
    chk["at"] = NOW
    return {"check": chk, "programTaken": None}


def handle(path, url):
    if path == "coins":
        if "mint=" in url:
            mint = url.split("mint=")[1].split("&")[0]
            for c, s, rec, ship in BUILDS:
                if c["mint"] == mint:
                    return {"coin": c, "build": rec, "ship": ship, "summary": s, "now": NOW}
            return None
        if "ticker=" in url:
            return {"ticker": "X", "free": True}
        return pad()
    if path == "config":
        return config()
    if path == "verify":
        return verify(url)
    return None


if __name__ == "__main__":
    print(json.dumps(pad())[:400])
