"""Offline audit of already exported AMap Link data. No network or vehicle IO."""
import argparse
import collections
import json
import zipfile


def integer(v):
    return type(v) is int


def lane_match(d):
    m = d.get('laneMatchResult')
    if not isinstance(m, dict):
        return 'missing'
    n, i = m.get('laneCnt'), m.get('laneNum')
    if not integer(n) or not integer(i):
        return 'malformed'
    if n == 0 and i == 0:
        return 'zero_pair'
    if n <= 0 or i < 0 or i > n:
        return 'inconsistent'
    return 'unverified_index'


def guide(d):
    n = d.get('laneCount')
    if not integer(n) or not 1 <= n <= 32:
        return 'invalid_count'
    def codes(k):
        a = d.get(k)
        return a if isinstance(a, list) and len(a) == n and all(integer(x) and 0 <= x <= 255 for x in a) else None
    b, f, o = (codes(k) for k in ('backLane', 'frontLane', 'optimalLane'))
    if b is None or f is None:
        return 'invalid_guide'
    if o is None:
        return 'optimal_missing_or_invalid'
    usable = {i for i, v in enumerate(f) if v != 255}
    optimal = {i for i, v in enumerate(o) if v != 255}
    if not optimal:
        return 'no_optimal_candidate'
    if not optimal <= usable:
        return 'optimal_outside_usable'
    return 'optimal_strict_subset' if optimal < usable else 'optimal_equals_usable'


def audit(path):
    counts = collections.Counter()
    types = collections.Counter()
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if not name.endswith('.jsonl'):
                continue
            with z.open(name) as lines:
                for line in lines:
                    e = json.loads(line)
                    if e.get('event') != 'amap_link_packet':
                        continue
                    counts['packets'] += 1
                    for item in e['data']['payload']['datas']:
                        t, d = item.get('type'), item.get('data')
                        types[str(t)] += 1
                        if not isinstance(d, dict):
                            continue
                        if t == 4:
                            counts['match:' + lane_match(d)] += 1
                        elif t == 14:
                            counts['guide:' + guide(d)] += 1
                        elif t == 16:
                            counts['road_match:' + str(d.get('isMatchNaviPath') is True)] += 1
    return {'counts': dict(sorted(counts.items())), 'types': dict(sorted(types.items())),
            'absolute_lane_verified': False, 'control_usable': False}


def self_test():
    cases = [(lane_match({}), 'missing'), (lane_match({'laneMatchResult': {'laneCnt': 0, 'laneNum': 0}}), 'zero_pair'),
             (lane_match({'laneMatchResult': {'laneCnt': 3, 'laneNum': 0}}), 'unverified_index'),
             (lane_match({'laneMatchResult': {'laneCnt': 3, 'laneNum': True}}), 'malformed'),
             (lane_match({'laneMatchResult': {'laneCnt': 3, 'laneNum': 4}}), 'inconsistent'),
             (guide({'laneCount': 2, 'backLane': [0, 4], 'frontLane': [0, 0], 'optimalLane': [255, 0]}), 'optimal_strict_subset'),
             (guide({'laneCount': 2, 'backLane': [0, 4], 'frontLane': [0, 255], 'optimalLane': [255, 0]}), 'optimal_outside_usable'),
             (guide({'laneCount': 2, 'backLane': [0, 4], 'frontLane': [0, 0], 'optimalLane': [255, 255]}), 'no_optimal_candidate'),
             (guide({'laneCount': 2, 'backLane': [0, 4], 'frontLane': [0, 0]}), 'optimal_missing_or_invalid'),
             (guide({'laneCount': 2, 'backLane': [0], 'frontLane': [0, 0]}), 'invalid_guide'),
             (guide({'laneCount': 2, 'backLane': [0, 4], 'frontLane': [0, 255], 'optimalLane': [0, 255]}), 'optimal_equals_usable'),
             (guide({'laneCount': True}), 'invalid_count')]
    for actual, expected in cases:
        assert actual == expected, (actual, expected)
    return len(cases)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archives', nargs='*')
    p.add_argument('--self-test', action='store_true')
    a = p.parse_args()
    if a.self_test:
        print('self-tests passed:', self_test())
    for f in a.archives:
        print(json.dumps(audit(f), sort_keys=True))
