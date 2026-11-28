import unittest
from pathlib import Path
from native_pre_trace import patch_text, CALL, HOOK

BASE = '.method public final i(Landroid/content/Intent;)V\n    .registers 155\n    invoke-virtual {v3, v4}, '+CALL+'\n\n    move-result-object v3\n\n    iget v15, v3, Lcom/navipilot/obf/wV;->a:I\n    return-void\n.end method\n'
class TraceChecks(unittest.TestCase):
    def test_exact_hook(self):
        out = patch_text(BASE)
        self.assertEqual(out.replace('    invoke-static {v4, v3}, '+HOOK+'\n\n', ''), BASE)
        self.assertLess(out.index('move-result-object v3'), out.index(HOOK))
        self.assertLess(out.index(HOOK), out.index('iget v15'))
    def test_reject_changed_register(self):
        with self.assertRaises(ValueError): patch_text(BASE.replace('{v3, v4}', '{v3, v5}'))
    def test_reject_missing_site(self):
        with self.assertRaises(ValueError): patch_text(BASE.replace(CALL, 'other'))
    def test_reject_duplicate(self):
        with self.assertRaises(ValueError): patch_text(BASE+BASE)
    def test_reject_reapply(self):
        with self.assertRaises(ValueError): patch_text(patch_text(BASE))
    def test_read_only(self):
        s = Path(__file__).with_name('WideNativePreTrace.smali').read_text()
        self.assertNotRegex(s, r'(?m)^\s*(?:iput|sput|aput|invoke-interface)')
        self.assertIn('WideBridgeLog;->recording()Z', s)
        self.assertIn('WideBridgeLog;->event(Ljava/lang/String;Ljava/lang/Object;)V', s)
        self.assertIn('control_input', s)
    def test_capture_fields(self):
        s=Path(__file__).with_name('WideNativePreTrace.smali').read_text()
        for key in ['raw_limit_kph','corrected_limit_kph','road_type','input_distance_m','route_generation','received_at_ms','output_kph','target_kph','transition_type','remaining_distance_m','reason_present']:
            self.assertIn('"'+key+'"',s)
if __name__ == '__main__': unittest.main()
