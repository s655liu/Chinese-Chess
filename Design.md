---
name: Xiangqi Pro
description: Tactile, heirloom-inspired Chinese Chess (Xiangqi) web application with AI, online rooms, local play, and interactive rules.
colors:
  ink-obsidian: "#12100E"
  lacquer-slate: "#1B1815"
  walnut-well: "#241F1A"
  rosewood-board: "#2C2118"
  boxwood-disc: "#EFE4CC"
  boxwood-rim: "#C8B58F"
  rice-paper: "#F2ECE1"
  ash-stone: "#A89F91"
  warm-pewter: "#857C70"
  cinnabar-red: "#C83E37"
  cinnabar-deep: "#A8302A"
  vermilion-ink: "#B82924"
  sumi-ink: "#1E1B18"
  antique-brass: "#C9A45C"
  brass-muted: "#8C7343"
  jade-confirm: "#2E8B6E"
  hairline-warm: "#332C25"
typography:
  display:
    fontFamily: "'Instrument Serif', 'Noto Serif TC', Georgia, serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Instrument Serif', 'Noto Serif TC', Georgia, serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "'Manrope', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Manrope', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "'Manrope', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.06em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0em"
  piece:
    fontFamily: "'Noto Serif TC', 'Songti TC', serif"
    fontSize: "1.75rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  disc: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.cinnabar-red}"
    textColor: "{colors.rice-paper}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.cinnabar-deep}"
  button-secondary:
    backgroundColor: "{colors.walnut-well}"
    textColor: "{colors.rice-paper}"
    rounded: "{rounded.sm}"
    padding: "12px 20px"
  button-danger:
    backgroundColor: "#3A1C1A"
    textColor: "#F5A8A3"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  panel-surface:
    backgroundColor: "{colors.lacquer-slate}"
    textColor: "{colors.rice-paper}"
    rounded: "{rounded.md}"
    padding: "20px"
  input-field:
    backgroundColor: "{colors.ink-obsidian}"
    textColor: "{colors.rice-paper}"
    rounded: "{rounded.sm}"
    padding: "12px 14px"
  piece-red:
    backgroundColor: "{colors.boxwood-disc}"
    textColor: "{colors.vermilion-ink}"
    typography: "{typography.piece}"
    rounded: "{rounded.disc}"
  piece-black:
    backgroundColor: "{colors.boxwood-disc}"
    textColor: "{colors.sumi-ink}"
    typography: "{typography.piece}"
    rounded: "{rounded.disc}"
---

# Design System & Redesign Blueprint: Xiangqi Pro

## Overview

**Creative North Star: "The Scholar's Rosewood Table (文人棋案)"**

Xiangqi Pro currently lives in two incompatible visual worlds. Its hero artwork and favicon promise oiled walnut wood, cinnabar lacquer, and engraved brass, while the actual web interface is painted in default Tailwind SaaS blue (`#3b82f6`), Inter, blurred dark glass panels, and inline styles. Beyond aesthetics, that visual split actively hurts playability: electric blue is overloaded to signify brand headings, primary buttons, selected pieces, legal move dots, Black's active timer, and Black's move notation all at once.

This redesign replaces generic dark-mode glassmorphism with a quiet, tactile study environment modeled after a traditional hardwood Xiangqi table. The surrounding chrome recedes into warm obsidian lacquer so the 9×10 board and carved boxwood discs command immediate visual focus. Every decorative glow, fake vanity claim, and multi-step modal barrier is stripped out in favor of crisp hierarchy, responsive viewport-fit board geometry, and unmistakable game-state feedback.

**Key Characteristics:**
- **Board-first restraint:** Warm ink-obsidian surfaces (`#12100E`) keep attention on the rosewood board (`#2C2118`) and high-contrast boxwood pieces (`#EFE4CC`).
- **One bright moment:** Cinnabar Red (`#C83E37`) is reserved strictly for the single primary action per view, Red side identity, and check/capture tension—never competing with a second neon accent.
- **Unambiguous game semantics:** Selection, legal moves, captures, last-move origin/destination, and active turn clocks each own a distinct color-and-shape language.
- **Crafted clarity over fake gloss:** Solid layered surfaces with 1px warm hairlines replace muddy `backdrop-filter` blur and heavy drop shadows.

---

## Colors

A warm, low-glare palette anchored in ink, oiled walnut, parchment boxwood, antique brass inlay, and cinnabar seal red. All text pairings meet or exceed WCAG AA (4.5:1) contrast.

### Primary
- **Cinnabar Red** (`#C83E37`): Primary CTA buttons (`Play Now`, `Start Match`, `Create Room`), check warnings, and Red side active accents.
- **Cinnabar Deep** (`#A8302A`): Hover and pressed states for primary buttons.
- **Vermilion Ink** (`#B82924`): Engraved calligraphy and inner ring on Red boxwood pieces (5.9:1 contrast against `#EFE4CC`).

### Secondary
- **Antique Brass** (`#C9A45C`): Board grid inlay lines, palace diagonals, star-cross markers (`┼`), focus rings, active navigation indicators, and last-move origin/destination highlights.
- **Brass Muted** (`#8C7343`): Subtle river calligraphy (`楚河 漢界`), outer double-frame rule, and inactive board coordinates.

### Neutral
- **Ink Obsidian** (`#12100E`): Page canvas and recessed inputs.
- **Lacquer Slate** (`#1B1815`): Sidebar panels, cards, headers, and modal containers.
- **Walnut Well** (`#241F1A`): Secondary buttons, hover surfaces, and move-history zebra rows.
- **Hairline Warm** (`#332C25`): 1px structural borders replacing translucent `rgba(255,255,255,0.05)` dividers.
- **Rosewood Board** (`#2C2118`): Default playable board bed, dark enough for calm extended play while distinct from the page canvas.
- **Boxwood Disc** (`#EFE4CC`) & **Boxwood Rim** (`#C8B58F`): Carved piece body and beveled edge so both Red (`#B82924`) and Black (`#1E1B18`) characters read instantaneously without glowing text shadows.
- **Rice Paper** (`#F2ECE1`): Primary UI text and active headings (16.4:1 on `#12100E`).
- **Ash Stone** (`#A89F91`): Secondary body copy, move descriptions, and form labels (6.8:1 on `#1B1815`).
- **Warm Pewter** (`#857C70`): Muted metadata, move numbers, and subtle captions (4.6:1 on `#12100E`).

### Semantic & Feedback
- **Jade Confirm** (`#2E8B6E`): Password checklist completion, room-code copied toast, and valid connection status.
- **Danger Surface** (`#3A1C1A` bg / `#F5A8A3` text / `#7F2B26` border): Resign action and error banners (replaces the currently unstyled `.btn-danger` class).

### Named Rules
**The Zero-Blue Rule.** Remove `#3b82f6` and `#2563eb` from every stylesheet and inline style. Electric SaaS blue clashes with traditional Xiangqi materials and currently conflates Black's pieces with UI navigation and legal moves.

**The Side-Truth Rule.** Red is always represented by Cinnabar (`#C83E37` / `#B82924`) and Black by Sumi Ink & Ivory (`#1E1B18` disc ink, `#E8DFCF` badge/text on dark UI). Never paint Black's timer or move history blue.

---

## Typography

**Display Font:** `Instrument Serif` (SIL OFL) paired with `Noto Serif TC` for CJK glyphs—high-contrast editorial strokes that echo Songti woodblock carving without looking dated.
**Body / UI Font:** `Manrope` (SIL OFL, weights 400, 600, 700)—warm, compact, highly legible UI sans replacing default `Inter`.
**Mono Font:** `JetBrains Mono` (SIL OFL, weights 500, 700)—actually loaded via Google Fonts or self-hosted WOFF2 (currently referenced in `game.css` without being imported!) with `font-variant-numeric: tabular-nums` so countdown clocks never jitter horizontally.

### Hierarchy
- **Display** (400, `clamp(2.5rem, 4.5vw, 3.75rem)`, 1.06 line-height, `-0.02em`): Dashboard hero title only. No gradient text clipping (`-webkit-background-clip: text` removed from `.logo`).
- **Headline** (400, `2rem`, 1.15 line-height, `-0.01em`): Learn section headers and modal titles.
- **Title** (700, `1.125rem`, 1.3 line-height): Card headings, player names, and primary CTAs.
- **Body** (400, `0.9375rem`, 1.6 line-height, max-width `62ch`): Rules explanations, descriptions, and inline help.
- **Label** (700, `0.75rem`, 1.2 line-height, `0.06em` uppercase): Timer headers, table column headers, and form field labels. Use sparingly—never stamp uppercase eyebrows above every card.
- **Mono** (600, `0.875rem`–`1.75rem`, `tabular-nums`): Match clocks, board coordinates (`1–9` / `一–九`), room codes, and move history notation.
- **Piece Glyph** (`Noto Serif TC` 900, `calc(var(--piece-size) * 0.56)`, 1.0 line-height): Centered engraved character inside each disc.

---

## Layout

All spacing snaps to a strict **4px grid** (`4, 8, 12, 16, 24, 32, 48px`). Inline `style="..."` layout hacks in `templates/index.html` are migrated into modular CSS classes.

### Responsive Viewport-Fit Board Geometry (Critical Fix)
Currently `.board-wrapper` applies `padding: 6rem` around a fixed `65px` cell grid (`777px × 842px` total), causing vertical overflow on 1366×768 and 1440×900 laptops and total breakage on mobile.

Replace fixed pixels with a viewport-responsive cell calculation:
- **Desktop (`>= 1024px`):** Two-column stage (`max-width: 1280px`, `gap: 24px`, `padding: 16px 24px`). Board fits cleanly above the fold using `--cell-size: clamp(42px, min(7.4vh, 5.2vw), 64px)` and compact board frame padding (`28px` to `36px`, hosting coordinate labels cleanly inside the frame instead of `-75px` negative offsets). Sidebar width: `360px`, height matched to the board.
- **Tablet (`768px – 1023px`):** Board centered at full comfortable width (`--cell-size: min(9vw, 6.8vh)`); compact top/bottom player strips flank the board; controls and move history stack cleanly below.
- **Mobile (`< 768px`):** Edge-to-edge board (`padding: 12px 8px`), opponent clock/captures pinned directly above the board, player clock/captures directly below, and a single bottom action bar (`Undo`, `Hint`, `Flip`, `Resign`, `Moves` drawer) within thumb reach (`>= 44px` tap targets).

### Header & Navigation
- Single sticky 56px bar (`Lacquer Slate` with 1px `Hairline Warm` bottom border).
- Left: Wordmark `Xiangqi Pro` with a crisp crimson seal mark (`帥` square stamp).
- Center-left: Three clear top-level destinations: **Play** (opens active match or quick-start), **Learn** (rules & piece guide), and **Lobby** (only when signed in, or direct route to online rooms).
- Right: Single restrained auth control (`Sign In` ghost button for guests; username pill + `Logout` when authenticated). Never duplicate primary CTAs across header and hero.

---

## Elevation & Depth

Drop `backdrop-filter: blur(12px)` and oversized `0 40px 80px` black glow shadows. Use physical layering inspired by lacquered wood:

- **Level 0 — Table Canvas:** `#12100E` flat.
- **Level 1 — Panels & Cards:** `#1B1815` with `1px solid #332C25` hairline and no diffuse glow.
- **Level 2 — Board Bed:** `#2C2118` framed by a `12px` beveled walnut border (`#221912`), `1px solid #4A3928` outer trim, and subtle inner shadow `inset 0 2px 12px rgba(0, 0, 0, 0.45)`.
- **Level 3 — Carved Pieces:** Grounded contact shadow `0 3px 5px rgba(0, 0, 0, 0.55), 0 1px 0 #9E8B67` (giving real disc thickness). When selected, piece lifts `translateY(-4px)` with `0 8px 16px rgba(0, 0, 0, 0.65)` and a crisp `2.5px` antique-brass ring (`#C9A45C`).
- **Level 4 — Overlays & Modals:** Scrim `rgba(10, 9, 8, 0.78)` + `#1B1815` modal with `1px solid #3D342B` and `0 20px 48px rgba(0, 0, 0, 0.6)`.

---

## Shapes

- **Architectural containers:** `8px` (`--radius-sm`) for buttons and inputs; `12px` (`--radius-md`) for panels, cards, and modals; `4px` (`--radius-xs`) for badges and room-code tags. Avoid `24px` pill-bloat cards everywhere.
- **Circles reserved for gameplay:** `50%` circles belong exclusively to Xiangqi discs, quiet move dots, and piece previews so the board silhouette stays iconic.
- **Traditional Board Details (SVG):**
  - Double-ruled outer border (thick outer `2.5px` + thin inner `1px` inset `4px`) in `#9C8253`.
  - Traditional **L-shaped star-cross markers (`┼` corners)** on all 4 Cannon starting intersections and all 10 Soldier starting intersections (clipped cleanly on the edge files `c=0` and `c=8`).
  - Crisp Palace diagonal lines and balanced `楚 河` (left) / `漢 界` (right) calligraphy set upright relative to the viewer.

---

## Components

### 1. Signature Component: Interactive Xiangqi Board (`#board`)
- **Perspective Flipping:** Automatically orient the player's own side at the bottom (`row 9` when Red, flipped `row 0` at bottom when Black) plus a manual `Flip Board` button for Local Pass & Play.
- **Carved Boxwood Discs:** Warm `#EFE4CC` radial-lit face, concentric `1.5px` inner engraved ring matching piece ink (`#B82924` Red / `#1E1B18` Black), crisp `Noto Serif TC` glyph, and smooth `180ms cubic-bezier(0.22, 1, 0.36, 1)` slide transition on move.
- **Move & Tactical Indicators:**
  - **Last move:** Translucent brass square corner-brackets on the **origin intersection** + brass halo on the **destination disc**, so players immediately trace opponent/AI moves.
  - **Quiet legal move:** `12px` antique-brass dot (`#C9A45C`) centered on the intersection with a subtle dark ring for contrast.
  - **Legal capture:** Crisp cinnabar target ring (`3px solid #D9463E`) framing the enemy piece—distinct in shape and color, without distracting infinite pulsing (`capturePulse` removed or toned to a single gentle settle).
  - **Check (將軍):** Crimson radial glow behind the threatened General + non-blocking top status pill (`CHECK — Red General under attack`).
- **Coordinate System:** Traditional Xiangqi files (`9–1` at bottom for Red / `1–9` at top for Black, or toggleable Algebraic `a–i` / `0–9`) integrated neatly inside the board frame. Initialize `showCoordinates = true` consistently with the button state.
- **Keyboard & Screen Reader Access:** Render intersections as focusable `<button>` elements (or roving-tabindex grid cells) with descriptive `aria-label` (e.g., `"Red Cannon at file 2, rank 3"`), visible `:focus-visible` brass outline, and `aria-live="polite"` move announcements.

### 2. Player Strip & Captured Pieces Tray
Replace the detached side-by-side generic timers at the top of the sidebar with two symmetrical **Player Cards** (Opponent on top, You on bottom):
- Shows side emblem (`將` / `帥`), player name or AI tier (`Engine · Hard`), **captured pieces mini-row + material advantage (`+3`)**, and `JetBrains Mono` tabular clock.
- Active turn card receives a crisp `2px` left/border accent (`#C83E37` for Red, `#C9A45C` for Black) and full-contrast clock digits; inactive clock dims to `#857C70`.
- When playing **Online Multiplayer**, show a compact **Room Code Bar** (`Room: 4f8a92c1` + `Copy Invite` button + connection dot `Waiting for opponent…` / `Connected`) right inside the sidebar header—fixing the current gap where created room IDs are never displayed.

### 3. Game Controls & Inline Confirmation
- Clean 2-row utility bar using consistent tokens:
  - Secondary actions: `Hint`, `Undo` (AI/Local), `Flip`, `Coords` (fixed short label so toggling never causes width shift).
  - Destructive action: `Resign` styled with `.btn-danger` (`#3A1C1A` / `#F5A8A3`) using an **inline two-step confirm** (`Resign` → `Confirm Resign? [Yes] [Cancel]`) or **hold-to-confirm** instead of native `window.confirm()`.
- **Non-Destructive Hint Preview:** Highlight the recommended origin and target intersection with a dashed jade/brass arrow (`#2E8B6E`) directly on the board without mutating the match state (requires a read-only `/api/guest/hint` endpoint instead of calling `/api/guest/ai_move`).

### 4. Move History Panel
- Clean 3-column table (`#` | `Red` | `Black`) with `JetBrains Mono` (`40px` move-number column so double/triple-digit turns never wrap).
- Format moves cleanly (e.g., `炮 2→5` or standard Xiangqi notation `炮二平五` with subtle capture marker `×` instead of raw `帥 (9,4) -> (8,4)`).
- Highlight the latest move row in `#241F1A` and auto-scroll smoothly.

### 5. Unified Match Setup Sheet (Replaces Nested Modals)
Currently clicking `START PLAYING` opens `mode-selection-overlay` *on top of an empty game board*, and choosing AI opens a second tall `ai-difficulty-overlay` that overflows short screens.
- Consolidate into **one compact, scrollable Match Setup modal** (`max-width: 520px`, `max-height: 90vh`, `overflow-y: auto`) with a top segmented mode selector (`vs AI` | `Online Room` | `Pass & Play`):
  - **vs AI tab:** Side picker (Red `帥` / Black `將` / Random), 3-segment difficulty control (`Easy` | `Medium` | `Hard`), timer toggle + preset chips (`Unlimited`, `10 min`, `15 min`, `30 min`) instead of a finicky range slider, and one `Start Match` primary CTA.
  - **Online Room tab:** Inline `Create Private Room` or `Join by Room ID` (or inline prompt to sign in if guest, without abruptly kicking the user into an unprompted auth modal).
  - **Pass & Play tab:** Timer preset + `Start Local Match`.
- Support `Esc` key and scrim click to dismiss cleanly, keeping the user on their current view until a game actually starts.

### 6. Auth Forms (Modal & `/register`)
- Wrap login controls in a real `<form>` so `Enter` submits naturally.
- Add explicit `<label>` elements above every input (no placeholder-only forms) and replace `class="btn glass-btn"` on `<input>` tags with dedicated `.input-field` styles.
- Replace `alert(data.error)` with an inline error banner inside the form container (`role="alert"`).
- Add a clear `← Back to Xiangqi Pro` link on `/register`.

### 7. Learn / Rules Diagrams (Interactive SVG Replacement)
Replace the broken AI-generated PNGs (`board_overview.png`, `horse_leg_final.png`, `elephant_eye_final.png`)—which currently depict illegal piece placements, garbled river text (`中和康衛`), and incorrect Horse/Elephant blocking arrows—with **crisp, code-rendered miniature SVG Xiangqi boards**:
- Each Board Geography card (`River`, `Palace`, `Horse's Leg`, `Elephant's Eye`) renders an exact 5×5 or 9×10 vector board using the same piece & line tokens as the live game, with accurate green legal arrows and red `×` blocked paths.
- Clicking any Piece card (`General`, `Advisor`, `Elephant`, `Horse`, `Chariot`, `Cannon`, `Soldier`) highlights its exact legal moves on a small live interactive preview grid—teaching rules through action rather than walls of text.
- Move the external Wikipedia link to a modest footer reference card instead of a giant banner above the app's own guide.

---

## Do's and Don'ts

### Do:
- **Do** keep one primary Cinnabar Red (`#C83E37`) CTA per screen or modal so the next action is unmistakable.
- **Do** load `Instrument Serif`, `Manrope`, `JetBrains Mono`, and `Noto Serif TC` explicitly in both `templates/index.html` and `templates/register.html`.
- **Do** size the board from viewport constraints (`clamp` + `min(vh, vw)`) so the entire 9×10 grid and player clocks fit without scrolling on standard 1366×768+ displays.
- **Do** encode every board state (selection, capture, check, last move) with both shape and color so color-vision-deficient players never miss a threat.
- **Do** keep copy plain, accurate, and grounded in features that actually exist in the app.

### Don't:
- **Don't** use Tailwind electric blue (`#3b82f6`), gradient logo text, `backdrop-filter` blur panes, or pulsing neon glows.
- **Don't** invent fake social proof (*"Join thousands of players"*) or advertise unbuilt features (*"compete in ranked multiplayer matches"*) until ratings and leaderboards are surfaced in the UI.
- **Don't** use `window.alert()` or `window.confirm()` for validation errors or resignation.
- **Don't** place inline `style="..."` layout overrides in HTML templates or reuse `.btn` classes on `<input>` fields.
- **Don't** ship AI-generated diagrams for chess rules where exact intersection geometry determines legality.

---

## Surface-by-Surface Redesign Blueprint

| Surface | Current Problem | Redesign Direction |
|---|---|---|
| **Dashboard (`#view-dashboard`)** | Competing blue CTAs (`Sign In`, `START PLAYING`, `Sign Up Now`); fake *"Join thousands of players"* claim; `hero_board.png` has illegal back-rank Cannons and mismatches the blue UI; zero mobile responsiveness. | Left-aligned editorial hero paired with a **live, accurate interactive board preview** (or corrected rosewood board illustration). Plain headline + one-sentence value prop (*"Play Chinese Chess against an AI engine, pass-and-play locally, or share a private room link"*). One primary CTA (`Play Now`), one quiet secondary link (`Learn the Rules`). Compact mode summary strip below instead of an oversized fake-community box. |
| **Game View (`#view-game`)** | Fixed `777×842px` board overflows laptops; Black side never flips; no captured pieces; no last-move origin; no check badge; unstyled `Resign` button; broken `Get Hint` mutates server state; no room code display for multiplayer. | Full-viewport split stage with responsive rosewood board + boxwood discs, auto-flipped perspective for Black, top/bottom Player Cards with captured trays & `JetBrains Mono` clocks, Room Code copy pill in multiplayer, clean inline Resign confirm, non-mutating visual Hint arrow, and victory/checkmate modal with `Rematch` + `Review Board`. |
| **Match Setup & Lobby** | Clicking `NEW GAME` renders an empty board behind modal #1; AI mode pushes to modal #2; inline grid breaks on narrow screens; no `Esc` dismiss. | Single tabbed Match Setup dialog (`vs AI` / `Online` / `Local`) with preset time chips, clear side preview discs, and keyboard-accessible dismiss. |
| **Learn (`#view-learn`)** | Giant "VISIT WIKIPEDIA" hero pushes actual rules down; AI PNGs teach illegal Horse & Elephant rules. | Lead immediately with **Objective** + **Interactive Piece Explorer**, followed by accurate vector **Board Geography** diagrams (`River`, `Palace`, `Horse's Leg`, `Elephant's Eye`, `Flying General`), and a subtle Wikipedia link at the bottom. |
| **Auth (`#auth-overlay` & `/register`)** | Login isn't a `<form>`, inputs styled with `.btn glass-btn`, no `<label>`s, `alert()` on error, `/register` lacks a return link. | Unified accessible form anatomy shared by login modal and `/register`, explicit labels, inline `role="alert"` error messaging, and clear return navigation. |

---

## Implementation Roadmap & P0–P2 Fixes

### Phase 1 — P0 Playability & Trust Blockers (Fix First)
1. **Fix `showHint()` server mutation bug:** Add a read-only `/api/guest/hint` (or `/api/hint`) endpoint that computes a suggested move on a copied board without mutating `engine.board`, and render it as a visual board arrow.
2. **Display & copy Multiplayer Room ID:** Surface the created `room_id` (and copyable invite link) directly in the game sidebar when in multiplayer mode.
3. **Flip board orientation for Black:** Map rendered coordinates `(r, c) → (9 - r, 8 - c)` when `playerColor === 'black'` (with a manual flip toggle).
4. **Fix viewport overflow & add responsive breakpoints:** Replace `padding: 6rem` and hardcoded `--cell-size: 65px` with viewport-aware sizing and tablet/mobile layouts.
5. **Replace AI-hallucinated rule diagrams:** Swap `horse_leg_final.png`, `elephant_eye_final.png`, and `board_overview.png` with accurate SVG mini-boards.

### Phase 2 — Visual System & Component Overhaul (P1)
6. **Apply Rosewood & Cinnabar tokens in `base.css`:** Replace `#3b82f6` tokens, load `Instrument Serif`, `Manrope`, `JetBrains Mono`, and `Noto Serif TC`, and remove all dead CSS (`.auth-tabs`, `.mode-options`, unused root `game.js` / `scratch.js`) and inline HTML styles (including the invalid `pt: 0.75rem` typo).
7. **Upgrade board & piece craft:** Render double outer frame, Cannon/Soldier star-cross markers, carved boxwood discs, last-move origin+destination brackets, check indicator, and proper `.btn-danger` + `@keyframes` for victory/thinking states.
8. **Consolidate Match Setup & fix Auth UX:** Single tabbed setup modal with `Esc`/backdrop dismiss; `<form>` login with `<label>`s and inline errors replacing `alert()` / `confirm()`.
9. **Fix state sync bugs:** Initialize `this.showCoordinates = true`, keep button text fixed-width (`Coords: ON/OFF`), and remove conflicting `.nav-link` listener in `static/js/main.js`.

### Phase 3 — Tactile Polish & Accessibility (P2)
10. **Keyboard & ARIA board navigation:** Focusable intersections, `:focus-visible` brass rings, and `aria-live` turn/check announcements.
11. **Captured pieces tray & Undo:** Track captured pieces per side with material tally, plus single-click `Undo` in AI and Local modes.
12. **Surface real user stats (if keeping accounts):** Wire `User.rating`, `wins`, and `losses` from `models.py` into a compact signed-in header/dashboard stats strip—and either implement `templates/replay.html` or remove the dead `/replay/<game_id>` route.
