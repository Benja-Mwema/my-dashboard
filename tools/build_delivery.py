"""Build Render's static publish directory from the current snapshot checkout."""
import hashlib
import json
import re
import shutil
import struct
import subprocess
from html import escape
from pathlib import Path

if __package__:
    from .delivery.scope import assert_eligible
else:
    from delivery.scope import assert_eligible
from string import Template

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "dist"
TEMPLATES = ROOT / "tools" / "delivery"


def write_json(path, data):
    path.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def payload(directory, key, kind, data):
    raw = json.dumps(data, separators=(",", ":"), allow_nan=False).encode()
    path = f"{key}-{kind}-{hashlib.sha256(raw).hexdigest()[:24]}.json"
    (directory / path).write_bytes(raw)
    return path



def candle_digest(rows):
    # Match DataView.setFloat64 (big endian) in the browser, including decimal prices.
    h = hashlib.sha256()
    for row in rows:
        if set(row) != {"time", "open", "high", "low", "close"}:
            return None  # unknown schema always requires a fresh full payload
        h.update(struct.pack(">5d", *(row[k] for k in ("time","open","high","low","close"))))
    return h.hexdigest()


def prepare_clients():
    # Only transform the delivery copy. Leave analysis, replay and local engines intact.
    clients = "audcad cadjpy cluster dax40 eurjpy eurusd fx-h1-pairs gbpjpy gbpusd index-candidates usdjpy ws30"
    timer = r"setInterval\(\(\)=>\{if\(!document\.hidden[^;\n]*?\)(?:load|refreshFeatures)\(\);\},(?:15\*60\*1000|15\*60000|900000)\);"
    for stem in clients.split():
        path = OUTPUT / (stem + ".js")
        js, count = re.subn(timer, "", path.read_text(encoding="utf8"))
        if count != 1:
            raise ValueError("Review snapshot refresh timer in " + stem)
        js = re.sub(r"fetch\((evidence|name|\$\('dataset'\)\.value|'ws30-data\.json'|'ws30-intrabar\.json'),",
                    r"window.AurumDelivery.snapshot(\1,", js)
        js = js.replace("Snapshot refreshed every 15 minutes", "Research snapshot loaded on request")
        js = js.replace("Published snapshot · refreshes every 15 minutes", "Published snapshot · reload to refresh")
        path.write_text(js, encoding="utf8")
    path = OUTPUT / "aurum-charts-v3.js"
    js = path.read_text(encoding="utf8")
    js = js.replace("browser checks every minute", "browser checks every 15 minutes")
    old = "await AurumDelivery.read(filename)"
    if js.count(old) != 1:
        raise ValueError("Review current context loader")
    path.write_text(js.replace(old, "await AurumDelivery.update(K, revision, 'context')"), encoding="utf8")


def main():
    registry = json.loads((ROOT / "assets.json").read_bytes())
    assert_eligible(ROOT, registry)
    # Render starts from a checkout. Empty only our own previous generated output.
    if OUTPUT.exists():
        if not (OUTPUT / ".aurum-delivery-build").is_file():
            raise RuntimeError("dist already exists and was not created by this builder")
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir()
    (OUTPUT / ".aurum-delivery-build").touch()
    # Publish only repository files. Local credentials and build output must stay outside dist.
    files = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
    for name in filter(None, files):
        if name.startswith("live/") or name.startswith(".") or name.startswith("tools/delivery/") or name == "tools/build_delivery.py":
            continue
        destination = OUTPUT / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, destination)
    data_dir = OUTPUT / "delivery"
    history = OUTPUT / "history"
    data_dir.mkdir()
    history.mkdir()
    for name in ("recent.js", "recent.css", "delivery.js", "signals.js", "signals.css"):
        shutil.copyfile(TEMPLATES / name, OUTPUT / name)
    prepare_clients()
    context = json.loads((ROOT / "market-context.json").read_bytes())
    if context["version"] != "AURUM_MARKET_CONTEXT_1":
        raise ValueError("Unknown chart context format")
    assets = [a for a in registry["assets"] if a["status"] == "published"]
    paused = {a["symbol"].split(".")[0].lower() for a in registry["assets"] if a["status"] == "paused"}
    if len(assets) != 15 or len(paused) != 13:
        raise ValueError("Unexpected dashboard scope")
    # Exclude paused routes and data from dist only. Shared styles and archived sources stay intact.
    for path in OUTPUT.iterdir():
        if path.is_file() and (path.stem.split("-")[0] in paused or path.stem == "fx-h1-pairs") and path.suffix in (".html", ".json", ".js"):
            path.unlink()
    # Explicitly supersede earlier static pages retained by edge caches.
    retired = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
               '<meta name="viewport" content="width=device-width,initial-scale=1">'
               '<title>AURUM | Market archived</title><meta http-equiv="refresh" content="0;url=/">'
               '</head><body><p>This instrument has been removed from the live monitor. '
               '<a href="/">Open the active dashboard</a></p></body></html>')
    for key in sorted(paused):
        for folder in (OUTPUT, history):
            (folder / (key + ".html")).write_text(retired, encoding="utf8")
        for suffix in ("", "-history"):
            write_json(data_dir / (key + suffix + ".json"), {"state":"PAUSED"})
        write_json(OUTPUT / (key + "-data.json"), {"state":"PAUSED"})
    write_json(OUTPUT / "assets.json", dict(registry, assets=assets))
    nav = OUTPUT / "aurum-ui-v1.js"
    script = nav.read_text(encoding="utf8")
    marker = "const routes="
    i = script.index(marker) + len(marker)
    routes, length = json.JSONDecoder().raw_decode(script[i:])
    visible = [r for r in routes if r["symbol"].split(".")[0].lower() not in paused]
    for asset in assets:
        if asset.get("monitor_only") and not any(r["symbol"] == asset["symbol"] for r in visible):
            name = asset["symbol"].split(".")[0]
            visible.append(dict(id=name.lower(), label=name, symbol=asset["symbol"],
                                href=asset["module_page"], category=asset["category"]))
    if {r["symbol"] for r in visible} != {a["symbol"] for a in assets}:
        raise ValueError("Navigation and registry disagree")
    nav.write_text(script[:i] + json.dumps(visible, separators=(",", ":")) + script[i+length:], encoding="utf8")
    pages = {a["symbol"]: a.get("module_page") or "index.html" for a in assets}
    template = Template((TEMPLATES / "recent.html").read_text(encoding="utf8"))
    client_registry = json.dumps({
        ("gold" if a["symbol"] == registry["default_symbol"] else a["symbol"].split(".")[0].lower()):
        [a["symbol"].split(".")[0], a["model_label"], pages[a["symbol"]]]
        for a in assets},separators=(",",":")).replace("<",r"\u003c")
    for asset in assets:
        symbol = asset["symbol"]
        key = "gold" if symbol == registry["default_symbol"] else symbol.split(".")[0].lower()
        source = context["assets"].get(key, {"symbol": symbol, "state": "UNAVAILABLE",
                                             "reason": "Instrument missing from chart context"})
        if source["symbol"] != symbol:
            raise ValueError(f"Context identity mismatch for {symbol}")
        # Keep times and broker prices exactly as published. Only closed bars enter the preview.
        recent = {"symbol": symbol, "timeframe": source.get("timeframe", asset["timeframe"]),
                  "state": source["state"], "reason": source.get("reason"),
                  "source_warning": source.get("source_warning"), "candles": source.get("completed", [])[-96:]}
        revision = {"recent": payload(data_dir, key, "recent", recent),
                    "context": payload(data_dir, key, "context", source),
                    "observed": source.get("observed_at_utc")}
        rows = source.get("completed", [])
        revision.update(meta={k: v for k, v in source.items() if k != "completed"},
                        tail=rows[-2:], count=len(rows), recentHash=candle_digest(rows[-96:]),
                        contextHash=candle_digest(rows))
        snapshots = {asset["snapshot"], *[p.name for p in ROOT.glob(key + "-*replay*.json") if p.name in files]}
        if key == "gold":
            snapshots.add("cluster-saved.json")
        if key == "ws30":
            snapshots.add("ws30-intrabar.json")
        write_json(data_dir / f"{key}-history.json", {
            name: hashlib.sha256((OUTPUT / name).read_bytes()).hexdigest()
            for name in snapshots if name and (OUTPUT / name).is_file()})
        write_json(data_dir / f"{key}.json", revision)
        page = pages[symbol]
        if asset.get("monitor_only"):
            original = Template((TEMPLATES / "native-history.html").read_text(encoding="utf8")).substitute(
                symbol=escape(symbol.split(".")[0]), key=escape(key), label=escape(asset["name"]),
                category=escape(asset["category"].upper()), digits=int(asset["digits"]))
        else:
            original = (ROOT / page).read_text(encoding="utf-8")
        # A base URL keeps existing scripts, downloads and dataset links at their original paths.
        original = re.sub(r"<head(\s[^>]*)?>", lambda m: m[0] + f'<base href="../"><link rel="stylesheet" href="signals.css?v=sig1"><script src="signals.js?v=sig1" defer></script><script src="delivery.js?v=sig1" data-market="{key}" defer></script>', original, count=1, flags=re.I)
        original = re.sub(r'src="([\w-]+\.js)(?:\?[^"]*)?"', r'src="\1?v=sig1"', original)
        original = original.replace("aurum-ui-v1.js?v=sig1", "aurum-ui-v1.js?v=scope15fxpause1").replace("signals.js?v=sig1", "signals.js?v=idx5v1")
        (history / page).write_text(original, encoding="utf-8")
        (OUTPUT / page).write_text(template.substitute(
            symbol=escape(symbol), key=escape(key), label=escape(asset["model_label"]),
            history=escape("history/" + page), registry=client_registry).replace('.js"', '.js?v=sig1"'), encoding="utf-8")
    print(f"Built {len(assets)} recent charts and full dashboards in dist")


if __name__ == "__main__":
    main()
