import unittest
from pre_deadline_curve import early_curve

class DeadlineTests(unittest.TestCase):
    def test_reference(self):
        self.assertEqual(early_curve(110, 60, 800, 160)['candidate_kph'], 60)
        self.assertEqual(early_curve(110, 60, 800, 480)['candidate_kph'], 85)
    def test_vary_delta(self):
        for a, b, d in [(100, 60, 200), (90, 60, 800/3), (93, 60, 200), (70, 60, 800)]:
            r = early_curve(a, b, 800, d)
            self.assertAlmostEqual(r['ideal_target_remaining_m'], d)
            self.assertAlmostEqual(r['candidate_kph'], b)
    def test_short_window(self):
        self.assertEqual(early_curve(110, 60, 400, 80)['candidate_kph'], 60)
    def test_long_window(self):
        self.assertEqual(early_curve(110, 60, 1200, 1000)['candidate_kph'], 110)
    def test_recovery(self):
        self.assertEqual(early_curve(60, 110, 800, 400)['candidate_kph'], 85)
        self.assertEqual(early_curve(60, 110, 800, 0)['candidate_kph'], 110)
    def test_monotonic(self):
        for a,b in [(110,60),(60,110)]:
            vals=[early_curve(a,b,800,d)['candidate_kph'] for d in range(800,-1,-1)]
            self.assertTrue(all((y-x)*(b-a)>=0 for x,y in zip(vals,vals[1:])))
    def test_native_cap(self):
        r=early_curve(110,60,800,800,100,110)
        self.assertTrue(r['above_original_cap'])
        self.assertEqual(r['bounded_preview_kph'],100)
    def test_other_cap(self):
        self.assertEqual(early_curve(110,60,800,480,90,36)['bounded_preview_kph'],36)
    def test_missing_cap(self):
        self.assertIsNone(early_curve(110,60,800,480)['bounded_preview_kph'])
    def test_invalid(self):
        for args in [(110,60,0,0),(110,60,800,-1),(110,60,800,801),(True,60,800,100),(110,60,800,100,float('nan'))]:
            self.assertIsNone(early_curve(*args))
    def test_no_control(self):
        self.assertFalse(early_curve(110,60,800,160,60,60)['control_usable'])
