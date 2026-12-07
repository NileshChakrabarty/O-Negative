# O-Negative — UX Audit (prototype as of 15 Nov 2026)

Method: read every backend route, the agent, data, memory and notification layers, and the single
1,000-line `ChatInterface.tsx`; ran the backend (`USE_SQLITE=true`) and frontend locally; used the app
at 390 px and desktop widths; called each endpoint directly with `curl` and timed it.

## Who uses it, and in what state

| User | State of mind | Job to be done |
|---|---|---|
| **Requester** (family member) | Frightened, on a phone in a hospital corridor, patchy network, unfamiliar with medical terms | "Get the right blood to my relative as fast as possible, without broadcasting my number." |
| **Asker** (same person, or a would-be donor) | Worried, wants a straight answer | "Can this person donate right now? If not, when?" |
| **Donor** | Willing, protective of privacy and time | "Let the network know whether I can be called, and nothing more." |
| **Coordinator** (hospital staff / NGO volunteer) | Busy, accountable | "See ranked, eligible donors and nearby banks; send an alert deliberately; prove what was sent." |

The requester is the highest-stakes user, so they get the default screen, the biggest type, and the
fewest decisions.

## Findings, ranked by harm

### Trust and honesty (critical)
1. **Every donor shows as "Not eligible now".** The UI compares `availability_status === 'AVAILABLE'`;
   the API returns lowercase `available`. The headline count "0 donors available" is always wrong, and
   the Contact button never appears in the network view.
2. **Failed alerts are reported as sent.** `confirmDispatch`'s `catch` shows "Emergency alert dispatched
   to …". A network failure tells a frightened family that help is on its way.
3. **Other cities get Sonipat banks with invented distances.** The city picker offers Chennai, Mumbai and
   Bangalore; the backend has no data there and returns Sonipat/Panipat banks as "2.3 km away".
   A family could be sent to a bank 2,000 km away.
4. **The city and blood-group pickers do nothing for the AI.** `/api/query` ignores `location` and
   `blood_group`; the agent defaults to Sonipat / O- unless the text names them.
5. **False badges.** The footer claims "DGHS/NBTC compliant" and "End-to-end encrypted"; neither is true.
   The sandbox banner is hard-coded, so it would still say "simulated" if the server were in real mode, and
   real mode does not actually send anything either (status `attempted_real`).
6. **The confidence score is not a confidence score.** It is a hard-coded 0.95 when Gemini answers and
   0.85/0.90 for the fallback, shown as "95% confidence".
7. **Bank alert text says "Donors have been notified"** whether or not any donor was.
8. **Bank sources are mislabelled.** The reasoning trail says "Queried data.gov.in directory" even when the
   built-in fallback list was used.
9. **"I'm a donor" toggles a random person.** The availability switch flips `donors[0]` of whatever list
   is loaded, and the local switch state is never read back from the server.

### Speed (critical)
10. **One AI request freezes the whole service.** Route handlers are `async def` but call blocking code,
    so a 25–115 s Gemini call blocks `/health`, `/api/banks` and everything else. There is no timeout on
    the Gemini call.
11. **Nothing useful appears until the AI finishes.** The nearest blood bank and its phone number, which is
    the most useful fact for a requester, is known in under a second but is hidden behind a 25 s+ spinner
    that says "Analyzing...".
12. Bank lookups for unknown cities take ~10 s (two external calls, long timeouts, no cache).

### Clarity and hierarchy
13. One textarea serves two different jobs ("I need blood" and "can this person donate?"). The examples
    include "Rh-null platelets", which no requester will relate to.
14. The answer is a wall of markdown. The direct answer is not pulled out; banks and donors appear as
    identical-looking rows with a bell icon, and "tap to send alert" is easy to trigger by mistake.
15. Rule citations are buried in an accordion as raw IDs ("anemia_hemoglobin_female_001"). The actual
    guideline text is never shown, so a reader can't check the claim.
16. Donor IDs like "Donor Sonipat 001" appear without saying they are test records, and the reliability
    figures come from seeded data.

### Mobile and slow networks
17. Icons come from the Material Symbols web font. Until it loads (or if it fails) the screen shows words
    like `water_drop` and `notifications_active`. Inter and JetBrains Mono load from Google at run time.
18. The page polls four endpoints every 15 s, even in a background tab, and redownloads the audit log on
    every request.
19. There is no offline or "server unreachable" state, and no cached copy of the last bank list.
20. The mobile tab bar sits under the header; on small screens the example chips and Search button wrap
    into a cramped block.

### Accessibility
21. The confirmation modal is a `div`: no focus trap, no Escape, no `role="dialog"`, and focus is not
    returned afterwards.
22. Hover styles are set with `onMouseEnter` inline handlers; there are no visible focus styles anywhere.
23. Status is shown by colour alone in several places (pulsing dot, badges); results arrive with no
    `aria-live` announcement.
24. Muted text (`#9CA3AF` on `#FAFAF8`) is about 2.5:1, below WCAG AA.
25. The four views are buttons with local state, not URLs, so Back doesn't work and nothing can be linked.

### Error and edge states
26. The API being down shows "Loading..." forever on the home cards.
27. There are no empty states for "no donors of this group", "no banks in range" or "unsupported city".
28. Audit entries vanish when the server restarts (in-memory list), and the UI doesn't say so.
29. There is no favicon (404 on every load).

## What the rebuild must do
- Show the nearest bank's phone number within a second, while the assessment is still being prepared.
- Split the entry into two clear intents, and use structured pickers instead of free-text guessing.
- Put the direct answer first, with the guideline text and its source one tap away.
- Label every simulated, fallback or test-data element where it appears, not only in a banner.
- Make dispatch a deliberate, previewed, keyboard-safe action that reports the server's real result.
- Fix the backend defects above that make the UI lie (case mismatch, blocking handlers, fabricated
  distances, ignored filters, misleading bank text).
