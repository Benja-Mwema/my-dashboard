"""Run with python tools/delivery/test_signal_export.py. Uses no workstation files."""
import json
import unittest
from pathlib import Path
from unittest.mock import patch
import signal_export as signals

NOW = 1797490400
W = NOW+7200-5400

def event(kind,t,dt,market="XAUEUR",side="BUY",off=7200):
    key = f"{market}/{t}/{kind}"
    data = dict(key=key,market=market,watch=t,side=side,at=t+dt,offset=off,kind=kind,
                price=11,low=8,high=10,detail="private")
    return key,market,t+dt,kind,json.dumps(data)


def records(path,sql,params):
    if path.name=="delivery.sqlite":
        return [(json.dumps(dict(symbol="XAUEUR.pro",at=W,watch=dict(side="BUY"),
                 low=8,high=10,offset=7200,recipient="private")),)]
    if path.name=="forward.sqlite":
        return [event("WATCH",W,0),event("EARLY QUALIFIED M5",W,300),
                event("WATCH",W+3600,0),event("QUALIFIED M15",W+3600,900),
                event("H1 CONFIRMED",W+3600,3600),event("WATCH",W,0,"XAUUSD"),
                event("WATCH",W,0,"NAS100",off=10800)]
    if path.parent.name=="advisory_gold_v1":
        return [("XAUUSD","BUY",W,W+600,10,12,75,"Priority")]
    return [(s,d,W,W+960,11,16,61,"High spread") for s,d in
            [("XAUEUR","BUY"),("XAUEUR","SELL"),("XAUUSD","BUY")]]


class TestSignals(unittest.TestCase):
    @patch.object(signals,"rows",records)
    def test_partition(self):
        data=signals.export(Path("missing"),["XAUEUR","XAUUSD","NAS100"],NOW)
        new,old=data["XAUEUR"]["watches"]
        self.assertEqual([e["kind"] for e in new["events"]],["QUALIFIED M15"])
        self.assertEqual([e["kind"] for e in old["events"]],["EARLY QUALIFIED M5","R10 QUALIFIED"])
        self.assertEqual(old["events"][1]["tier"],"High spread")
        gold=data["XAUUSD"]["watches"][0]["events"]
        self.assertEqual(len(gold),1)
        self.assertEqual((gold[0]["tier"],gold[0]["at"]),("Priority",W-7200+600))
        self.assertEqual(data["NAS100"]["watches"][0]["at"],W-10800)
        self.assertNotIn("private",json.dumps(data))
        self.assertIn("Monitor",data["XAUEUR"]["missing"])

    def test_gold_failure_is_local(self):
        def query(path,sql,params):
            if path.parent.name=="advisory_gold_v1":
                raise OSError("test")
            return records(path,sql,params)
        with patch.object(signals,"rows",query):
            d=signals.export(Path("missing"),["XAUEUR","XAUUSD"],NOW)
        self.assertIn("R10/R12",d["XAUUSD"]["missing"])
        self.assertNotIn("R10/R12",d["XAUEUR"]["missing"])
        self.assertFalse(d["XAUUSD"]["watches"][0]["events"])

    def test_keep_fifth_watch_inside_window(self):
        def query(path,sql,params):
            if path.name!="forward.sqlite":return []
            return [event("WATCH",W-i*3600,0,"XAUUSD") for i in [0,1,2,3,4,49]]
        with patch.object(signals,"rows",query):
            d=signals.export(Path("missing"),["XAUUSD"],NOW)
        self.assertEqual(len(d["XAUUSD"]["watches"]),5)

    def test_missing_sources(self):
        d=signals.export(Path("missing"),["XAUEUR","XAUUSD"],NOW)
        self.assertIn("Watch",d["XAUEUR"]["missing"])
        self.assertIn("R10/R12",d["XAUEUR"]["missing"])
        self.assertIn("R10/R12",d["XAUUSD"]["missing"])

    def test_mismatched_revision_is_atomic(self):
        files={"live/gold.json":b'{"meta":{"symbol":"XAUUSD.pro"}}',
               "live/xaueur.json":b'{"meta":{"symbol":"NAS100.pro"}}'}
        before=files.copy()
        with self.assertRaises(ValueError):
            signals.attach(files,Path("missing"),["XAUUSD","XAUEUR"])
        self.assertEqual(files,before)

if __name__=="__main__":
    unittest.main()
