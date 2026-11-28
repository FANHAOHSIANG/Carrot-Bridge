"""Offline-only classification of AMap Auto observations; never emits guidance or commands."""
import collections
import json
import sys
import zipfile


def classify(event, payload):
    if event != 'amap_auto_packet' or not isinstance(payload, dict) or payload.get('KEY_TYPE') != 10001:
        return None
    old, new = payload.get('ICON'), payload.get('NEW_ICON')
    if type(old) is not int or (new is not None and type(new) is not int):
        return 'unknown'
    if new not in (None, 0, old):
        return 'conflicting_icons'
    if old == 66:
        return 'native_elevated_right_exit_label'
    if old in (4, 5, 65):
        return 'ordinary_bearing_not_exit'
    return 'other'


def replay(path):
    counts = collections.Counter()
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if not name.endswith('.jsonl'):
                continue
            with archive.open(name) as stream:
                for line in stream:
                    try:
                        row = json.loads(line)
                    except (ValueError, UnicodeError):
                        continue
                    if not isinstance(row, dict) or not isinstance(row.get('data'), dict):
                        continue
                    kind = classify(row.get('event'), row['data'].get('payload'))
                    if kind is not None:
                        counts[kind] += 1
    return dict(counts)


if __name__ == '__main__':
    print(json.dumps(replay(sys.argv[1]), indent=2))
