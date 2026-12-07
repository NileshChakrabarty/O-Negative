# O-Negative Design System

## Principles
1. **The phone number comes first.** For a requester, the most useful thing on screen is the nearest
   blood bank and a Call button. It appears within a second and never waits for the AI.
2. **Say what is real.** Simulated alerts, fallback answers, test donors and straight-line distances are
   labelled where they appear, not only in a banner.
3. **One decision per screen.** Each route serves one job. Pickers replace free-text guessing wherever we
   can.
4. **Show the working.** Every assessment comes with the guideline text it was based on and its source,
   one tap away.
5. **Calm, not alarming.** Red is reserved for the primary action and blood groups. Status uses words
   *and* colour, never colour alone.

## Information architecture

| Route | Name in nav | Primary user | Job |
|---|---|---|---|
| `/` | Need blood | Requester | Pick group + city → call a bank now; see ranked donors; read the assessment |
| `/ask` | Can they donate? | Requester / donor | Describe a situation → direct answer + cited guidelines |
| `/nearby` | Nearby | Coordinator | Banks and donors for any city/group; alert donors deliberately |
| `/donor` | I'm a donor | Donor | Set own availability; see exactly what others can see |
| `/activity` | Alert log | Coordinator | Every alert sent, its real status, masked recipient |

Navigation: a bottom tab bar under 1024 px (phones and tablets, within thumb reach), a top bar from 1024 px. Every view is a URL, so
Back, refresh and deep links all work.

## Tokens

### Colour (CSS custom properties in `app/globals.css`, light and dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#FAF8F4` | `#141210` | Page background (warm, low glare) |
| `--surface` | `#FFFFFF` | `#1C1A17` | Cards, dialogs |
| `--sunken` | `#F1EEE8` | `#262320` | Inputs, inset panels |
| `--ink` | `#1A1714` | `#F2EEE7` | Primary text (16.8:1) |
| `--ink-2` | `#4A443D` | `#C8C1B5` | Secondary text (9:1) |
| `--ink-3` | `#665F56` | `#A39B8E` | Muted text, min AA 5.4:1 |
| `--line` / `--line-strong` | `#E3DED5` / `#8C8579` | `#34302B` / `#6E675D` | Dividers / control borders (3:1) |
| `--blood` / `--blood-fill` | `#A3122A` | `#FF8A9A` / `#B8213A` | Primary action, blood groups |
| `--blood-wash` | `#FBEBEE` | `#33171C` | Selected chip background |
| `--safe` / `--safe-wash` | `#0E6B3B` / `#E7F3EA` | `#7FD6A0` / `#15291D` | Available, eligible, done |
| `--wait` / `--wait-wash` | `#7A4A00` / `#FBF0D9` | `#F0C36A` / `#2E2412` | Deferred, simulated, fallback |
| `--info` / `--info-wash` | `#1E4F8F` / `#EAF0F8` | `#9DBEF0` / `#17233A` | Sources, neutral notices, focus ring |

All text pairs were measured at ≥ 5.4:1 (WCAG AA for small text needs 4.5:1).

### Type
- **Atkinson Hyperlegible** (400, 700), designed by the Braille Institute for low-vision readers. Its
  letterforms stay distinct (I/l/1, O/0) when someone is reading a phone number on a shaking screen.
- **IBM Plex Mono** (400, 500) for IDs, hashes and phone numbers, the things people copy or read aloud.
- Both are self-hosted through `next/font`: no layout shift and no runtime request to Google.

| Step | Size / line-height | Use |
|---|---|---|
| `text-xs` | 13 / 18 | Meta, timestamps |
| `text-sm` | 15 / 22 | Secondary copy, labels |
| `text-base` | 17 / 26 | Body (larger than usual, for stressed reading) |
| `text-lg` | 20 / 28 | Card titles |
| `text-xl` | 26 / 32 | Page titles (mobile) |
| `text-2xl` | 34 / 40 | Page titles (desktop) |

Blood groups are always written with a true minus sign (`O−`, U+2212) in display text, and as ASCII in
API payloads.

### Space, shape and depth
- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: 8 px controls, 12 px cards, full for pills.
- Depth comes from borders and a single soft shadow on raised layers (dialogs, sticky bars). There are
  no gradients.
- Touch targets ≥ 44 × 44 px. Page gutter 16 px on mobile, max content width 1120 px.

### Motion
- 120 ms for colour/opacity, 200 ms ease-out for things entering. Nothing bounces.
- The only continuous animation is the working indicator while an assessment is prepared.
- `prefers-reduced-motion: reduce` removes all transitions and animations.

## Signature elements
- **Simulation tape.** A diagonal amber/ink hatch strip (`.sim-tape`) on anything that did not really
  happen: simulated alerts, the confirm button in sandbox mode, log entries. You can recognise it without
  reading it, and it can't be mistaken for a success state.
- **Blood-group tag.** A squared tag with the group in bold display type (`BloodTag`). It's the one place
  red is used decoratively.
- **Provenance line.** A single muted line under data that says where it came from and how it was
  worked out, e.g. "Built-in directory · straight-line distance". (`Provenance`)

## Components (`frontend/components/`)

| Component | Purpose | Notes |
|---|---|---|
| `AppShell` | Header, nav, mode badge, offline banner, footer | Skip link; `aria-current` on nav |
| `ModeBadge` | "Alerts simulated" / "Live mode: delivery not connected" | Reads the server, never hard-coded |
| `BloodGroupPicker` | 8 groups + "Not sure" as a radio group | Arrow keys move, Space selects |
| `CityPicker` | Native `<select>` of supported cities | Native control gives the best mobile UX |
| `BankCard` | Name, distance + method, address, Call (tel:) | Nearest bank gets the primary style |
| `DonorRow` | Anonymous label, group, status, "replied to 9 of 10 alerts" | Checkbox for selection; test-data tag |
| `AssessmentCard` | Direct answer, engine label, disclaimer, "How we worked this out" | Sources show full guideline text |
| `DispatchDialog` | Native `<dialog>`: recipients, bank, exact message preview, mode warning | Focus trapped, Esc closes, returns focus |
| `StatusPill` | Word + colour + icon | Never colour alone |
| `Notice` | info / wait / error / safe inline messages | `role="status"` or `role="alert"` |
| `EmptyState`, `Skeleton` | Empty and loading states | Skeletons match final layout |
| `Toast` | Short result confirmation | `aria-live="polite"`; errors stay until dismissed |

## Patterns

**Loading.** Fast data (banks, donors) shows skeletons. The assessment shows what it is doing and an
elapsed-seconds counter ("usually 10–30 s"). We do not show fake step-by-step progress.

**Errors.** Each says what happened, what still works, and what to do. If the server can't be reached,
show the last saved bank list (cached on the device) and the national emergency numbers
**112** (emergency) and **108** (ambulance).

**Offline.** A banner appears when `navigator.onLine` is false; actions that need the server are disabled
with a reason.

**Risky actions.** Sending an alert always goes through `DispatchDialog`, which shows the exact message,
the recipients (masked), and in sandbox mode the words "Simulated: no SMS will be sent". The result
shown is the server's per-recipient status, never an optimistic guess.

**Privacy.** No donor name, phone number or exact location is ever rendered. Donors appear as
"Donor #001 · Sonipat". Phone numbers appear only masked (`•••• 3210`), and hashes truncated.

**Copy.** Plain words, second person, short sentences. Say "can't donate yet", not "temporary
deferral". Say "replied to 9 of 10 past alerts", not "90% reliability".
