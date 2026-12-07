# Decisions log

Choices made during the Nov 2026 UX rebuild, each with a one-line reason.

## Product and IA
1. **The requester is the primary user; `/` is "Need blood".** They are the most stressed and the most time-critical.
2. **Split "need blood" from "can they donate?"** Both used to share one textarea; they are different jobs with different answers.
3. **Structured pickers (group, city) plus optional free text.** Tapping is faster and more reliable under stress than typing, and the agent's parser now gets the group and city explicitly.
4. **Bank numbers show before and during the search.** Calling a bank is the fastest real action; it must never wait on a 10–30 s model call.
5. **"Not sure" is a valid blood group answer.** It shows banks and guidance instead of silently defaulting to O−, which the backend used to do.
6. **Real URLs for every view** (`/`, `/ask`, `/nearby`, `/donor`, `/activity`), so Back, refresh and sharing work.
7. **Dispatch stays available without auth, behind a confirmation dialog.** The plan restricts it to coordinators, but auth isn't built; the dialog plus sandbox labelling is the safest interim.
8. **The donor screen uses an explicit "Act as test donor" picker.** The old toggle silently changed a random donor; pretending to have sign-in would be worse.

## Honesty and safety
9. **The numeric "confidence" is not shown.** The backend returns a constant (0.95 for Gemini, 0.85/0.90 for the fallback), not a probability. The UI shows which engine answered and the guideline rules used.
10. **Every simulated item carries the hatched "simulation tape".** Sandbox status must be visible where the action happens, not only in a banner.
11. **Real mode is labelled "delivery not connected".** `NotificationService` in real mode only prints; claiming delivery would be false.
12. **Removed the "DGHS/NBTC compliant" and "End-to-end encrypted" footer badges.** Neither is true.
13. **Phone hashing is described as "a SHA-256 hash, never plain text", not "one-way".** Unsalted hashes of 10-digit numbers can be brute-forced; we shouldn't overclaim.
14. **A retry after partial failure resends only to failed donors**, and alerted donors are marked "alert sent from this device". This prevents double-alerting without server idempotency keys (still planned).
15. **Recently-donated donors must confirm 12 weeks have passed** before switching to available.
16. **Emergency numbers 112 and 108 appear in the footer and every server-error state.** These are India's national emergency and ambulance numbers. 104 is mentioned only as a health helpline "in most states", because it varies.
17. **Exact-group donor matching only, said out loud.** Compatibility matching is clinical logic that needs sign-off; the UI states the limit.

## Backend changes (all additive or validation-only)
18. **Route handlers are now sync `def`.** FastAPI runs them in a thread pool, so a slow Gemini call no longer freezes `/health`, `/api/banks` and the rest.
19. **The memory DB has a lock.** Thread-pooled handlers shared one SQLite connection, and races returned neutral reliability defaults (found in browser testing).
20. **Gemini has a 25 s timeout (`GEMINI_TIMEOUT_SECONDS`).** Observed calls took 25–115 s; the cited rule-based fallback answers instead.
21. **`/api/query` honours `location` and `blood_group`** when the text doesn't mention them. Previously the pickers were ignored.
22. **`/api/query` returns `sources` and `engine`.** The UI needs the guideline text and which engine answered to show its working.
23. **Banks for unknown cities return `supported: false` and an empty list.** Previously Mumbai returned Sonipat banks "2.3 km away".
24. **Banks carry `source` and `distance_method`.** This tells users whether a list came from data.gov.in or the built-in fallback, and whether a distance is by road or a straight line.
25. **Bank lookups are cached for 5 minutes, and data.gov.in is skipped for 60 s after a failure.** Each lookup was taking 5–10 s on timeouts.
26. **`/api/donors/toggle` validates input:** 404 for unknown donors, and only `available`/`unavailable` can be set.
27. **Bank alert text no longer says "Donors have been notified".** It was sent whether or not that was true.
28. **Audit previews are 200 characters, not 50.** A coordinator needs to see what was actually sent.
29. **The agent prompt no longer calls banks "verified" and doesn't repeat lists the UI already shows.**

## Visual and technical
30. **Atkinson Hyperlegible + IBM Plex Mono, self-hosted via `next/font`.** These were chosen for legibility under stress, and self-hosting avoids runtime font requests.
31. **Light warm-paper theme by default, full dark theme via `prefers-color-scheme`.** Hospital corridors are bright; night use needs dark.
32. **Replaced the Material Symbols web font with tree-shaken `lucide-react` SVGs.** The font rendered words like `water_drop` until it loaded.
33. **Removed `axios` and `zustand`.** `fetch` plus a small typed client and React context are enough.
34. **Native `<dialog>` and native `<select>`/radios.** They give focus trapping, Escape handling and arrow-key behaviour for free, and the best mobile pickers.
35. **The top nav appears from 1024 px; below that, a bottom tab bar.** At 820 px the top nav wrapped.
36. **The answer renderer (`react-markdown`) is lazy-loaded.** Home first-load JS dropped from 148 kB to 114 kB.
37. **Last successful bank list is cached in `localStorage` per city**, so numbers remain callable offline or when the server is down.
