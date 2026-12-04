# Mentora — Visual Design Specification

One identity for every page. Editorial, dark and restrained. Readability comes first.

## 1. Fonts
| Role | Font | Why |
|---|---|---|
| Display / headings | **Instrument Serif** | High-contrast editorial serif that looks elegant at large sizes |
| Interface / body | **Geist Sans** | Neutral, very legible and works well with tabular figures |
| Scores / metadata | **Geist Mono** | Numbers line up (1/3 → 3/3, +2) |
| Hindi / Marathi | **Noto Serif Devanagari** (headings) + **Noto Sans Devanagari** (body) | Fallback fonts so AI feedback renders properly in Devanagari |

The serif is used only at 24px and above. All functional text uses the sans-serif.

## 2. Colour tokens
| Token | Hex | Use |
|---|---|---|
| `obsidian` | `#0B0B0A` | Page background |
| `charcoal` | `#161614` | Raised surfaces |
| `graphite` | `#211F1C` | Hover / selected surface |
| `stone` | `#3A3631` | Borders, dividers |
| `ash` | `#8A847A` | Secondary text, metadata |
| `ivory` | `#EAE5DE` | Primary text |
| `champagne` | `#A89B7A` | Accent: focus, active, key numbers |
| `bronze` | `#8C6A43` | Secondary accent (sparingly) |
| `sage` | `#8FA37E` | Verdict: understood / correct |
| `amber` | `#C9A25B` | Verdict: partial |
| `clay` | `#B9826A` | Verdict: not yet / incorrect |

There are no blues, no purples and no gradients except one soft vignette. Body text contrast is ≥ 7:1 (ivory on obsidian) and secondary text is ≥ 4.5:1.

## 3. Type scale (fluid, `clamp`)
| Level | Size | Line height | Tracking |
|---|---|---|---|
| Display | 56 → 120px | 0.95 | -0.02em |
| H1 | 40 → 64px | 1.0 | -0.015em |
| H2 | 28 → 40px | 1.1 | -0.01em |
| H3 (sans) | 18 → 20px | 1.3 | 0 |
| Body | 16px | 1.6 | 0 |
| Small | 14px | 1.5 | 0 |
| Label / eyebrow | 11–12px, uppercase | 1.2 | +0.14em |

Body text is limited to 65 characters per line, and quiz questions to about 40em.

## 4. Spacing and grid
- Base unit is 4px. The scale is 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128.
- 12-column grid with a max width of 1360px. Gutters are 24px on desktop and 16px on mobile.
- Section rhythm is 96–128px on desktop and 64px on mobile.
- Asymmetric layouts (for example a 7/5 split) are used on the landing page, dashboard and results. Quiz and tutor pages use a single centred reading column.

## 5. Surfaces and depth
- **Flat** (default): charcoal background with a 1px stone border at 60% opacity.
- **Glass** is used only on the nav bar, overlays and the hint drawer: `rgba(22,22,20,0.6)` with a 16–20px backdrop blur and a 1px `ivory/8%` border.
- Shadows are kept to one soft layer, `0 24px 60px -30px rgba(0,0,0,0.6)`. There is no glow.
- A subtle film-grain overlay at 3% opacity adds depth without colour.

## 6. Borders, corners and buttons
- Corner radius: 2px for inputs and tags, 6px for surfaces, and full pills only for small chips.
- **Primary button**: ivory fill, obsidian text, 44px tall, 6px radius.
- **Secondary button**: transparent with a stone border and ivory text.
- **Text link**: underline offset 4px, champagne on hover.
- **Focus ring**: 2px champagne with a 2px offset, always visible on keyboard focus.

## 7. Motion
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (soft ease-out).
- Durations: 150ms for hover, 400ms for UI changes, 700–900ms for headline reveals.
- Entrances fade in and rise 12–24px, staggered 60–80ms per line or word.
- Page transitions are a crossfade with an 8px rise.
- Hints unfold by expanding height and fading in. They never pop in.
- There is no bounce, spin, elastic motion or continuous loop.
- Under `prefers-reduced-motion`, all motion becomes opacity-only or is removed.

## 8. Usability guardrails
- Quiz options are full-width rows at least 56px tall, with a clear selected state (champagne border and filled marker).
- Hints, verdicts and charts are never placed on glass and always sit on a solid surface.
- Verdict colour is always paired with a text label, never colour alone.
- Every async action shows a loading state, an error state and a retry option.
