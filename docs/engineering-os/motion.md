# Motion proposal

Motion should indicate what changed, where an action went or how a mechanism works. All important results are available immediately as text and controls. Native scrolling remains in charge.

## Existing behavior

- `HeroSection.css` fades Quick Access from half opacity over 280ms with 5px travel and 55 / 105 / 155ms delays. `PixelAction.css` uses 120ms ease-out and a 3px press. Both already suit the identity.
- `Reveal.jsx` and `useRevealObserver` pool stationary boundaries. The active chapter rule is 16px / 500ms ease, reversed at exit. The Experience line grows for 700ms. Delays reach 840–1080ms on description lines and 1050–1250ms on chips. Review frames at about 760ms show a date and partially visible logo with little role text. At 2320ms the same view is legible. This is a timing issue, not missing data.
- LiquidDrag already separates the outer chapter reveal from gesture velocity and the shader. A committed change takes 570ms, a return 280ms. Avoid adding another easing layer. The card has physical constraints, the avatar uses its own expressive deadlines, Expertise has a demand scheduler. Silk uses Fiber. The closing field owns a separate loop.

## Proposed tokens

Names describe reusable roles for CSS custom properties and a small JS timing map only where required. Keep one source per value. Avoid calling computed styles per frame.

| Role | Trial value | Use | Reduced motion |
| --- | --- | --- | --- |
| `motion-press` | 120ms ease-out, 3px | Preserve existing hard depth on press | Instant border and depth change, no travel |
| `motion-state` | 180ms ease-out | Selection, focus-adjacent feedback, arrow response | Immediate state, focus ring always immediate |
| `motion-enter` | 280ms, 5px | Quick Access with content already visible | Fully visible |
| `motion-chapter` | 500ms ease, 16px | Shared editorial boundary, once per entry | No translate or fade |
| `motion-step` | 50ms, max 150ms total | Supporting details within a group only | Zero |
| `motion-project` | 240ms ease-out | One image dissolve on explicit index choice | Immediate image and title |
| `motion-camera` | 680ms, cubic-bezier(.4,0,.2,1) | Optional large change of inspection pose | Instant fitted pose |
| `motion-ambient` | 5.5s reference cycle | Existing coarse-input model demonstration, only when visible | One still, no automatic cycle |

Keep the existing 570/280ms interaction as a control for gesture comparisons. The studio study only animates the image entrance over 220ms. Test a 240ms transition in Phase 03. Physical motion remains time-based. Do not force the lanyard or facial rig into CSS durations.

## Rules for implementation

1. Essential HTML starts visible. Apply an entry state only once an observer exists and has initialized. Check Experience independently because its direct child rules are separate. Focus, history restoration and anchor jumps bypass outstanding waits. If the animation bundle fails, text must remain.
2. Reveal one coherent unit. Headings and supporting text can share a boundary. Do not cascade across every chip. Keep the Experience spine as decoration but show role and responsibilities in the first group. Preserve the shared canvas and slots inside one moving wrapper.
3. Updating the work selection updates title, pressed state, URL target and announcement together. Cancel pending image swaps by selection identity. Keep the current frame through decode, never block activation on decoding. The latest input wins. Preserve the control that triggered the transition.
4. Match start and end velocities when interrupting a camera move. No moving focus targets, viewport pinning, route delay, global smoothing library or scroll listener writing React state each frame. Use native anchors and honor live reduced-motion changes, including global CSS smooth scrolling and imperative scroll calls.
5. Keep shared RAF for existing consumers. Stop on settled state, hidden document, offscreen scene and unmount. Limit ambient work to the active region. Leave the visible focus indicator and feedback independent of all loops.

## Acceptance recordings

At the four baseline widths in both languages, compare first arrival, fast downward and reverse travel, focus into content just beyond the fold, direct hash entry, quick project reversals and tab hide/resume. Repeat with reduced motion enabled before load and toggled during movement. Inspect text availability at 0 / 150 / 500ms. The first keyboard action must succeed during entry. Check no queued animation replays after return. Keep the current interaction clips as controls. A clip's frame rate does not establish GPU performance.
