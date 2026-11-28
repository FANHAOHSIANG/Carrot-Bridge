import unittest
from native_pre_audit import classify


def sample(**changes):
    return dict(schema=1, control_input=False, transition_type='MainlineToRamp', route_generation=1,
                received_at_ms=1234, remaining_distance_m=300, raw_limit_kph=100,
                corrected_limit_kph=100, previous_output_kph=90, output_kph=80, target_kph=60) | changes


class NativeAuditTests(unittest.TestCase):
    def test_normal_is_not_ramp_even_at_110(self):
        self.assertEqual(classify(sample(transition_type='None', raw_limit_kph=110)), 'normal_road')
    def test_descent(self):
        self.assertEqual(classify(sample()), 'MainlineToRamp_high_reference')
    def test_ascent(self):
        self.assertEqual(classify(sample(transition_type='RampToMainline', raw_limit_kph=60, target_kph=110)), 'RampToMainline_low_reference')
    def test_exact_boundary(self):
        self.assertEqual(classify(sample(raw_limit_kph=84, corrected_limit_kph=84, previous_output_kph=84)), 'MainlineToRamp_low_reference')
        self.assertEqual(classify(sample(raw_limit_kph=85, corrected_limit_kph=84, previous_output_kph=84)), 'MainlineToRamp_low_reference')
        self.assertEqual(classify(sample(raw_limit_kph=86)), 'MainlineToRamp_high_reference')
        self.assertEqual(classify(sample(raw_limit_kph=90)), 'MainlineToRamp_high_reference')
    def test_output_not_road_limit(self):
        self.assertEqual(classify(sample(raw_limit_kph=80, corrected_limit_kph=110, previous_output_kph=110, output_kph=110, target_kph=110)), 'MainlineToRamp_low_reference')
    def test_missing_road_limit(self):
        self.assertEqual(classify(sample(raw_limit_kph=None, corrected_limit_kph=100)), 'MainlineToRamp_road_limit_unknown')
    def test_waiting_not_transition(self):
        self.assertEqual(classify(sample(transition_type='WaitingForConfirmation')), 'native_WaitingForConfirmation')
    def test_invalid(self):
        self.assertEqual(classify(sample(control_input=True)), 'invalid_capture')
        self.assertEqual(classify(sample(transition_type='unknown')), 'unknown_state')
    def test_missing_context(self):
        self.assertEqual(classify(sample(route_generation=None)), 'missing_context')
        self.assertEqual(classify(sample(received_at_ms=0)), 'missing_context')
    def test_missing_speed(self):
        self.assertEqual(classify(sample(target_kph=None)), 'missing_speed')
        self.assertEqual(classify(sample(output_kph=True)), 'missing_speed')


if __name__ == '__main__':
    unittest.main()
