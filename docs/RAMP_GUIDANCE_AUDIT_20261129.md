# Ramp guidance audit — 2026-11-29

Scope: offline review only. No changes to live navigation delivery or vehicle control.

## Evidence
App diagnostic archive (2026-11-28, wide.89): Link current-maneuver observations: 5=670, 65=274, 66=21. Output observations: unmapped=3386, arrived=28, waiting=3; all 3417 had present=false and c4_receipt=false. Counts are repeated samples, not distinct maneuvers.

Auto broadcast KEY_TYPE 10001: ICON 5/NEW_ICON 5 appeared 383 times with a nonempty EXIT_NAME_INFO and 1073 times without it. ICON 66 appeared 47 times without an exit name. Raw Link segment examples contain split=0 for all sampled 5/65/66 segments. Therefore neither the icon alone nor an exit-name field proves the desired vehicle lane or that an off-ramp maneuver is active.

## Source semantics
- AutoSDK 500 ManeuverIconID documents 0x05 as slight right, not explicitly off-ramp: https://a.amap.com/amapauto/static/bl/500/android/api/classcom_1_1autonavi_1_1gbl_1_1guide_1_1model_1_1_maneuver_icon_i_d.html
- Newer iOS navigation SDK documents 65/66 as keep left/right: https://a.amap.com/lbs/static/unzip/iOS_Navi_Doc/_a_map_navi_common_obj_8h.html
- The exact installed Link/Broadcast protocol version and meaning of 65/66 still need source-specific confirmation; do not assume cross-SDK equivalence.

## Status
The 2026-11-29 C4 archive (10 segments) SHA-256 matches its manifest: 67f8405cf8740b9ae6f897ec95dd9ea8969f34470b0bfebb3e8b17fd1d40ef41. Rlog decoding was not completed (matching schema and decoding dependencies unavailable in this runtime). There is no established matching C4 receipt or lane-change outcome for these samples. The current installed APK may differ from the main repository's documented version.

Do not convert slight/keep direction into an off-ramp or lane-change request without source-specific evidence. Preserve existing validated native navigation paths; unknown events remain observations only. This branch is not an APK release or vehicle-control restoration.

## Upstream source and regression-test confirmation (2026-11-29)
Pinned Navipilot source: 91d77de4fd7650ebc76c38cf4b47ede503f6d0dc (latest-snapshot at inspection).
- https://github.com/jixiexiaoge/navipilot/blob/91d77de4fd7650ebc76c38cf4b47ede503f6d0dc/app/src/main/java/com/jixiexiaoge/drivingassist/AmapManeuver.kt
- https://github.com/jixiexiaoge/navipilot/blob/91d77de4fd7650ebc76c38cf4b47ede503f6d0dc/app/src/test/java/com/jixiexiaoge/drivingassist/AmapManeuverTest.kt

The source explicitly distinguishes Auto broadcast and mobile SDK code domains. Its test `generic bearings are not ramp or fork instructions on the wire` confirms that ordinary bearings are withheld, while the specific elevated right-exit classification is supported by the native mapping. This confirms a plausible original CP behavior; it does not prove a particular recorded maneuver occurred. The Link protocol observed in our application is not automatically equivalent to the upstream mobile SDK or Auto broadcast. Do not reuse those tables for Link without evidence. Upstream test source was inspected, not executed here. The research branch has no live behavior change or APK build.
