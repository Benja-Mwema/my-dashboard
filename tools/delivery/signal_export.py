"""Read existing AURUM event records only. Never start a scanner or mail worker."""
from contextlib import closing
from datetime import datetime, timezone, timedelta
import json
import math
import sqlite3
import time

KINDS = set("""EARLY QUALIFIED M5|QUALIFIED M15|QUALIFIED M30 RECOVERY|M30 HELD|M30 FADED|M1 WARNING|RECOVERY CANDIDATE|RENEWED WARNING|RETAINED|WEAKENING|SECOND FAILURE|OPPOSITE|H1 CONFIRMED|H1 OPPOSITE|SUSTAINED|NOT SUSTAINED""".split("|"))
TIERS = {"Priority", "Late", "High spread", "Both limits"}
REASONS = {"rising", "falling", "mixed", "model_pending", "model_direction", "ema_cross_and_box"}
EAT = timezone(timedelta(hours=3))


def rows(path, sql, params=()):
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=.3)) as db:
        db.execute("pragma query_only=ON")
        return db.execute(sql, params).fetchall()


def number(n):
    if type(n) not in (float, int) or not math.isfinite(n):
        raise ValueError("Invalid number")
    return n


def export(root, symbols, now=None):
    now = int(now or time.time())
    # Source event times are broker wall labels. Apply the recorded offset once.
    cutoff = now - 48 * 3600
    data = {s: dict(symbol=s, watches=[], missing=[]) for s in symbols}
    grouped = {}
    def problem(part, affected=None):
        for s in affected or data:
            if s in data and part not in data[s]["missing"]:
                data[s]["missing"].append(part)

    def watch(s, t, side, lo, hi, off):
        if s not in data or side not in ("BUY","SELL","WAIT") or off not in (7200,10800):
            return
        if type(t) != int or not cutoff <= t-off <= now or number(lo) > number(hi):
            return
        key = (s,t,side)
        if key not in grouped:
            grouped[key] = dict(at=t-off, broker=t, side=side, low=lo, high=hi, events=[])
        w = grouped[key]
        if (w["low"], w["high"], w["at"]) != (lo, hi, t-off):
            problem("Watch identity", [s])
            return
        return w

    try:
        h = json.loads((root/"forward_four_v1/health.json").read_bytes())
        seen = int(datetime.strptime(h["observed_EAT"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=EAT).timestamp())
        for s, rec in data.items():
            if s in h["streams"] and s not in h.get("errors", {}):
                rec["checked"] = seen
            else:
                problem("Monitor", [s])
    except Exception:
        problem("Monitor")

    try:
        db = root.parent/"email_alerts/aurum_clusters/delivery.sqlite"
        for (raw,) in rows(db, "select payload from outbox where status='accepted' and at>=? order by at", (cutoff,)):
            e = json.loads(raw)
            s, suffix = e["symbol"].split(".", 1)
            if suffix != "pro" or s not in data:
                continue
            info = e.get("watch") or {}
            w = watch(s,e["at"],info.get("side","WAIT"),e["low"],e["high"],e["offset"])
            if not w:
                continue
            if info.get("reason") in REASONS:
                w["reason"] = info["reason"]
            px = e.get("confirmation_close",info.get("close"))
            if px is not None:
                w["price"] = number(px)
            if e.get("rules"):
                trio = e["rules"][0].get("trio",[])
                if len(trio)==3 and all(n in (10,20,50,200) for n in trio):
                    w["ema"] = trio
            if e.get("kind")=="usdchf":
                w["comparison"] = True
    except Exception:
        problem("Watch")

    try:
        db = root/"forward_four_v1/forward.sqlite"
        query = """select l.id,l.market,l.at,l.kind,l.data from logbook l
                   left join restoration_history r on r.symbol=l.id
                   where l.at>=? and r.symbol is null order by l.at,l.rowid"""
        for key,s,at,kind,raw in rows(db,query,(cutoff,)):
            if s not in data or kind not in KINDS | {"WATCH"}:
                continue
            e = json.loads(raw)
            t,side,off = e["watch"],e["side"],e["offset"]
            if (key,s,at,kind) != (e["key"],e["market"],e["at"],e["kind"]) or key!=f"{s}/{t}/{kind}":
                problem("Event identity",[s])
                continue
            if at<t or off not in (7200,10800) or at-off>now:
                continue
            w = watch(s,t,side,e["low"],e["high"],off)
            if not w:
                continue
            if kind=="WATCH":
                w.setdefault("price",number(e["price"]))
                continue
            item = dict(at=at-off,kind=kind,price=number(e["price"]))
            if e.get("actual") in ("BUY","SELL"):
                item["actual"] = e["actual"]
            w["events"].append(item)
    except Exception:
        problem("Follow-up")

    # Independent gold and multi-market workers own mutually exclusive tickets.
    query = """select symbol,side,w,at,price,spread,atr,tier from tickets
               where status='accepted' and w>=? order by at"""
    for folder, gold in (("advisory_gold_v1", True), ("advisory_22_v1", False)):
        affected = [s for s in data if (s=="XAUUSD")==gold]
        if not affected:
            continue
        try:
            db = root/folder/"advisory.sqlite"
            for s,side,t,at,price,spread,atr,tier in rows(db,query,(cutoff,)):
                if s not in affected:
                    continue
                w = grouped.get((s,t,side))
                if not w or tier not in TIERS or at<t or w["at"]+at-t>now:
                    continue
                w["events"].append(dict(at=w["at"]+at-t,kind="R10 QUALIFIED",tier=tier,
                                         price=number(price),spread=number(spread),atr=number(atr)))
        except Exception:
            problem("R10/R12",affected)

    for (s,t,side),w in sorted(grouped.items(),key=lambda item:-item[1]["at"]):
        w["events"].sort(key=lambda e:e["at"])
        data[s]["watches"].append(w)
    return data


def attach(files,root,symbols):
    """Enrich existing revision documents only. Candles and hashes stay intact."""
    signals = export(root,symbols)
    # A missing maturity view must never suppress the original signals.
    if any(rec["watches"] for rec in signals.values()):
        try:
            from runpy import run_path
            helper = root / "cluster_email" / "watch_maturity.py"
            if not helper.is_file():
                from pathlib import Path
                helper = Path(__file__).with_name("watch_maturity.py")
            health = json.loads((root/"forward_four_v1/health.json").read_bytes())
            run_path(str(helper))["enrich"](signals,health)
        except Exception:
            pass
    changes = {}
    summary = []
    for s,d in signals.items():
        if d["watches"]:
            w = max(d["watches"],key=lambda x: (x["events"] or [x])[-1]["at"])
            last = w["events"][-1] if w["events"] else {"at":w["at"],"kind":"WATCH"}
            summary.append([s,w["side"],last["at"],last["kind"],w["at"],bool(d["missing"]),last.get("actual")])
    for s,d in signals.items():
        key = "gold" if s=="XAUUSD" else s.lower()
        path = "live/"+key+".json"
        doc = json.loads(files[path])
        if doc["meta"]["symbol"] != s+".pro":
            raise ValueError("Signal symbol mismatch")
        if key=="gold":
            d["overview"] = sorted(summary,key=lambda a:-a[2])
        doc["signals"] = d
        changes[path] = json.dumps(doc,separators=(",",":"),allow_nan=False).encode()
    files.update(changes)
