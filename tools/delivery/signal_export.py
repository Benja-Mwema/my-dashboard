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


def await_gbp_close(root, view, clock=time.time, sleep=time.sleep):
    """Only the live publisher waits for the hourly :02 pass, bounded and fail-open."""
    if view.get("state")!="VERIFIED_NATIVE_CONTEXT":
        return
    now=clock()
    tick=view.get("tick_native") or 0
    offset=round((tick-now)/3600)*3600
    if offset not in (7200,10800) or abs(tick-offset-now)>120:
        return
    closed=int(tick//3600)*3600
    deadline=min(closed-offset+165,now+105)
    db=root.parent/"email_alerts/aurum_clusters/delivery.sqlite"
    for _ in range(54):
        if clock()>=deadline:
            break
        status=rows(db, """select closed_through,
               (select status from outbox where symbol='GBPUSD.pro' and at=?)
               from cursor where symbol='GBPUSD.pro'""",(closed,))
        if not status or (status[0][0]>=closed and status[0][1] not in ('pending','sending')):
            return
        sleep(min(2,max(0,deadline-clock())))


def export(root, symbols, now=None):
    now = int(now or time.time())
    # Source event times are broker wall labels. Apply the recorded offset once.
    cutoff = now - 48 * 3600
    data = {s: dict(symbol=s, watches=[], missing=[]) for s in symbols}
    grouped = {}
    gbp_boxes, gbp_confirmations = {}, {}
    def problem(part, affected=None):
        for s in affected or data:
            if s in data and part not in data[s]["missing"]:
                data[s]["missing"].append(part)

    def watch(s, t, side, lo, hi, off, recent_update=False):
        if s not in data or side not in ("BUY","SELL","WAIT") or off not in (7200,10800):
            return
        if type(t) != int or t-off>now or (not recent_update and t-off<cutoff) or number(lo) > number(hi):
            return
        key = (s,t,side)
        if key not in grouped:
            grouped[key] = dict(at=t-off, broker=t, side=side, low=lo, high=hi, events=[])
        w = grouped[key]
        if (w["low"], w["high"], w["at"]) != (lo, hi, t-off):
            problem("Watch identity", [s])
            return
        return w

    def gbp_record(e):
        # The same accepted decision drives the first dashboard revision and email.
        event, off = e["at"], e["offset"]
        if off not in (7200,10800) or not cutoff<=event-off<=now:
            return
        def box(u):
            start=u["formed_at"]
            if type(start)!=int or start>event:
                raise ValueError("GBPUSD formation")
            w=gbp_boxes.get(start)
            if w is None:
                w=watch("GBPUSD",start,"WAIT",u["low"],u["high"],off,True)
                w.update(reason="gbp_pending",ema=[10,20,50])
                gbp_boxes[start]=w
            if (w["low"],w["high"])!=(u["low"],u["high"]):
                raise ValueError("GBPUSD boundaries")
            return w
        for u in e.get("gbp_updates",[]):
            w=box(u)
            if u["kind"]=="WATCH":
                w["price"]=number(u["price"])
            elif u["kind"] in ("BREAKOUT","DIRECTION CHANGE","EMA CROSS") and u["side"] in ("BUY","SELL"):
                w["events"].append(dict(at=event-off, kind=u["kind"],
                                        actual=u["side"],price=number(u["price"])))
        if "crossed_at" in e:
            side=e["watch"]["side"]
            if side not in ("BUY","SELL") or not e["formed_at"]<=e["crossed_at"]<=event:
                raise ValueError("GBPUSD confirmation")
            w=box(e)
            cross=e["crossed_at"]-off
            if cross>=cutoff and not any(x["kind"]=="EMA CROSS" and x["at"]==cross for x in w["events"]):
                w["events"].append(dict(at=cross,kind="EMA CROSS",actual=side))
            w.update(side=side,reason="ema_cross_and_box")
            w["events"].append(dict(at=event-off,kind="H1 CONFIRMED",actual=side,
                                    price=number(e["confirmation_close"])))
            gbp_confirmations[(event,side)]=w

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
            if s=="GBPUSD" and (e.get("gbp_updates") or "crossed_at" in e):
                try:
                    gbp_record(e)
                except (KeyError,TypeError,ValueError,AttributeError):
                    problem("Watch",[s])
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
            w = gbp_confirmations.get((t,side)) if s=="GBPUSD" else None
            if w and kind in ("WATCH","H1 CONFIRMED"):
                continue
            w = w or watch(s,t,side,e["low"],e["high"],off)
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
                w = gbp_confirmations.get((t,side)) if s=="GBPUSD" else None
                w = w or grouped.get((s,t,side))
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


def nas_protection(root, now):
    """Isolated NAS100 overlay. Keep the Watch and confirmation records intact."""
    try:
        doc = json.loads((root/"nas100_protect_v1"/"health.json").read_bytes())
        checked, status = doc["checked"], doc["status"]
        if not (0 <= now-checked <= 180):
            return None
        state = ("closed" if status=="CLOSED" else "paused" if status=="paused" else
                 "ready" if status in ("accepted","monitoring","duplicate","no qualifying breakout","outside window","expired") else "hold")
        items = []
        for a in doc["alerts"][:6]:
            if (a["symbol"] != "NAS100" or a["side"] not in ("BUY","SELL") or a["stage"] not in (1,2)
                or not now-172800 <= a["at"] <= checked or not 300 <= a["at"]-a["start"] <= 3300
                or not 0 < a["watch"] < a["start"] or not 2 <= len(set(a["levels"])) <= 25
                or any(type(x) not in (float,int) or not 0 < x < 1e9
                       for x in [a["ema"],a["price"],*a["levels"]])):
                continue
            items.append({k:a[k] for k in ("start","watch","at","side","stage","price","ema","levels")})
        return dict(checked=checked,state=state,alerts=items)
    except Exception:
        return None


def attach(files,root,symbols):
    """Enrich existing revision documents only. Candles and hashes stay intact."""
    signals = export(root,symbols)
    if "NAS100" in signals:
        advisory = nas_protection(root, int(time.time()))
        if advisory is not None:
            signals["NAS100"]["protection"] = advisory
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
