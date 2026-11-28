import unittest
from native_step_curve import compare

class CurveTests(unittest.TestCase):
    def test_descent(self):
        r=compare(110,60,800,640)
        self.assertEqual(r['ideal_stair_kph'],90)
        self.assertAlmostEqual(r['linear_candidate_kph'],100)
        self.assertTrue(r['above_original_or_other_cap'])
    def test_initial_step_conflict(self):
        r=compare(110,60,800,800)
        self.assertEqual(r['ideal_stair_kph'],100)
        self.assertEqual(r['linear_candidate_kph'],110)
        self.assertEqual(r['conservative_preview_kph'],100)
    def test_end(self):
        for a,b in [(110,60),(60,110),(85,85),(93,60)]:
            r=compare(a,b,800,0)
            self.assertEqual(r['ideal_stair_kph'],b)
            self.assertEqual(r['linear_candidate_kph'],b)
    def test_ascent(self):
        r=compare(60,110,800,720)
        self.assertEqual(r['ideal_stair_kph'],60)
        self.assertEqual(r['linear_candidate_kph'],65)
    def test_window(self):
        self.assertEqual(compare(110,60,1200,1000)['progress'],0)
        self.assertEqual(compare(110,60,1200,400)['progress'],.5)
    def test_no_above_other_cap(self):
        self.assertEqual(compare(110,60,800,400,other_cap_kph=36)['conservative_preview_kph'],36)
    def test_no_above_observed_cap(self):
        self.assertEqual(compare(110,60,800,400,native_cap_kph=65)['conservative_preview_kph'],65)
    def test_invalid(self):
        for args in [(110,60,0,0),(110,60,800,-1),(110,60,800,900),(True,60,800,100),(110,float('nan'),800,100)]:
            self.assertIsNone(compare(*args))
    def test_monotonic_candidate(self):
        for a,b in [(110,60),(60,110)]:
            values=[compare(a,b,800,x)['linear_candidate_kph'] for x in range(800,-1,-1)]
            self.assertTrue(all((y-x)*(b-a)>=0 for x,y in zip(values,values[1:])))
    def test_no_control(self):
        self.assertIs(compare(110,60,800,100)['control_usable'],False)

if __name__=='__main__': unittest.main()
