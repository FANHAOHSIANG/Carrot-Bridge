"""Offline early-target PRE curve; no vehicle output or authorization."""
import math


def early_curve(start_kph, target_kph, initial_m, remaining_m, raw_cap=None, other_cap=None):
    values = (start_kph, target_kph, initial_m, remaining_m)
    if any(type(v) not in (int, float) or not math.isfinite(v) for v in values):
        return None
    if not (10 <= start_kph <= 200 and 10 <= target_kph <= 200 and 0 < initial_m <= 2_000_000 and 0 <= remaining_m <= initial_m):
        return None
    if any(v is not None and (type(v) not in (int, float) or not math.isfinite(v) or not 0 <= v <= 250) for v in (raw_cap, other_cap)):
        return None
    window = min(initial_m, 800.)
    steps = max(1, math.ceil(abs(target_kph - start_kph) / 10.))
    descending = target_kph < start_kph
    # Ideal native staircase reaches the final descending step one interval early.
    deadline_m = window / steps if descending else 0.
    span = window - deadline_m
    progress = min(1., max(0., (window - remaining_m) / span)) if span > 0 else float(remaining_m <= window)
    candidate = start_kph + (target_kph - start_kph) * progress
    # No independent mandatory ramp bound is established in the present wire protocol.
    # Never relax the original observed output in the diagnostic comparison.
    bounded = min(candidate, raw_cap, other_cap if other_cap is not None else 250.) if raw_cap is not None else None
    return {'road_window_m': window, 'ideal_target_remaining_m': deadline_m,
            'candidate_kph': candidate, 'bounded_preview_kph': bounded,
            'above_original_cap': raw_cap is not None and candidate > raw_cap + 1e-9,
            'control_usable': False}
