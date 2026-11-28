#!/usr/bin/env python3
"""Offline navigation transport audit. No sockets, vehicle commands, or live guidance output."""
import argparse
from collections import Counter
import json
import zipfile

def audit(path):
    events, output, link_ids, auto_icons, decisions = (Counter() for _ in range(5))
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if not name.endswith(".jsonl"):
                continue
            with archive.open(name) as stream:
                for line in stream:
                    try:
                        row = json.loads(line)
                    except (ValueError, UnicodeError):
                        continue
                    if not isinstance(row, dict):
                        continue
                    event, data = row.get("event"), row.get("data", {})
                    if not isinstance(data, dict):
                        continue
                    events[str(event)] += 1
                    payload = data.get("payload", {})
                    if event == "amap_link_output":
                        output[(str(data.get("stream")), str(data.get("reason")),
                                data.get("present") is True, data.get("c4_receipt") is True)] += 1
                    elif event == "amap_link_decision":
                        decisions[(str(data.get("raw_maneuver")), str(data.get("reason")))] += 1
                    if not isinstance(payload, dict):
                        continue
                    if event == "amap_link_packet":
                        items = payload.get("datas", [])
                        if not isinstance(items, list):
                            continue
                        for item in items:
                            value = item.get("data") if isinstance(item, dict) else None
                            if isinstance(value, dict) and type(value.get("curManeuverID")) is int:
                                link_ids[value["curManeuverID"]] += 1
                    elif event == "amap_auto_packet" and payload.get("KEY_TYPE") == 10001:
                        icon = payload.get("ICON")
                        if type(icon) is int:
                            auto_icons[(icon, bool(payload.get("EXIT_NAME_INFO")))] += 1
    return {
        "events": dict(events),
        "link_raw_ids": dict(link_ids),
        "link_decisions": [{"raw_id": k[0], "reason": k[1], "count": n} for k,n in decisions.items()],
        "link_outputs": [{"stream": k[0], "reason": k[1], "present": k[2], "receipt": k[3], "count": n} for k,n in output.items()],
        "auto_icons": [{"raw_icon": k[0], "has_exit_name": k[1], "count": n} for k,n in auto_icons.items()],
        "note": "Counts are observations, not direction mappings or unique maneuvers. No coordinates or destination names emitted."
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("diagnostic_zip")
    print(json.dumps(audit(parser.parse_args().diagnostic_zip), ensure_ascii=False, indent=2))
