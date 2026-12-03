"""Offline SmartSpeed/Bridge timing review; no vehicle or navigation output."""
import argparse
import json
from collections import Counter
from zipfile import ZipFile


def fresh(age):
    return type(age) is int and 0 <= age < 2000


def classify(d):
    if not isinstance(d, dict) or d.get('schema') != 1 or d.get('control_input') is not False:
        return 'invalid_capture'
    if d.get('stream') != 'speed':
        return 'not_speed_stream'
    if d.get('value_present') is not True or not fresh(d.get('speed_age_ms')):
        return 'speed_missing_or_stale'
    if d.get('native_fresh') is not True or not fresh(d.get('native_age_ms')):
        return 'native_missing_or_stale'
    if d.get('native_state') not in ('MainlineToRamp', 'RampToMainline'):
        return 'native_not_transition'
    if type(d.get('route_generation')) is not int or d['route_generation'] < 0:
        return 'route_generation_missing'
    skew = d.get('native_speed_skew_ms')
    if type(skew) is not int or abs(skew) > 1000:
        return 'native_speed_stamp_mismatch'
    if d.get('wire_pre_present') is not True:
        return 'native_transition_wire_pre_absent'
    if not fresh(d.get('current_age_ms')) and not fresh(d.get('next_age_ms')):
        return 'guidance_missing_or_stale'
    return 'temporal_overlap_only'


def review(path):
    counts = Counter()
    with ZipFile(path) as archive:
        for name in archive.namelist():
            if not name.endswith('.jsonl'):
                continue
            with archive.open(name) as lines:
                for line in lines:
                    try:
                        event = json.loads(line)
                    except (ValueError, UnicodeError):
                        counts['invalid_json'] += 1
                        continue
                    if not isinstance(event, dict):
                        continue
                    kind = event.get('event')
                    if kind == 'amap_pre_sync_observation':
                        counts[classify(event.get('data'))] += 1
                    elif kind == 'amap_native_smart_speed':
                        counts['native_trace_records'] += 1
                    elif kind == 'speed_wire':
                        counts['speed_wire_records'] += 1
    return {'counts': dict(counts), 'control_usable': False,
            'note': 'Temporal overlap is not selected-exit identity or proof of transmission. Missing diagnostic rows do not prove missing provider data.'}


def self_test():
    base = dict(schema=1, control_input=False, stream='speed', value_present=True,
                speed_age_ms=100, native_fresh=True, native_age_ms=100,
                native_state='MainlineToRamp', route_generation=2,
                native_speed_skew_ms=0, wire_pre_present=True,
                current_age_ms=100, next_age_ms=100)
    cases = [({}, 'temporal_overlap_only'),
             ({'native_state': 'RampToMainline'}, 'temporal_overlap_only'),
             ({'native_state': 'None'}, 'native_not_transition'),
             ({'native_fresh': False}, 'native_missing_or_stale'),
             ({'native_age_ms': 2000}, 'native_missing_or_stale'),
             ({'speed_age_ms': -1}, 'speed_missing_or_stale'),
             ({'native_speed_skew_ms': 1001}, 'native_speed_stamp_mismatch'),
             ({'wire_pre_present': False}, 'native_transition_wire_pre_absent'),
             ({'current_age_ms': -1, 'next_age_ms': 2000}, 'guidance_missing_or_stale'),
             ({'current_age_ms': -1}, 'temporal_overlap_only'),
             ({'route_generation': None}, 'route_generation_missing'),
             ({'control_input': True}, 'invalid_capture'),
             ({'stream': 'guidance_next'}, 'not_speed_stream')]
    for changes, expected in cases:
        assert classify({**base, **changes}) == expected, changes
    print(f'{len(cases)} synthetic checks passed')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('zip', nargs='?')
    p.add_argument('--self-test', action='store_true')
    a = p.parse_args()
    if a.self_test:
        self_test()
    elif a.zip:
        print(json.dumps(review(a.zip), ensure_ascii=False, indent=2))
    else:
        p.error('provide a diagnostic ZIP or --self-test')
