# Design system: The Material Library

## Palette (`src/styles/tokens.css`)

| Token | Hex | Use |
| --- | --- | --- |
| Obsidian Green | #0E1A16 | Dark rooms, hero, footer |
| Verdigris Shadow | #16282A | Secondary dark surface |
| Alabaster | #F2EDE4 | Light rooms, text on dark |
| Travertine | #D9CDB8 | Stone rooms, emphasis on dark |
| Aged Brass | #B79A5B | Labels and accents on dark; `--brass-text` #7A612C on light for AA contrast |
| Clay | #A8563B | Brick moments only |
| Smoked Umber | #2B211B | Body text on light |

Sections are "rooms": `.room` (Alabaster), `.room--stone` (Travertine), `.room--gallery` (Obsidian), `.room--layered`.

## Type

- Display: Cormorant Garamond, light, italics for one emphasised word (`*word*` in content becomes `<em>`).
- Body and labels: Hanken Grotesk; labels are uppercase with wide tracking.
- Fluid scale `--step--1` to `--step-6` using `clamp()`.

## Logo

The ornamented "HOME DECOR" mark. Alabaster on dark, Umber on light, Brass in the preloader. Minimum width 120 px. The home hero shows it large; the header's small logo fades in once the hero logo scrolls away.

## Motion

- Easing: `--ease-atelier` and GSAP `CustomEase` "atelier"; a slower "shutter" ease for route transitions.
- Lenis smooth scroll drives ScrollTrigger. Pinned sections are created in document order so each one measures the spacing of the pins above it.
- Everything respects `prefers-reduced-motion`: no pinning, no scrub, no smooth scroll, content visible immediately.

## Signature components

Library hero (sixteen material strips under a moving light), WebGL brick wall (Brick Cladding page), Shade Lab, the 4 mm cross-section, eight benefits, the shelf (material atlas), room assembly, process line, menu drawer, shutter route transition, loupe cursor.

## CTA vocabulary

"Order samples", "Request a quote", "WhatsApp us". No other primary CTAs.
