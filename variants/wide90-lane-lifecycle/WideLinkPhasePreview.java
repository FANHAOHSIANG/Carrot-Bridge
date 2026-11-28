package com.navipilot.obf;

/** Experimental UI annotation only, not a traffic-light state or permission. */
public final class WideLinkPhasePreview {
    public static final long MAX_AGE_MS = 1000;
    private WideLinkPhasePreview() {}
    static String phase(int raw) {
        return raw == 2 ? "green_candidate" : raw == 4 ? "red_candidate" : "unknown";
    }
    static int match(int[] codes, int[] seconds, int remain, long ageMs, long stampDeltaMs) {
        if (codes == null || seconds == null || codes.length != seconds.length || codes.length > 128
                || remain < 1 || remain > 999 || ageMs < 0 || ageMs >= MAX_AGE_MS
                || stampDeltaMs < -MAX_AGE_MS || stampDeltaMs > MAX_AGE_MS) return -1;
        int result = -1, count = 0;
        for (int i = 0; i < codes.length; i++) {
            if (seconds[i] != remain) continue;
            if (++count > 1) return -1; // Multiple intersections can share countdowns.
            result = codes[i];
        }
        return result >= 0 && result <= 255 ? result : -1;
    }
}
