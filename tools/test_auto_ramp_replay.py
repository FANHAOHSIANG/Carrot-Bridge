import unittest
from auto_ramp_replay import classify

class AutoReplayTests(unittest.TestCase):
    def test_elevated_exit(self):
        self.assertEqual(classify('amap_auto_packet', {'KEY_TYPE':10001,'ICON':66,'NEW_ICON':66}), 'native_elevated_right_exit_label')
    def test_ordinary_bearing(self):
        for icon in (4,5,65):
            self.assertEqual(classify('amap_auto_packet', {'KEY_TYPE':10001,'ICON':icon,'NEW_ICON':icon,'EXIT_NAME_INFO':'exit'}), 'ordinary_bearing_not_exit')
    def test_source_isolation(self):
        self.assertIsNone(classify('amap_link_packet', {'KEY_TYPE':10001,'ICON':66,'NEW_ICON':66}))
    def test_conflict(self):
        self.assertEqual(classify('amap_auto_packet', {'KEY_TYPE':10001,'ICON':5,'NEW_ICON':66}), 'conflicting_icons')
    def test_missing_or_bad(self):
        for p in ({'KEY_TYPE':10001},{'KEY_TYPE':10001,'ICON':'66'},{'KEY_TYPE':10001,'ICON':66,'NEW_ICON':True}):
            self.assertEqual(classify('amap_auto_packet',p), 'unknown')
    def test_other_type(self):
        self.assertIsNone(classify('amap_auto_packet', {'KEY_TYPE':10002,'ICON':66}))
    def test_other_icon(self):
        self.assertEqual(classify('amap_auto_packet',{'KEY_TYPE':10001,'ICON':999}), 'other')

if __name__ == '__main__': unittest.main()
