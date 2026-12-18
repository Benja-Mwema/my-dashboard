import unittest
from watch_maturity import assess, stage


class WatchMaturity(unittest.TestCase):
    def test_ages(self):
        self.assertEqual([stage(i) for i in range(9)],
                         ["FRESH"]*3+["DEVELOPING"]*2+["AGING"]*2+["EXTENDED"]*2)

    def test_mirrored_caution_and_recovery(self):
        hour=3600
        for side,px in (("BUY",4),("SELL",6)):
            rates={m:{t:px for t in range(60*m,7*hour+1,60*m)} for m in (5,15,30,60)}
            rates[60][7*hour]=5
            def check(n):
                return assess(0,side,0,10,n*hour,rates)
            self.assertFalse(check(5)["flag"])
            self.assertEqual(check(6)["flag"],"CAUTION")
            self.assertEqual(check(7)["flag"],"RECOVERED")
            rates[60][5*hour]=5
            self.assertFalse(check(6)["flag"])
            rates[60][5*hour]=px
            del rates[5][6*hour]
            self.assertTrue(check(6)["partial"])
            self.assertFalse(check(6)["flag"])

    def test_closed_bars_only(self):
        frame={60:{0:5,3600:10,3*86400:11,3*86400+3600:-1}}
        for side,state in (("BUY","CONFIRMED"),("SELL","DIRECTION_CHANGED"),("WAIT","RESOLVED")):
            early=assess(0,side,0,10,3*86400-1,frame)
            self.assertEqual(early["bars"],1)
            self.assertEqual(early["status"],"PENDING" if side=="WAIT" else "OPEN")
            later=assess(0,side,0,10,4*86400,frame)
            self.assertEqual((later["status"],later["bars"]),(state,2))


    def test_both_changes_keep_the_original_watch(self):
        for side,px,actual in (("SELL",11,"BUY"),("BUY",-1,"SELL")):
            rates={60:{3600:5,7200:px,10800:5},15:{4500:px}}
            self.assertEqual(assess(0,side,0,10,7199,rates)["status"],"OPEN")
            for at in (7200,10800):
                x=assess(0,side,0,10,at,rates)
                self.assertEqual((x["status"],x["actual"],x["bars"]),("DIRECTION_CHANGED",actual,2))


if __name__=="__main__":
    unittest.main()
