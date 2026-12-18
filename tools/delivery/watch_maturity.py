"""Informational H1 Watch age. No writes, messages, order or eligibility logic."""
from datetime import datetime, timezone
import math


def stage(n):
    return "FRESH" if n <= 2 else "DEVELOPING" if n <= 4 else "AGING" if n <= 6 else "EXTENDED"


def assess(w, side, lo, hi, cutoff, frames):
    """Map completed broker closes to a display state, including gaps between sessions."""
    if side not in ("BUY", "SELL", "WAIT") or w > cutoff or not (math.isfinite(lo) and math.isfinite(hi) and hi >= lo):
        raise ValueError("Invalid Watch")
    buy = side == "BUY"
    midpoint = (lo + hi) / 2
    def adverse(px):
        return px < midpoint - 1e-10 if buy else px > midpoint + 1e-10
    def state(n, status, flag="", partial=False):
        return dict(bars=n, stage=stage(n), status=status, flag=flag, partial=partial)
    hourly = [(t, c) for t,c in sorted(frames[60].items()) if w < t <= cutoff]
    on = prior = partial = False
    flag = ""
    for n,(at,close) in enumerate(hourly,1):
        if not math.isfinite(close):
            raise ValueError("Invalid H1 close")
        if close > hi or close < lo:
            status = "RESOLVED" if side == "WAIT" else ("CONFIRMED" if (close > hi) == buy else "DIRECTION_CHANGED")
            result = state(n,status)
            if status=="DIRECTION_CHANGED":
                result["actual"] = "BUY" if close > hi else "SELL"
            return result
        weak = adverse(close)
        if n >= 6 and side != "WAIT":
            counts = []
            for minutes in (5,15,30):
                lower = frames.get(minutes,{})
                prices = [lower.get(t) for t in range(at-3600+minutes*60,at+1,minutes*60)]
                if any(c is None or not math.isfinite(c) for c in prices):
                    break
                counts.append(sum(adverse(c) for c in prices))
            partial = len(counts)!=3
            if not weak:
                flag = "RECOVERED" if on else ""
                on = False
            else:
                if prior and not partial and all(a>=b for a,b in zip(counts,(7,3,2))):
                    on = True
                flag = "CAUTION" if on else ""
        prior = weak
    return state(len(hourly),"PENDING" if side=="WAIT" else "OPEN",flag,partial)


def snapshot(mt, market, w, side, lo, hi, at):
    if market == "GBPUSD":
        return None
    edge = at - at % 3600
    if w % 3600 or at < w:
        return None
    frames = {60:{}}
    if edge > w:
        def fetch(minutes):
            tf = mt.TIMEFRAME_H1 if minutes==60 else minutes
            utc = lambda t: datetime.fromtimestamp(int(t),timezone.utc)
            bars = mt.copy_rates_range(market+'.pro',tf,utc(w-3600 if minutes==60 else w),utc(edge-1))
            if bars is None:
                raise ValueError("History unavailable")
            return {int(r[0])+minutes*60:float(r[4]) for r in bars if int(r[0])+minutes*60<=edge}
        frames[60] = fetch(60)
        if w not in frames[60] or max(frames[60])<edge and not any(t>w and not lo<=c<=hi for t,c in frames[60].items()):
            raise ValueError("Incomplete H1 history")
        if side != "WAIT" and sum(t>w for t in frames[60])>=6:
            for m in (5,15,30):
                frames[m] = fetch(m)
    return assess(w,side,lo,hi,edge,frames)


def note(mt, market, w, side, lo, hi, at):
    if market == "GBPUSD":
        return ""
    try:
        x = snapshot(mt,market,w,side,lo,hi,at)
        if x:
            n = x["bars"]
            parts = ["Watch age", str(n)+" completed H1 "+("bar" if n==1 else "bars"), x["stage"]]
            if x["status"]=="DIRECTION_CHANGED":
                parts.append("H1 direction changed from "+side+" to "+x["actual"])
            elif x["status"]!="OPEN":
                parts.append(x["status"])
            if x["flag"]:
                parts.append(x["flag"]+" (observation only)")
            if x["partial"]:
                parts.append("Partial lower-timeframe data")
            return " | ".join(parts)
    except Exception:
        pass
    return "Watch age unavailable"


def enrich(signals, health):
    """Dashboard only. Restrict each market to its own verified closed-hour watermark."""
    import MetaTrader5 as mt
    if not mt.initialize(timeout=4000):
        return
    try:
        for s,rec in signals.items():
            if s=="GBPUSD" or "Monitor" in rec.get("missing",[]):
                continue
            for watch in rec["watches"]:
                try:
                    clock = health["streams"][s]["completed_H1"]
                    edge = int(datetime.strptime(clock,"%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc).timestamp())
                    w = watch["broker"]
                    x = snapshot(mt,s,w,watch["side"],watch["low"],watch["high"],edge)
                    if x:
                        watch["maturity"] = x
                except Exception:
                    continue
    finally:
        mt.shutdown()
