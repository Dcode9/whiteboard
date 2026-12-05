# Design System: D’Note (Whiteboard & Document Studio)

## 1. Visual Theme & Atmosphere
A calm, precision editorial studio for writing structured documents, sketching diagrams, and collaborating with the D’Note AI agent (`note.d-verse.in`). Built with warm archival desk surfaces, crisp 1px structural hairlines instead of heavy drop shadows, tabular monospace measurements, and zero decorative clutter.

Synthesizes rules from all 10 design skill repositories (`hallmark`, `ui-ux-pro-max-skill`, `taste-skill`, `scroll-world`, `jakubkrehel/skills`, `frontend-slides`, `diagram-design`, `archify`, `ai-website-cloner-template`, and `stitch-skills`).

## 2. Color Palette & Roles
All semantic colors live in `:root` in `src/index.css`:
- **Archival Desk** (`#F2EFE9`) — Workspace canvas background.
- **Drafting Sheet** (`#FDFBF7`) — Document sheet, header bar, sidecar panel, and whiteboard canvas (never harsh `#FFFFFF`).
- **Studio Well** (`#EAE5DC`) — Segmented control track, toolbar wells, and secondary chips.
- **Hairline Rule** (`#DBD4C8`) — 1px structural borders across chrome, panels, and sheets.
- **Strong Rule** (`#C4BBAE`) — Interactive control borders and hover edges.
- **Studio Ink** (`#1C2127`) — Primary typography and active icons (never pure `#000000`).
- **Secondary Ink** (`#55606C`) — Secondary labels, metadata, and helper copy.
- **Blueprint Ink** (`#255B78` fill / `#1D4961` hover) — Single calibrated brand accent for active tools, primary actions, and focus rings.
- **Semantic Status** — Moss Green (`#236B4B`) for saved/accept, Ochre (`#9A5B13`) for local-storage warnings, Vermilion (`#B03A2E`) for destructive actions.

## 3. Typography Rules
- **UI & Body:** `Plus Jakarta Sans` — Crisp, humanist sans-serif in sentence case (no `Inter`, no tracked all-caps eyebrows).
- **Measurements & Code:** `IBM Plex Mono` with `font-variant-numeric: tabular-nums` — Reserved for ruler dimensions, zoom percentages, margins, and technical readouts (no `JetBrains Mono`).

## 4. Layout, Motion & Accessibility
- `height: 100dvh` app shell with `overflow-x: clip` on `html` and `body`, zoom-friendly viewport meta tag (no `user-scalable=no`).
- Instant `:focus-visible` outlines, skip link, explicit `aria-label` and `aria-pressed` states on icon buttons, `overscroll-behavior: contain` on scrollable panes, 16px mobile-safe inputs, hardware-accelerated `transform`/`opacity` interactions only (zero `transition: all`), and full `prefers-reduced-motion: reduce` support.
- Zero emoji UI icons, zero purple-blue gradients, zero neon glows, and zero heavy drop shadows.
