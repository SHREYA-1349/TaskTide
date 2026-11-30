---
name: Task Tide
colors:
  surface: '#f7faf5'
  surface-dim: '#d8dbd6'
  surface-bright: '#f7faf5'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f0'
  surface-container: '#ecefea'
  surface-container-high: '#e6e9e4'
  surface-container-highest: '#e0e3df'
  on-surface: '#191c1a'
  on-surface-variant: '#3f4849'
  inverse-surface: '#2d312e'
  inverse-on-surface: '#eff2ed'
  outline: '#6f7979'
  outline-variant: '#bfc8c9'
  surface-tint: '#27676c'
  primary: '#206267'
  on-primary: '#ffffff'
  primary-container: '#3d7b80'
  on-primary-container: '#e3fdff'
  inverse-primary: '#93d1d6'
  secondary: '#47654c'
  on-secondary: '#ffffff'
  secondary-container: '#c6e8c9'
  on-secondary-container: '#4b6a50'
  tertiary: '#395c79'
  on-tertiary: '#ffffff'
  tertiary-container: '#527592'
  on-tertiary-container: '#f3f8ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#afedf3'
  primary-fixed-dim: '#93d1d6'
  on-primary-fixed: '#002022'
  on-primary-fixed-variant: '#004f54'
  secondary-fixed: '#c9ebcb'
  secondary-fixed-dim: '#adcfb0'
  on-secondary-fixed: '#04210d'
  on-secondary-fixed-variant: '#304d36'
  tertiary-fixed: '#cbe6ff'
  tertiary-fixed-dim: '#a7cbeb'
  on-tertiary-fixed: '#001e31'
  on-tertiary-fixed-variant: '#254a65'
  background: '#f7faf5'
  on-background: '#191c1a'
  surface-variant: '#e0e3df'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.75rem
    letterSpacing: -0.025em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 1.75rem
    fontWeight: '600'
    lineHeight: 2.25rem
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: '500'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: 1.5rem
    letterSpacing: 0em
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.375rem
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.25rem
    letterSpacing: 0.005em
  label-md:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: '500'
    lineHeight: 1.125rem
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 0.6875rem
    fontWeight: '600'
    lineHeight: 0.875rem
    letterSpacing: 0.04em
  code-sm:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: '500'
    lineHeight: 1rem
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-lg: 1.5rem
  margin: 1rem
  margin-md: 1.5rem
  margin-lg: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
  space-2xl: 2rem
---

## Brand & Style

The design system establishes a warm, paper-inspired editorial workspace designed for high-density, multi-user task management and automated timetable composition. Merging utilitarian Scandinavian print sensibilities with the clarity of contemporary productivity tooling, the visual language prioritizes sustained focus, calm cognitive throughput, and structural legibility.

### Core Character
- **Editorial Utility:** Layouts operate with the rigorous precision of an architectural planner, utilizing deliberate dividers, explicit baseline alignment, and calibrated information hierarchy.
- **Organic Warmth:** Rejecting stark blue-tinted tech grays, the tactile foundation relies on fibrous ivory surfaces, warm slate boundaries, and deeply legible charcoal typography.
- **Intentional Restraint:** Accents operate as spatial and state signifiers—such as timetable block reservations, streak markers, and priority tiers—rather than ambient decoration.

## Colors

The color palette translates the tangible quality of premium heavyweight paper stock and archival pigments into a high-contrast digital interface.

### Palette Architecture
- **Primary Canvas & Surfaces:** The root canvas rests on warm ivory (`#FAF8F5`), shifting down to `#F5F2EB` for recessed wells or sidebar tracks. Card surfaces and interactive modules rise in crisp ivory-white (`#FFFFFF`), outlined by warm structural borders (`#E8E3DA`).
- **Primary Interactive (`#3D7B80`):** Muted teal directs intentional interaction: active navigation indicators, key button states, timetable focus nodes, and primary input focus rings. Deepened to `#2B575B` for high-contrast pressed states and text links.
- **Secondary (`#7A9A7E`):** Soft sage anchors completion markers, streak validation, and positive progress. Paired with its tint (`#E8EFE9`) for tag fills and timetable session spans.
- **Tertiary (`#6588A6`):** Dusty blue serves structural information architecture, timetable slot allocations, and secondary system metadata. Paired with `#EBF1F6`.
- **Domain Accents:**
  - *XP & Mastery:* Soft lavender (`#9B86B3`, surface `#F2EDF7`) reserves space for achievements, levels, and long-range goals.
  - *Urgency & Focus:* Muted peach (`#E5987D`, surface `#FDF0EB`) designates critical paths, pending deadlines, and attention cues.
- **Typography & Neutral Tokens:** Primary readability is anchored by warm charcoal (`#2D312E`), preserving optical softness while exceeding WCAG AAA standards. Secondary and tertiary labels employ muted slate (`#6C726B`).

## Typography

The type system is built on a single, disciplined workhorse family: **Inter**. By standardizing family metrics, hierarchy is achieved strictly through deliberate weight variation, micro-letter-spacing adjustments, and consistent vertical rhythm.

### Editorial Hierarchy Rules
- **Display & Section Titles (`headline-xl`, `headline-lg`):** Kept dense and tightly tracked (`-0.025em`) to evoke editorial mastheads and print publication indices.
- **Tabular Data & Timetables:** Time stamps, duration badges, and timetable grid coordinates use `code-sm` or `label-sm` with tabular figure styling (`font-feature-settings: "tnum" 1`) to guarantee vertical column alignment across changing values.
- **Micro-labels (`label-sm`):** Rendered in uppercase with generous tracking (`+0.04em`) to designate status pills, table headers, and category tags without competing with task titles.

## Layout & Spacing

The structural layout utilizes a persistent application shell with an integrated multi-column workspace grid. Spacing is strictly governed by a 4px baseline module to maintain alignment across calendar blocks and dense task matrices.

### Application Shell Breakdown
- **Navigation Spine (Sidebar):** Fixed-width at `260px` on desktop layouts, collapsible to a minimal icon bar (`64px`) on compact viewports. Houses the workspace selector, navigation tiers, and user mastery meter.
- **Main Workspace Canvas:** A flexible, fluid viewport with an explicit maximum container limit of `1600px` for multi-column timetable views (Week / Agenda / Board).
- **Responsive Adaptations:**
  - *Desktop (≥ 1200px):* Multi-pane density. Fixed navigation sidebar, full schedule canvas, and collapsible contextual side panel (task inspector, habit ledger). `gutter-lg` (24px) grid spacing.
  - *Tablet (768px – 1199px):* Navigation collapses to icon width. Workspace shifts to single-day or 3-day timetable views with `gutter` (16px).
  - *Mobile (< 768px):* Single-column flow with off-canvas slideover navigation, sticky bottom action strip for quick task creation, and swipeable day agenda columns with `margin` (16px).

## Elevation & Depth

Visual depth avoids heavy artificial drops, mimicking the physical stacking of clean index cards, bound journals, and drafting sheets. Hierarchy is established through planar borders and subtle warm-tinted shadow envelopes.

### Surface Tiers
- **Tier 0 (Root Base):** Deep canvas `#FAF8F5`. No shadow. Separated from navigation wells via 1px border `#E8E3DA`.
- **Tier 1 (Resting Cards & Timetable Wells):** Pure white surface `#FFFFFF` bordered by `#E8E3DA`. Elevation is grounded by a warm, feather-light contact shadow: `0 1px 2px rgba(45, 49, 46, 0.04)`.
- **Tier 2 (Interactive Floating Modules & Modals):** Active drag states, floating popovers, and quick-add dialogs rise with defined separation: `0 8px 24px -4px rgba(45, 49, 46, 0.08), 0 2px 6px -1px rgba(45, 49, 46, 0.04)`.
- **Tier 3 (Locked States & Time Blocks):** Timetable elements use tinted background fills with low-contrast borders (e.g., `#6588A6` with 15% opacity tint and 30% border stroke) to convey slot availability without z-index elevation.

## Shapes

The interface balances soft industrial geometry (`roundedness: 2`) with specialized pill forms for status indicators.

### Geometry Specifications
- **Standard Surfaces & Cards:** `0.5rem` (8px) corner radius across all cards, modular calendar slots, dropdowns, and form input controls.
- **Outer Shell Containers:** Modals and overarching workspace cards use `rounded-lg` (`1rem` / 16px) to frame inner contents cleanly.
- **Pills & Metatags:** Tags, XP level chips, status pills, and interactive segmented switches utilize full-capsule radius (`9999px`), delivering a direct visual contrast to structural content frames.

## Components

### Buttons
- **Primary Action ("+ New Task"):** Solid `#3D7B80` fill with white text, `0.5rem` radius, 36px height (desktop), `space-lg` horizontal padding. Hover shifts to `#2B575B`.
- **Secondary / Ghost:** Transparent background with 1px border in `#E8E3DA`, `#2D312E` typography. Hover initiates background fill `#F5F2EB`.
- **Quick-Add Floating Trigger:** Mobile viewports pin a 48px circle or pill-button with elevated Tier 2 shadow in the bottom-right corner.

### Chips & Badges
- **Status Pills:** Pill-shaped (`rounded-full`), 22px height, uppercase `label-sm` typography with `0.5rem` internal horizontal padding.
  - *Completed / Streaks:* `#E8EFE9` background with `#2B575B` or `#3C6140` text.
  - *In Progress / Schedule:* `#EBF1F6` background with `#3D5D78` text.
  - *Urgent / Priority:* `#FDF0EB` background with `#8A4E38` text.
- **User XP & Level Chip:** Segmented capsule displaying current level in bold lavender tint (`#F2EDF7` surface, `#685180` text) alongside a thin inline track visualizing progress to the next level.

### Cards & Timetable Blocks
- **Task Cards:** Pure white surface, 1px `#E8E3DA` border, `0.5rem` radius, containing a custom 18px checkbox, title in `body-md`, project pill badge, and deadline micro-label. Hover reveals a secondary icon set (lock to timetable, edit, reschedule).
- **Timetable Slots:** Positioned along the time-grid matrix. Active slots use pastel background tones corresponding to task categories, featuring a subtle lock icon indicator when pinned by the timetable generator. Left-hand border features a 3px solid accent bar matching the category anchor color.

### Form Inputs & Checkboxes
- **Input Fields:** Crisp ivory-white background, 1px border `#E8E3DA`, 36px height, `0.5rem` radius. Focus transition yields a 1px border in `#3D7B80` paired with a 2px diffuse ring (`rgba(61, 123, 128, 0.15)`).
- **Custom Checkboxes:** 18px rounded square (`rounded: 4px`), 1.5px border `#6C726B`. Checked state transitions to a solid `#7A9A7E` fill with an ivory-white checkmark.

### Habit & Streak Meters
- **Streak Trackers:** Compact, horizontal micro-bars or connected pill nodes denoting weekly cadence. Active streak days are rendered in solid `#7A9A7E`, missed days in faint `#E8E3DA`.
- **Timetable Utilization Bar:** Linear 6px progress track seated in the dashboard header, indicating scheduled time versus unscheduled capacity.