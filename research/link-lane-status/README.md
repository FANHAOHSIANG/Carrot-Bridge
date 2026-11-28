# Independent Link lane status — source overlay, not an APK
This directory preserves the historical wide56 source files and provides a **separate source overlay** derived from them, on the existing research branch. It is not the verified source of wide.89 and is not part of its build/release pipeline. No APK, signature changes, phone or C4 IO, or vehicle controls. Type 14/15/16 observations are independent of mapped turn guidance; no extra control-related publication is triggered. Status extension rides the next existing status snapshot; explicit null on withdrawal, and 2 s original-observation expiry. The overlay checks selected road segment/link/point indices, connected route geometry and endpoint consistency, and same-source distance <=10 m. This is internal road consistency only; absolute lane remains null. C4 receiver is commit 27548dbd6f36a38450c10ca75c713373ea4de4d7.

JDK-only helper (executed locally, 17 assertions):
```
javac -d /tmp/lane-status src/WideAmapLinkLaneStatus.java tests/LaneStatusChecks.java
java -cp /tmp/lane-status com.navipilot.obf.LaneStatusChecks
```
Full overlay host test (requires the repo's pinned org.json dependency; not run here):
```
javac -cp /path/to/json.jar -d /tmp/lane-status src/*.java tests/*.java
java -cp /tmp/lane-status:/path/to/json.jar com.navipilot.obf.LaneStatusIntegrationChecks
```
All 11 captured type14 samples used legacy unmapped maneuver IDs 5 or 65. In the original diagnostic archive all 5 type2 envelopes were marked truncated; strict replay must not call those full packets. In the selected-geometry-only diagnostic experiment, selected route arrays passed endpoints, segment length sum, and exact link continuity checks; 7/11 guides had compatible recent road context, 12 eligible status snapshots, including one unique optimal candidate; 4 lacked context. Nine type15 withdrawals, one source switch. The experiment is not an Android end-to-end or physical lane validation. A valid guide packet has no explicit physical lane relation to the current link. Latest wide89 sender integration, Android compilation, source identity, and C4 real-time reception remain unverified.