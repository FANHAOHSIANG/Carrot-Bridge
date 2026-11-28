"""Offline comparison of the native ramp distance staircase and continuous candidate.
No device interfaces, no driving commands. The native ideal staircase excludes
its history-dependent per-update clamp and other native states.
"""
import math


def compare(start_kph, target_kph, start_distance_m, remaining_m, native_cap_kph=None, other_cap_kph=None):
    vals = (start_kph, target_kph, start_distance_m, remaining_m)
    if any(type(v) not in (int, float) or not math.isfinite(v) for v in vals):
        return None
    if not (10 <= start_kph <= 200 and 10 <= target_kph <= 200 and 0 < start_distance_m <= 2000000 and 0 <= remaining_m <= start_distance_m):
        return None
    if any(v is not None and (type(v) not in (int, float) or not math.isfinite(v) or v < 0) for v in (native_cap_kph, other_cap_kph)):
        return None
    window = min(start_distance_m, 800)
    progress = min(1., max(0., (window - remaining_m) / window))
    delta = target_kph - start_kph
    steps = max(1, math.ceil(abs(delta) / 10))
    # Native j(): descending counts one initial step; ascending starts at zero.
    # This is the ideal staircase, not the original history-limited output.
    count = min(steps, math.floor(progress * steps) + int(delta < 0))
    if delta < 0:
        stair = max(target_kph, start_kph - 10 * count)
    else:
        stair = min(target_kph, start_kph + 10 * count)
    linear = start_kph + delta * progress
    # A continuous comfort curve may be above a tighter original ceiling.
    # Flag the conflict; never turn an offline curve into a control output.
    bound = min(v for v in (stair, native_cap_kph, other_cap_kph) if v is not None)
    return dict(progress=progress, ideal_stair_kph=stair, linear_candidate_kph=linear,
                conservative_preview_kph=min(linear, bound),
                above_original_or_other_cap=linear > bound + 1e-9,
                control_usable=False)
