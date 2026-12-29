# Phase 11.1 — Engineering dioramas

Started at `33e1598` on `feature/portfolio-professional-upgrade`, with the Phase 12.3.1 lip restoration already present. The only working-tree item was the pre-existing untracked `AGENTS.md`. No changes to the grid, cards, evidence destinations, translations, Reveal, Hero, LiquidDrag or avatar. No external models, Blender claims, downloads, new dependencies or published binary artwork.

## Models and motion

| Scene | Resting composition | Operational sequence |
| --- | --- | --- |
| Web | Chamfered metal dashboard, separate overlay interface and smoked pane, triple backend tray, twin signal cables | Browser, pane, overlay and rack separate along different axes; interface indicator moves and request/acknowledgment travel along the cable paths. |
| Backend | Ethernet gateway, pinned and finned compute package, four separately modeled storage disks | Request lights the gateway, travels to compute and storage, wakes a disk indicator and returns as a distinct green response. |
| Data center | Slotted enclosure and rails, four trays, fan blades, heat sink, bottom Ethernet switch, routed cables and smoked glass | Hinged door moves first, then a tray extracts to expose the fan bank; return travel retracts the tray before closing the door. Status LEDs and cable signals show increased activity. |
| Workflow | Intake with display, two processing units, rotary selector and two output terminals with pixel check marks | Intake → sequential processing → rotary path selection → one output packet → green completion. Cycles alternate lanes. |

All four use a cool key, neutral fill and lavender rim over graphite, satin black, aluminum, copper and restrained violet. Small green/cool-white signals indicate activity. Geometry is authored in `dioramaModels.js`; `dioramaKit.js` owns the reusable bevels, material batches, cable paths and camera envelope. The three lights and hemisphere use no shadow maps; there are no textures, environment maps or post effects. The result is deliberately closer to a product cutaway than floating iconography. The rack is taller and the machine flatter to preserve distinct silhouettes.

## Clipping diagnosis and fix

The original renderer's fixed camera half-height of 1.36 units could not contain the inclined 2.32-unit rack after pointer rotation and vertical drift. Replaying the original supported angles and drift against the original rack body bounds projects one lower corner at NDC y = −1.104 (about 8.3 CSS px past a 160px slot). An old Chromium corner screenshot showed how little room remained. This was a projection issue: it did not require weakening scissor isolation or changing the grid overflow.

The replacement projects each part's bounds into the camera plane at five mechanical travel positions and five samples per pointer axis. It fits the resulting envelope to the rounded CSS-space slot aspect, adding approximately 5% margin per limiting edge before checking independent intermediate poses. Camera extents remain fixed through animation. A slot and its canvas remain under the same Reveal transform, and viewport/scissor share rounded edges instead of independently rounded positions and sizes. ResizeObserver, viewport resize and DPR change refresh measurement; projection does not use physical pixels. SVG fallback visibility now changes in the same frame as the shared canvas clear, avoiding a stale WebGL image over the fallback during rapid scrolling. Frame tests independently project every visible part at mismatched travel/time/angle samples in narrow and wide slots, including reversing the rack sequence. They require every point to remain inside NDC ±0.98.

## Animation review

| Before | After | Why |
| --- | --- | --- |
| Several models shared a floating or pulsing rhythm | Brief data, mechanical or inspection events specific to each scene | The action explains the object. |
| Camera fit did not reserve space for motion | Fixed full-travel fit plus damping and bounded angles | Avoids cuts, scale pumping, and pointer jitter. |
| A largely uniform hover amount on coarse input | Periodic assembly/inspection and separate request/workflow clocks | Makes the device operation readable without continuous spin. |

Desktop settling is interruptible, with slightly quicker tracking on hover than the return to rest. Multi-second cycles are explanatory model motion, not a delay on a link or control. Reduced motion hard-resets to the rest pose, and keyboard links do not require animation. Motion review: ready for owner review, not evidence of target-device performance.

## Local preview and evidence

Reuse the existing development server; open `http://localhost:3000/__expertise`. The lab exposes yaw and pitch extrema, manual mechanical travel, a cycle scrubber, automatic playback, dark/light backdrops and enlarged, desktop-card and phone-card views. The lab route and CSS are development-only. On the home page, select Arabic or English and scroll to Areas of Expertise.

Use Node 22 and local Chrome to recapture to a folder **outside** the production tree. `node scripts/expertise-review.cjs <folder> after` captures sections, card sizes, extremes and regression results. `node scripts/expertise-review.cjs <folder> record` captures actual Chromium renders at deterministic points in each scene’s cycle; `python scripts/expertise_gifs.py <folder>` encodes the four loops with Pillow. `before` captures the old overview and corner when run against the baseline checkout. GIF timing represents timeline samples, not measured browser throughput. The workflow recording covers both branches. Artifacts are not part of the site or committed.

Observed in Chromium: English and Arabic layouts at 320, 375, 390, 430, 768, 1024, 1440 and 1920 widths; no horizontal overflow or slot/heading overlap. Inspected desktop and phone captures, enlarged/expanded renders, corner captures and selected start, middle and end motion frames. A 390px emulated touch drag moved the real page 467 CSS px in both languages; the surface continued submitting frames automatically for visible models. Browser checks also covered keyboard case-study navigation and Back, Command Palette open/Escape/focus restoration, Hero dragging over Quick Access without activation, keyboard Hero flip, LiquidDrag keyboard navigation, avatar Home target and reversible Expertise Reveal. Reduced-motion emulation rendered a static view and settled; `WEBGL_lose_context` produced the original SVG fallback and successfully restored the four models. No pinch, LiquidDrag pointer gesture or physical-device acceptance is implied by these checks.

## Rendering and release status

The renderer remains one lazy transparent WebGL surface with one context for Expertise, not one per scene. Static detail is instanced by material/geometry and rigid assembly; textures and new runtime requests beyond the replacement lazy scene chunk: none. Visible-only rendering, hidden-tab suspension, DPR caps (1.45 / 1.15), 800k pixel budget, teardown and context loss/recovery remain. Hidden-state scheduling was exercised by overriding the document visibility flag and dispatching the event in Chromium, not by a native background-tab trace.

Four visible baseline models took 63 draw calls. Final examples: 119 calls / 27,332 triangles at rest; 120 / 27,344 during a hover; 112 / 27,176 in the expanded lab sample. The 1440×1040 capture used a 996×803 canvas, the enlarged lab 1231×649. The application still budgets Expertise draws to approximately 30 Hz. One 750ms desktop Chromium hover sample saw 42 browser rAF intervals (median 17.7ms, p95 18.4ms) and 24 Expertise submissions over ~850ms; the last sampled submission used 2.5ms of CPU wall time. When all slots left the viewport, the buffer was cleared in one frame (zero model calls/triangles) and stopped. These are software-rendered local samples, not GPU timing, paint completion, or a mobile FPS guarantee.

Physical mobile, Safari, real tab-background and hardware CPU/GPU profiling remain open. User review of visual craft is still required. Prior production gates are unchanged: dependency/security review, production staging and HTTP 404, source-map policy, accessibility, performance and Bitmoji usage rights. No deployment approval.

## Test and bundle summary

79 tests in 23 suites passed and the production build compiled successfully. Existing outdated browser-data notices remain. Direct gzip measurements of emitted files (bytes):

| Bundle | Baseline | Phase 11.1 |
| --- | ---: | ---: |
| Main JavaScript | 406,974 | 406,974 |
| Main CSS | 12,640 | 12,640 |
| Lazy Expertise renderer | 4,097 | 8,562 |

No additional production assets or WebGL contexts. Verified that the production JavaScript/CSS do not contain the lab route or stylesheet. Temporary capture processes were closed; the existing local dev server on port 3000 was left running.
