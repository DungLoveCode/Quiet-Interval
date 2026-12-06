# Quiet Interval design system

The owner approved the redesigned summer-window workspace on 2026-12-06. Use the supplied [summer window artwork](../references/design-concepts/summer-window/wallpaper.png) as a still, full-bleed backdrop and the [Open Interval lockup](BRAND.md) in the header. Put the warm paper timer panel to the left on desktop, leaving the mountains visible to the right. On phones, place the panel below a visible portion of the scene. Wallpaper switching is deferred.

## Foundations

Define semantic CSS variables in [globals.css](../src/app/globals.css) at the document root so they also apply to Radix portals. Use [workspace.module.css](../src/app/workspace.module.css) for panel geometry, responsive layout, and interaction states.

| Role | Value | Use |
| --- | --- | --- |
| Background | `#142B2D` | Wallpaper fallback |
| Paper | `#F0E6D0` | Timer panel |
| Elevated surface | `#F6EDDA` | Duration dialog |
| Field | `#F7EEDB` | Form controls |
| Foreground | `#2E2A21` | Timer, headings, and body text |
| Muted foreground | `#5B5141` | Supporting text and labels |
| Primary / foreground | `#203E31` / `#FCF3DF` | Main action and its label |
| Input boundary / focus ring | `#907958` / `#355E49` | Control edges and keyboard focus |
| Progress track / fill | `#DACCAF` / `#526E58` | Time remaining during a countdown or break |

Use Georgia for the paper panel and dialog headings. Use locally bundled Geist Sans for controls and the timer, with tabular numerals for the readout. Maintain a steady timer and primary action position across setup, active sessions, and the break flow. Use the existing panel and field radii, 24 px and 10 px respectively.

## Wallpaper and layout

- Fill the artwork's transparent sky with the slate-blue gradient defined in `--sky`. Preserve the original crop behavior with a centered cover image and shade the top lightly for the brand. Keep text and session controls on the paper panel where they have a consistent background.
- Keep the wallpaper still and decorative. Preserve safe areas and let short viewports scroll vertically. Avoid decorative motion and respect reduced-motion preferences for control transitions.
- Check the readout, action position, and dialog fit at 320 px wide, in short landscape, and at large text sizes. Keep the art visible on larger screens without increasing the control panel's breadth.

## Component and state conventions

| Interface | Approach |
| --- | --- |
| Timer | Share the paper panel and tabular readout across timer modes. Use a native radio group below the readout during setup. Countdown and break track time remaining, and [Stopwatch](features/stopwatch.md) shows elapsed time. |
| Activity and Category | Use labeled native selects during setup. Show the chosen values as text during a session. |
| Session actions | Use a full-width spruce primary action and understated text controls for secondary actions. Keep meaningful visible labels for each timer state. |
| Duration editing | Use the existing Radix dialog, five-minute slider steps, and visible exact-minutes field. Verify Escape and focus return. |
| Navigation | Show the Quiet Interval lockup. Add Statistics and Settings when they have working destinations. |

Keep focus rings visible, target at least 44 × 44 CSS px for controls, and announce state changes while keeping ordinary timer ticks silent. Verify at least 4.5:1 for normal text and 3:1 for large text, control boundaries, and focus indicators.

## Component evaluation

Reviewed on 2026-12-06 against Next.js 16.5.0 App Router, React 19.3.1, Tailwind CSS 4.3.3, Bun, and the existing Turbopack CSS loader.

| Option | Fit for Quiet Interval |
| --- | --- |
| Astryx | The documented Next.js and Tailwind v4 path uses prebuilt CSS, a theme provider, and explicit CSS layer order. Its controls offer keyboard behavior and theme tokens, with customization through CSS variables and class overrides. The public project is in beta, with v0.7.19 marked latest at review. Its shared styles, peer dependencies, and coordinated upgrades would add setup and maintenance for the initial workspace. [Next.js setup](https://github.com/meta/astryx/blob/main/packages/core/README.md#nextjs--tailwind) · [Release](https://github.com/meta/astryx/releases/tag/v0.7.19). |
| shadcn/ui with Radix | The documented Next.js, React 19, and Tailwind v4 path fits the existing stack on paper. Add components individually and own their source. Map semantic CSS variables to the approved palette. Radix handles behaviors such as dialog focus containment and keyboard dismissal. The project owns updates to its copied components and should review upstream changes before merging them. [Next.js setup](https://ui.shadcn.com/docs/installation/next) · [Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4) · [Theming](https://ui.shadcn.com/docs/theming) · [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility). |
| Custom components | Tailwind and semantic HTML give full control and require no new UI dependencies. This is a good fit for the timer, wallpaper, layout, and simple controls. Native selects work for short category lists, with platform-specific menu styling. Bespoke overlays and rich pickers add keyboard, focus, and screen-reader behavior to the project’s maintenance work. [Native select](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/select). |

**Approved decision.** Use shadcn/ui with Radix as the sole shared component system and add components individually when an approved feature needs them.

When the first component is added, verify the existing Turbopack build, server rendering and hydration, and route-level JavaScript and CSS size. The evaluation used official documentation and local configuration. Runtime compatibility and bundle impact remain unmeasured.
