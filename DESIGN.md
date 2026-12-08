# BitByBit design system

**Direction: Studio frame, Pixel heart, RPG map.** A calm developer workspace (Studio) is the base.
Warmth (Cozy Pixel) is saved for the moments that should feel good. The curriculum is drawn as a
skill map (from the RPG exploration), rendered in Studio's restrained style.

The explorations behind this choice live on the design canvas "BitByBit design directions".

## Principles

1. **Workspace on desktop, ritual on mobile.** Desktop is dense and keyboard-friendly: sidebar, lists,
   panels. Mobile is one thing at a time with big thumb targets and a vertical path.
2. **One curriculum, two views.** The same topic graph renders as a branching skill map on wide screens
   and as a vertical path on narrow ones. Both read the same mastery data (`topicPerformance`).
3. **Rows before cards.** Group related items in one panel separated by hairlines. A card is for a thing
   you can act on as a unit (the daily challenge), not for every list item.
4. **One dark block per screen.** The graphite "next up" panel marks the single most useful action.
   Nothing else on the screen competes with it.
5. **Rewards stay calm.** XP, levels and achievements follow the existing rules. No lives, energy,
   loss alarms or streak-freeze shops. Missed days are neutral, never red.
6. **Pixel is a seasoning.** The pixel face is only for numbers that matter (level, streak) and for
   Bit. Never for body text, labels or buttons.
7. **Honest content.** No invented stats or testimonials. Copy is plain, sentence case, no guilt.

## Color

Every color in components comes from a token in `src/app/globals.css`. Never hardcode hex values.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F4F5F7` paper | `#14161A` | Page canvas |
| `--surface` | `#FFFFFF` sheet | `#1B1E23` | Panels, sidebar |
| `--surface-2` / `-3` | `#EEF0F3` / `#E4E7EC` | `#22262C` / `#2A2F36` | Hover, tracks, empty bits |
| `--border` / `-strong` | `#E2E4E9` / `#D5D8DE` | `#2C3138` / `#3A4048` | Hairlines, inputs |
| `--text` | `#17191E` graphite | `#E8EAED` | Body text |
| `--text-muted` / `-faint` | `#4A505B` / `#5A606B` | `#A9AFB8` / `#8C929B` | Secondary text (all ≥ 4.5:1) |
| `--accent` / `-fill` / `-soft` | `#0C7A5E` / `#14A37E` / `#DCF2E9` | `#4FDCAA` / `#2CC792` / `#143127` | The bit teal: done, primary |
| `--xp` / `--xp-fill` | `#9A5D00` / `#C77D10` | `#F5B54A` / `#D9952A` | XP, Core difficulty, Learning |
| `--signal` | `#3D63DD` | `#8DA6F5` | Focus rings, Stretch difficulty, selection |
| `--panel` / `--panel-text` | `#17191E` / `#F4F5F7` | `#0E1013` / `#F4F5F7` | The one dark "next up" block |

Difficulty is shown as **Warm-up** (teal), **Core** (amber) and **Stretch** (blue). Never red.
Topic standing: **Strong** (solid teal), **Building** (teal outline), **Learning** (amber outline),
**New** (dashed grey). Shape and fill differ as well as hue, so color is never the only signal.

## Type

| Role | Face | Notes |
| --- | --- | --- |
| UI and reading | IBM Plex Sans (variable) | 400 body, 500 labels, 600 headings |
| Code | IBM Plex Mono 400/500 | Same metrics family as the UI face |
| Pixel numbers | Pixelify Sans (variable) | Level, streak count, Bit. 16px minimum |

Scale (rem): 0.8125 · 0.875 · 1 · 1.125 · 1.375 · 1.75. Headings use `-0.01em` tracking.
Labels are sentence case; no all-caps eyebrows.

## Shape, space and elevation

- Radii: bits `3px`, controls `6px`, panels `10px`, mobile sheets `14px`.
- Spacing on a 4px grid; panels pad 16–24px; list rows are at least 44px tall.
- Elevation comes from borders, not shadows. `--shadow-md` is for menus and dialogs only.

## Iconography

lucide-react at 18–20px with a 2px stroke on the 24px grid. Square bits (the staircase mark) are the
brand motif: progress bars made of bits, the Bit Calendar, and topic nodes.

## Motion

- **Signature moment:** when a day's goal completes, its Bit Calendar square fills from the corner in
  four steps (about 480 ms). This is the only celebratory animation.
- Everything else is 120–200 ms ease-out, and only in response to a person's action.
- `prefers-reduced-motion` removes all animation (already enforced globally).

## Layout

- **Desktop (≥ 768px):** 15rem sidebar (wordmark, nav, habits, level), content up to 72rem. Today uses a
  main column plus a 20rem right rail (Bit Calendar, streak, consistency).
- **Mobile:** top bar with level chip, bottom nav with four or five items, content in one column.
- **Skill map:** on desktop (≥ 1024px), topic groups are columns and prerequisite edges connect nodes;
  selecting a node opens a detail panel. Below that width, the same topics are a vertical path in
  curriculum order, and tapping a topic expands its detail. It follows the profile's language (Java,
  Python, JavaScript or SQL). Edges for every language live in `src/content/topic-graph.ts`, and the map
  is built by the pure `buildSkillMap` in `src/domain/skill-map.ts`.
- **Standing marker:** a square bit that fills as a topic gets stronger: dashed outline (not started),
  one corner (learning), half (building), full (strong). The suggested next topic carries a blue "Next" tag.
- **Lesson:** focus mode, no sidebar. The code pane and the question sit side by side on desktop and
  stack on mobile.

## Bit (the companion)

Bit is the staircase mark with a face: the bright top bit sitting on the logo's steps
(`src/components/brand/bit.tsx`). Moods: `happy` (default), `cheer` (a clean result) and `resting`
(rest days). Bit is never sad or disappointed. Used sparingly: the challenge and lesson results screen,
the Today rest-day card, the Insights empty state and the empty question search. Decorative only
(`aria-hidden`); the text beside it carries the meaning.

## Accessibility

- Text contrast is at least 4.5:1 (3:1 for 24px+). Focus rings are 2px `--signal` with a 2px offset.
- Every interactive element is a real `<button>`, `<a>` or form control. Graph nodes are buttons with
  accessible names that include the standing ("HashMaps, Learning, 4 of 6 answered").
- The skill map has a list equivalent (the mobile path), so nothing depends on reading the graph.

## Implementation increments

Each lands as its own commit on `design/hybrid-system`, with `npm run check` and the e2e suite green.

1. Tokens and fonts: palette, Plex and Pixelify, dark theme. **Done in this branch.**
2. App shell: sidebar, mobile nav, level card. **Done in this branch.**
3. Today: graphite next-up block, right rail on desktop. **Done in this branch.**
4. Skill map (desktop) and path (mobile) at `/map`, from one topic graph, with unit and e2e tests.
   **Done in this branch.**
5. Lesson screen: focus mode without the sidebar; on desktop (≥1024px) the code pane (with line
   numbers) sits beside the question, on phones they stack. **Done in this branch.** The map, the
   Practice path, the lesson summary and the language picker share one rule: the four standings from
   `topicPerformance`, read through `skillMapFor`.
6. Library in Practice, as tabs beside the path: study plans (one per curriculum group, described in
   `src/content/study-plans.ts`, progress from the same standings) and the question list (search, topic,
   difficulty, type and your-status filters; try one question or practise five from the list). It replaced
   the old "Custom mix" topic picker: the topic filter takes several topics. Logic in
   `src/domain/library.ts`. **Done in this branch.**
7. Bit companion and the Bit Calendar fill moment (`animate-bit-fill`, four steps over 480 ms, only when a
   day's level rises while on screen; never on first render; off under reduced motion). **Done in this branch.**
8. Free and Pro marks on study plans (no billing logic). *Deferred until the monetization model is final.*
