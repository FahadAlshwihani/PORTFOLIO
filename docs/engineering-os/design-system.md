# Art direction and design system proposal

## Audit before changes

`src/styles/tokens.css` defines black, translucent glass, cyan `--accent`, neutral muted text, font roles, Hero clamps, weights, line heights, tracking and a 92vw desktop width capped at 137.5rem. The active hero has its own stage rules. `--accent` has no active `var(--accent)` consumer in src. The interface actually draws its identity from `PixelAction.css`, the hero's `#3d1a6e` Silk, purple-black capability surfaces, the `#0c0a12` case background, `projectPresentation.js` and the closing shader’s `#5227ff` tint. A blanket token swap would miss much of it.

Thmanyah Display, Sans and Serif are local, with 300, 400, 500, 700 and 900 faces. The 600 token has no corresponding 600 file. JetBrains Mono is requested with a generic fallback and no local face declaration. Use actual installed weights and test fallback widths. Keep `ArabicDisplay` and its canonical accessible text.

## Proposed roles

| Token | Value | Responsibility |
| --- | --- | --- |
| `--surface-page` | `#080709` | Continuous editorial ground between chapters |
| `--surface-reading` | `#0C0A12` | Long-form cases, retained from current pages |
| `--surface-panel` / `--surface-raised` | `#15101C` / `#292034` | Instrument bed and selected row |
| `--action-face` / `--action-depth` | `#181121` / `#49335F` | Current pixel action and hard depth |
| `--ink-primary` / `--ink-secondary` | `#F3EEFB` / `#C8B5E3` | Reading text and secondary labels |
| `--ink-action` / `--focus` | `#D1B6FA` / `#ECD8FF` | Direction, links, focus ring |
| `--edge-control` / `--edge-divider` | `#9473BA` / `#41364D` | Required control silhouette vs decorative rules |
| `--light-violet` / `--light-silk` | `#594174` / `#3D1A6E` | Local ambient shading and existing hero |
| `--status-available` | `#A0C9AD` | Existing availability dot with explicit text |

Calculated sRGB contrast using linearized channels, relative luminance weights 0.2126 / 0.7152 / 0.0722 and (lighter + .05) / (darker + .05). Gate normal text at 4.5, large text and meaningful UI boundaries at 3. Recheck actual composited pixels over Silk, moving fields, opacity and project art.

| Foreground | Page | Panel | Raised |
| --- | ---: | ---: | ---: |
| Primary | 17.65 | 16.42 | 13.65 |
| Secondary | 10.70 | 9.95 | 8.27 |
| Action ink | 11.28 | 10.49 | 8.72 |
| Focus | 15.16 | 14.10 | 11.72 |
| Control edge | 5.19 | 4.83 | 4.01 |

Keep control violet out of small text on raised surfaces. The current 40% white architecture label over the plain case base yields about 3.78 at 11.2px. Use secondary ink there and on private repository text. Keep decorative dividers out of essential boundaries.

## Rhythm and bilingual type

- Display uses existing Thmanyah Display 500 at `clamp(2rem, 1.2rem + 3vw, 4.5rem)`, line height 1.1 EN and 1.45 AR. Break by meaning. Preserve long-case title wrapping. Avoid shrinking individual names to force uniformity.
- Narrative uses Thmanyah Serif 400 at 1.0625–1.25rem, line height 1.6 EN and 1.8 AR. Target 56–66 Latin characters. Review Arabic by actual line breaks, with a separate measure when needed. Sans 500/700 for actions, metadata and labels, 1rem / 1.5–1.7. Reserve .8125rem mono for short commands and counters. Never use command text as the only destination label.
- In the Arabic Shahm Law sample, metadata and section headings computed to 1.31px and 1.50px tracking, architecture to 1.12px. Reset Arabic tracking to normal, preserve joining and curated elongation. Use `lang` and `dir` on the document and `bdi dir="ltr"` for commands, identifiers, stacks and URLs. Mirror directional action glyphs only. Keep digits localized where the application already formats them.
- Use 4, 8, 12, 16, 24, 32, 48, 64, 96px equivalents in rem. A normal chapter gets 64–112px block space, responsive to content. Test 4 columns with 16px margins at 390, 8 with 32px at 768, 12 with 48px at 1024 and 12 capped at 1250px at 1440. Gutters 12 / 16 / 20 / 24. Full-bleed light stays independent of the text grid. Do not shrink the protected card stage to this cap.
- 1px rules and flat charcoal reading surfaces. Use an inset lip only on the display. Reserve hard 4px depth for controls, 5px hover, 1px pressed with 3px travel. Give focus a 2px ring with 3px offset. Minimum interactive area 44 × 44. Use the existing pixel arrow, restrained line controls and current brand marks. Selected state needs text or shape and a programmatic state. Loading keeps the old frame, error exposes the real case link. No new icon pack.

## Work comparison

The [standalone boards](README.md#try-the-five-local-studies) use ten current titles, localized subtitles and actual project preview WebPs. Proposed category names are derived from the descriptions. AARC leads for breadth of documented decisions. Shahm Law and Dorina Pro contrast an editorial workflow with browser-only competition logic. Owner can change this ordering. No WebGL or new app dependencies are used.

| Variant | Interaction and benefit | Trade-off |
| --- | --- | --- |
| A · Editorial gallery | AARC leads, Shahm Law and Dorina Pro support. Archive jump and ten normal links. Three examples are visible together on desktop. | Strong first impression, but the other seven get less prominence. Repeats the featured names and needs editorial curation. |
| B · Cinematic archive | One large read per project, native vertical scroll with a labeled selector to jump and focus. Suitable for a story-led shortlist. | The complete ten require the most scrolling. A selector is easy to overlook after leaving the top. Ten simultaneous decodes need a loading strategy. |
| C · Project studio | Stable surrounding frame, ten named rows, one selected preview and separate direct case arrows. Pointer, keyboard and tap selection. Retains project accents locally. | Denser. A row that selects beside an arrow that navigates needs distinct labels. Long titles and changing summary lengths can still shift the CTA. |

Measured document heights in the studies include their common review controls and notes. They are evidence of relative layout cost only. Do not compare them to total production page height.

| Width | A EN / AR | B EN / AR | C EN / AR |
| --- | ---: | ---: | ---: |
| 390 | 2114 / 2047 | 5867 / 5735 | 1488 / 1418 |
| 768 | 1822 / 1861 | 7195 / 7249 | 1505 / 1538 |
| 1024 | 1245 / 1298 | 8663 / 8744 | 949 / 946 |
| 1440 | 1403 / 1473 | 9071 / 9158 | 1047 / 1101 |

**Recommend C with A's editorial weighting.** One lead, visible index, uncropped 16:9 image and always-present case link. Reserve text space as Phase 14 does. At 390px, favor a compact index jump above the display and direct title links, with a distinct preview control if testing supports it. The study returns to the preview on small screens. Test whether this disorients users before adopting it. At 1024 English index rows reached 69px. Allow wrapping. In the Arabic 1440 board the first CTA ended at 943px including review chrome. Recheck the integrated fold before approval.

Keep LiquidDrag as the comparison. Its current even framing, arrow keys, native vertical pan and stable CTA are worth preserving. Compare finding Wasla, opening Terhal and returning to the same selection, across pointer, keyboard and tap. Count actions and wrong turns. A wrapped carousel permits reaching the adjacent last slide quickly if the visitor knows its position. The index exposes that choice before any gesture. If the new design fails the tasks, retain the existing stage and add an HTML index. No conversion or user-test claim.

## Navigation

Desktop keeps the avatar centered and the language control visible. Test named Work, About and Contact links plus avatar Home with a visible Home label where space permits. A thin active mark and `aria-current="location"` identify the current section. Keep the palette and shortcut as a secondary route. If labels crowd the avatar at tablet widths, collapse to the menu.

Phone control is the existing language / avatar / Menu row with four ordinary links above the command results. A temporary 390 × 844 browser overlay tested a four-destination bottom bar, 64px tall, no inset. It starts at y=780. The existing résumé action ends at 821.34 EN and 837.14 AR. An unreserved bar covers 41.34px or 57.14px of that action at first paint. This rejects that overlay, not every bottom navigation design. **Retain the current header for now.** Compare time to Contact and return to Work with a reserved bar in Phase 05 only. Allow `env(safe-area-inset-bottom)`, scroll padding, software keyboard, zoom, landscape, modals and video controls. Avoid duplicate active navigation.

Keep native anchors and browser history, skip link, section focus, palette Escape and dialog return. Restore selection and actual focus after browser navigation, including direct visits. Keep WhatsApp first with its approved draft. Use existing technology text grouped as frontend, backend, databases, infrastructure and tools. Cloud fundamentals remain tied to the credential. Avoid unsupported cloud service claims.

## Light through the page

Retain the Silk mask and falloff at the entrance. Move into near-black reading space. Tint only the work display through a CSS radial gradient, pulling color from `projectPresentation.js`. Under the exhibit use one neutral pool of light keyed like the card. Let biography and timeline breathe on steady surfaces. Fade the existing terminal field in near Contact with a solid underlay and sufficient text contrast. Investigate earlier suspension where its pixels are masked. Avoid a full-page canvas or filtering the entire viewport.
