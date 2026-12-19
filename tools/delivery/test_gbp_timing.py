"""Offline tests for shared GBPUSD publication. Never connect to a real outbox."""
import json
from pathlib import Path
import unittest
from unittest.mock import patch
import signal_export as signals

START = 1797598800
END = START + 10*3600
OFFSET = 7200


class GBPUSD(unittest.TestCase):
    def test_same_hour_and_delayed_monitor(self):
        base = dict(symbol="GBPUSD.pro", formed_at=START, low=1.27768, high=1.2798,
                    offset=OFFSET, kind="gbpusd")
        rows = []
        for age, kind, side, price in [
                (0,"WATCH","WAIT",1.27964), (3,"BREAKOUT","BUY",1.28009),
                (4,"DIRECTION CHANGE","SELL",1.27725), (7,"EMA CROSS","SELL",1.27802)]:
            item = dict(base,kind=kind,side=side,price=price)
            rows.append((json.dumps(dict(base, at=START+age*3600, gbp_updates=[item])),))
        confirm = dict(base,at=END,watch=dict(side="SELL"),crossed_at=END-3*3600,
                       confirmation_close=1.27637)
        rows.append((json.dumps(confirm),))
        follow = []
        def query(path, *args):
            return {"delivery.sqlite":rows,"forward.sqlite":follow}.get(path.name,[])
        def project(t):
            return signals.export(Path("missing"),["GBPUSD"],t-OFFSET+130)["GBPUSD"]["watches"]
        with patch.object(signals,"rows",query):
            pending, = project(END-3600)
            self.assertEqual(pending["side"],"WAIT")
            self.assertEqual(len(pending["events"]),3)
            watch, = project(END)
            self.assertEqual((watch["at"],watch["side"]),(START-OFFSET,"SELL"))
            self.assertEqual([e["kind"] for e in watch["events"]],
                             ["BREAKOUT","DIRECTION CHANGE","EMA CROSS","H1 CONFIRMED"])
            key = f"GBPUSD/{END}/H1 CONFIRMED"
            follow.append((key,"GBPUSD",END,"H1 CONFIRMED",json.dumps(dict(
                base,key=key,market="GBPUSD",at=END,watch=END,side="SELL",
                kind="H1 CONFIRMED",price=1.27637))))
            self.assertEqual(project(END),[watch])

    def test_sync_bounds_and_stale_quote(self):
        epoch = END-OFFSET
        current = [epoch+90]
        def clock():
            return current[0]
        def pause(seconds):
            current[0]+=seconds
        def wait(tick):
            signals.await_gbp_close(Path("missing"),
                dict(state="VERIFIED_NATIVE_CONTEXT",tick_native=tick),clock,pause)
        with patch.object(signals,"rows",side_effect=[
                [(END-3600,None)],[(END,"pending")],[(END,"sending")],[(END,"accepted")]]):
            wait(END+90)
        self.assertEqual(current[0],epoch+96)
        with patch.object(signals,"rows",return_value=[(END-3600,None)]):
            wait(END+90)
        self.assertEqual(current[0],epoch+165)
        with patch.object(signals,"rows",side_effect=AssertionError):
            wait(END-86400)


if __name__ == "__main__":
    unittest.main()
