# StudyStreak Tracker — Design System Specification

A hybrid of the **Minimalist Engineering Design System** (inspired by HireMe, Linear, and Vercel) and **GitHub's sharp-outline developer aesthetic**.

---

## 1. Visual Principles
1. **High Signal, Zero Fluff**: No instructional filler text, no giant empty-state illustrations, no decorative clutter.
2. **Sharp Developer Geometry**: Crisp `1px` borders (`#d8dee4` / `#ebebeb`), sharp corners (`4px` badges/inputs, `6px` cards/buttons, `2px` heatmap cells), and subtle hairline dividers.
3. **Neutral Canvas + Functional Color**: Monochrome canvas (`#fafafa`) and pure white surfaces (`#ffffff`). GitHub green (`#2da44e`) is the primary action color; category accent colors are strictly scoped to tracker indicators and filtered heatmap ramps.
4. **Tactile Feedback**: All clickable controls apply `active:scale-95 transition-all duration-150`.

---

## 2. Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| Canvas | `#fafafa` | Global background, sticky header backdrop |
| Surface | `#ffffff` | Cards, modals, contribution wall container |
| Subtle Surface | `#f6f8fa` | Secondary headers, table/segment wells, hover backgrounds |
| Border Primary | `#d8dee4` | Card outlines, input borders, button outlines |
| Divider | `#ebebeb` | Inner row dividers and subtle separators |
| Ink Primary | `#171717` | Headings, primary text, active filter pills |
| Ink Secondary | `#525252` | Labels, inactive tabs, metadata |
| Ink Muted | `#737373` | Monospace timestamps, counts, legends |
| Ink Disabled | `#a8a8a8` | Empty states, disabled controls |
| GitHub Green | `#2da44e` | Primary CTA, Speak button, default heatmap |
| GitHub Green Hover | `#1f883d` | Primary CTA hover, positive delta text |
| GitHub Green Tint | `#dafbe1` | Confirmation banners, selection highlight |

### Contribution Heatmap Scale (Default GitHub Green)
- Level 0 (0h): `#ebedf0`
- Level 1 (<1h): `#9be9a8`
- Level 2 (1–2.5h): `#40c463`
- Level 3 (2.5–4.5h): `#30a14e`
- Level 4 (4.5h+): `#216e39`

---

## 3. Typography
- **UI Sans**: `"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Data Mono**: `"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` — used for dates, hours, points, streaks, `@username`, keywords, and parsed voice transcripts.
