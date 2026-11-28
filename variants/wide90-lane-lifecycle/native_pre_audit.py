"""Read-only review of native SmartSpeed capture. No C4 or vehicle output."""
import argparse
import csv
import json
from collections import Counter
from zipfile import ZipFile

HIGHWAY_KPH = 85
STATES = frozenset(('None', 'RampProtection', 'MainlineToRamp', 'RampToMainline', 'CurveHold',
                    'WaitingForMainlineLimit', 'WaitingForConfirmation', 'RecoveryTimedOut'))


def speed(v):
    return v if type(v) is int and 10 <= v <= 200 else None


def classify(d):
    if not isinstance(d, dict) or d.get('control_input') is not False or d.get('schema') != 1:
        return 'invalid_capture'
    state = d.get('transition_type')
    if not isinstance(state, str) or state not in STATES:
        return 'unknown_state'
    if state == 'None':
        return 'normal_road'
    if state in ('WaitingForMainlineLimit', 'WaitingForConfirmation', 'RecoveryTimedOut', 'CurveHold', 'RampProtection'):
        return 'native_' + state
    if (type(d.get('route_generation')) is not int or d['route_generation'] < 0
            or type(d.get('received_at_ms')) is not int or d['received_at_ms'] <= 0
            or type(d.get('remaining_distance_m')) is not int or not 0 <= d['remaining_distance_m'] <= 2_000_000):
        return 'missing_context'
    target = speed(d.get('target_kph'))
    output = speed(d.get('output_kph'))
    if target is None or output is None:
        return 'missing_speed'
    # Only an observed road-limit field can classify the current road.
    # Never promote a policy target, previous output or ego speed to a road limit.
    # Raw provider limit is not independently verified; this is observation only.
    road = speed(d.get('raw_limit_kph'))
    if road is None:
        return state + '_road_limit_unknown'
    # Future mainline limit is not separately available in this capture.
    # Do not infer it from the recovery target.
    return state + ('_high_reference' if road > HIGHWAY_KPH else '_low_reference')


def review(path):
    counts = Counter()
    rows = []
    with ZipFile(path) as archive:
        for name in sorted(archive.namelist()):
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
                    if event.get('event') == 'amap_native_smart_speed':
                        d = event.get('data')
                        label = classify(d)
                        counts[label] += 1
                        if isinstance(d, dict):
                            rows.append({k: d.get(k) for k in ('route_generation', 'received_at_ms', 'transition_type', 'raw_limit_kph', 'corrected_limit_kph', 'previous_output_kph', 'output_kph', 'target_kph', 'remaining_distance_m') } | {'wall_ms': event.get('wall_ms'), 'classification': label})
                    elif event.get('event') == 'amap_auto_packet':
                        d = event.get('data')
                        p = d.get('payload') if isinstance(d, dict) else None
                        if isinstance(p, dict) and p.get('KEY_TYPE') == 10001:
                            counts['legacy_raw_10001'] += 1
                            v = speed(p.get('LIMITED_SPEED'))
                            if v is not None and v > HIGHWAY_KPH:
                                counts['legacy_high_limit_only'] += 1
                    elif event.get('event') == 'speed_wire':
                        d = event.get('data')
                        e = d.get('envelope') if isinstance(d, dict) else None
                        v = e.get('value') if isinstance(e, dict) else None
                        if isinstance(v, dict) and isinstance(v.get('pre_adjust'), dict):
                            counts['legacy_pre_wire'] += 1
    return counts, rows


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('zip')
    p.add_argument('--csv')
    a = p.parse_args()
    counts, rows = review(a.zip)
    print(json.dumps({'counts': dict(counts), 'native_samples': len(rows), 'control_usable': False}, ensure_ascii=False))
    if a.csv and rows:
        with open(a.csv, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)
