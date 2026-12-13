---
name: "ParcelGrid Design System"
description: "Restrained industrial-modern design system for ParcelGrid e-commerce and integrated courier logistics."
---

## Overview

ParcelGrid is a single-vendor, multi-category e-commerce platform with an integrated order fulfilment and courier tracking system. Its visual identity is **restrained industrial-modern**: commercial, functional, and transparent, built for both approachable product discovery and high-density operational control.

The interface prioritizes precise visual hierarchy, consistent alignment, purposeful whitespace, and scannable data over decoration. It strictly avoids gradients, glassmorphism, neon accents, decorative blobs, excessive shadows, and marketing fluff. Every surface, border, and color token serves a clear functional role.

## Colors

ParcelGrid uses a crisp neutral foundation of warm off-white (`#F7F7F5`) and pure white (`#FFFFFF`) anchored by deep graphite (`#18181B`). Signal orange (`#C2410C`) is reserved sparingly for primary interactive actions, selected navigation items, and meaningful emphasis—never as an all-over decorative fill. Semantic status colors (`success`, `warning`, `error`, `info`) are always paired with clear text labels or icons and never used decoratively.

```yaml
colors:
  primary: "#18181B"
  on-primary: "#FFFFFF"
  primary-hover: "#303033"
  accent: "#C2410C"
  on-accent: "#FFFFFF"
  accent-hover: "#AC3400"
  accent-light: "#FFF7ED"
  on-accent-light: "#9A3412"
  background: "#F7F7F5"
  on-background: "#18181B"
  surface: "#FFFFFF"
  on-surface: "#18181B"
  surface-subtle: "#F1F1EF"
  on-surface-subtle: "#52525B"
  border: "#E4E4E7"
  border-strong: "#C6C7C5"
  text-primary: "#18181B"
  text-secondary: "#52525B"
  text-muted: "#71717A"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-bg: "#F0FDF4"
  on-success-bg: "#166534"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-bg: "#FFFBEB"
  on-warning-bg: "#92400E"
  error: "#B91C1C"
  on-error: "#FFFFFF"
  error-bg: "#FEF2F2"
  on-error-bg: "#991B1B"
  info: "#1D4ED8"
  on-info: "#FFFFFF"
  info-bg: "#EFF6FF"
  on-info-bg: "#1E40AF"
```

## Typography

A disciplined three-font system separates editorial clarity from operational precision:
- **Manrope** for headings and page titles, using tight tracking and balanced weights.
- **Inter** for all body copy, product metadata, navigation, and form controls.
- **IBM Plex Mono** for tracking IDs, order IDs, SKUs, PIN codes, and technical identifiers, always paired with `tabular-nums` for alignment.

Avoid oversized marketing headlines; keep scales compact and functional across both storefront and enterprise admin views.

```yaml
typography:
  display-md:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Manrope"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The storefront and customer account use a **12-column responsive grid** within a `1360px` max-width container (`24px` page gutters on desktop, `16px` on mobile). The administrator workspace uses a persistent `240px` left sidebar paired with a fluid, high-density main content area.

All spacing adheres strictly to a `4px` / `8px` grid. Product cards, tables, and form groups prioritize clean alignment and purposeful breathing room without wasting vertical space.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

ParcelGrid uses a flat, crisp **low-contrast outline** strategy. Containers, cards, tables, and inputs sit on `#FFFFFF` surfaces against the `#F7F7F5` application background, separated by `1px solid #E4E4E7` borders. Drop shadows are omitted on resting cards and reserved solely for transient overlays (dropdown menus, filter drawers, modals) using a subtle `0 4px 12px rgba(24, 24, 27, 0.08)` shadow.

## Shapes

Corner radii are restrained and architectural, staying strictly between `6px` and `8px` for interactive controls, inputs, cards, and containers. Oversized pill shapes and `16px+` rounded cards are avoided; only small status indicators or circular avatars use `full`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp, immediate, and functional. Hover and focus transitions complete in `120ms` with `ease-out`, affecting only color, border, or opacity. Never animate layout properties, and never use looping decorative animations. Honour `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, reliable, and transparent ("Shop confidently. Track every step."). No hype, no fake urgency, no exclamation-heavy marketing copy.
- **Capitalisation:** Sentence case for headings, labels, navigation, and buttons; Title Case for brand/product names.
- **Terminology:** Distinguish **Order ID** (`PG-ORD-84921`) from **Tracking ID** (`PG-TRK-772940-IN`). Use **INR (`₹`)** formatted with Indian comma grouping (`₹14,990`) and `tabular-nums`.
- **Actions:** Verb-first, outcome-specific labels (`Add to cart`, `Track shipment`, `Update status`, `Export CSV`).
- **States:** Empty, error, and loading states clearly explain what happened and offer a single concrete next action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
