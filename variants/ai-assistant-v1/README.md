# wide.95 candidate — 94 baseline
Offline POI index compiled from Taiwan Tourism Administration dataset IDs 7777, 7779, 7780 (Open Government Data License 1.0). Includes valid coordinates for attractions, restaurants and hotels; not a comprehensive Taiwan address index. No Google result scraping or paid API. Google Maps remains fallback with explicit coordinate share/paste.
User reports AMap Auto automatic send enabled. For selected car source, plan driving route in AMap mobile with confirmed WGS84 destination; rely on native send, do not claim delivery or route adoption. On-device verification required. No control modification. Local wake unchanged from 94.
CI downloads published JSON ZIP files, rejects empty datasets, packages source-attributed TSV, retains hashes in CI logs. Build and original signing are separate. No signed release yet.

## wide.96
Fix Google system speech error reported on car head unit. Tap speech uses Vosk directly, no RecognizerIntent. One-shot capture starts after model loads, 15 s command window; if continuous mode was already enabled, return to standby. Foreground microphone/notification permission required. Same offline POI snapshot as successful wide95 build. Device microphone and Vosk initialization still require on-device test. No vehicle-control changes.

## wide.97
Native Android speech API is the first entry; explicit user action, microphone permission, call-mode check, 20 s timeout, visible error code. Current map native microphone remains independent. ChatGPT official launch uses PackageManager with package query and API 33 IntentSender fallback; web / Play fallback, does not embed subscription or auto-start voice. Vosk remains opt-in. No new paid API, no vehicle-control changes. Device validation pending.

## wide.98
Remove the main-screen floating GPT assistant button entirely; preserve assistant functions inside the existing Display & Layout settings dialog (語音與 GPT 助理). No main screen overlay or new touch target. Existing layout and collapse/expand controls are unchanged. Build fails if the existing settings-dialog hook is not found. Device visual verification remains pending.
