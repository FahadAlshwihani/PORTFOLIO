# Phase 14 — Project stage and final exhibit pass

Started at `dbc0248`. `AGENTS.md` remained untracked. Hero artwork, lanyard and Silk, the avatar and its assets, Experience choreography, professional facts, project logos and colors, and typefaces were not edited.

## Project presentation audit

The settled showcase is a DOM stage: its covers are pre-rendered display frames, not independent Three.js scenes or cameras. LiquidDrag uses one WebGL2 canvas to distort two composited slide textures. The older catalog already reserved title/description space at most sizes, but title scaling by character count and vertical centering shifted the glyphs. Four per-project art scales compounded differences in visible image bounds: nominal 1144×769 covers had alpha bounds ranging from (39,80,1106,760) for laptops to (82,29,1104,760) for stacks. Both Canvas and DOM inherited those differences.

All ten approved 1280×720 previews now sit uncropped in the same 16:9 display, with a common orientation, anchor and alpha bounds, keeping the original slide palettes and per-project casing accents. The stage fits the same aspect on every slide without scale exceptions. The catalog reserves space for the tallest localized title and summary via hidden grid sizing items. All titles share the same responsive font rules and top alignment; descriptions may occupy different numbers of lines without moving the CTA. No active slide sets the stage or document height. The Canvas composition uses the same base typography and top anchor.

The Chromium audit measured all ten projects, eight widths (320, 375, 390, 430, 768, 1024, 1440, 1920) and both languages before and after: 160 states each. At 1440×1000, baseline title text Y varied by 31.9 CSS px and image-box width by 61.45 px. At 390×844 the baseline title wandered by up to 11.9 px and image width by 21.97 px. Both dropped to zero in the settled checks. The stage, CTA, arrows and document height had zero variance across selected projects in the final sweep. Description text height intentionally varies (e.g. 21.61 px of range at 390); its top and reserved region do not. The audit ran after local font loading and confirmed no horizontal overflow in the matrix. Asset and CSS changes are in the shared presentation, not per-project layout patches.

| Before | After | Why |
| --- | --- | --- |
| Only the heading and description used the Experience reveal | A single stationary section observes a moving wrapper containing the DOM stage, arrows, CTA and WebGL canvas | One 16px/500ms reversible boundary, without double easing or separate pointer coordinates |
| Variable title font-size and per-slide cover scales | Identical responsive text sizing and one authored display fit | No typography or frame jump at texture handoff |

Viewport motion is the outer wrapper; the LiquidDrag shader and pointer gesture remain independent. The stage and Canvas use the same translated ancestor and measure coordinates relative to their own root. The existing pointer exclusion, reduced-motion and focus-within safety rules apply. The section/anchor remains stationary. No new handlers per scroll frame or new render loops. Motion review: ready for owner review, with physical touch, Safari and hardware acceptance still open.

Browser touch verification identified a separate interaction bug: the original child loses implicit pointer capture when the showcase takes capture, and its bubbled event was ending the gesture prematurely. Only capture loss on the showcase itself now ends that gesture. A real CDP touch sequence advanced 01→02 at 390px; the regression test simulates the child-to-host transfer.

## Engineering exhibits

- Web: clearer recessed screen, casing edge highlights and a small responsive-interface detail. The original exploded separation and backend paths remain.
- Backend: heat-sink edge rails, metal disk bands and existing synchronized request/response paths. These are small procedural material accents, not new screenshots or generic lighting effects.
- Rack: the smoked-glass door and extractor sequence remain. Fan blades now rotate with the fan group during inspection, without adding a scheduler. Contact-plane shading is shared across the four chassis.
- Automation: two metal tracks from a rotating decision shuttle, a continuous input rail through two distinct gates, and a work token that transfers to one of two receiving trays. The active lane alternates. Tracks and token trajectories are authored in the same coordinates. No production scene labels or external geometry. Camera fitting samples multiple operating phases, with projection tests for both branches and the server fan/rack extremes.

The existing Three.js renderer still owns one transparent antialiased canvas, shared scissor rectangles and DPR/pixel caps; no experimental DPR increase. Meshes are still batched by assembly and material. Added detail is small, mostly instanced bars and disks. No shadow pass, postprocessing, GLB, permanent loops, additional context or runtime dependency. Final four-card Chromium sample: 128 draw calls / 27,296 triangles (Phase 13 hover: 122 / 27,344). The sample reported 12 geometries and one renderer-internal texture, a 996×803 framebuffer, and 28 additional submissions in a nominal 900 ms hover window (last CPU submit 4.9 ms; first draw was 307 ms in this run). This is a headless sample, not stable frame latency or a hardware gain. Forced context loss restored the SVG then the models, and offscreen clearing reached zero calls and stopped. Touch-autonomy was exercised during 467px native emulated scrolls in both locales. No dedicated DPR 3 or physical display profile is claimed.

## Consistency and discoverability

Standardized the English footer, sharing attribution, static social/app metadata, and app manifests to Fahad Alshwihani; Arabic footer uses فهد الشويحاني. Structured data retains the canonical name and existing `alternateName` alias. The displayed site name, canonical project URLs, initial JSON-LD, sitemap, contact URLs, social image and case evidence were otherwise left alone. The SPA updates title, description, canonical, Open Graph and robots on navigation. Unknown routes can render the terminal page under the Apache SPA fallback with status 200; staging HTTP behavior needs separate verification. No hosting configuration was changed. No broad navbar, typography, button or background restyle was justified in this pass. Rounded showcase CTA and directional arrows remain distinct controls with existing pixel depth and semantics.

| Muse recommendation | Status and evidence | Disposition |
| --- | --- | --- |
| Availability | Localized career availability in Hero, no response guarantee | Retain |
| Professional Hero identity | Semantic name, position and portrait card in Hero | Retain |
| Intent-based Quick Access | Experience, Projects and résumé in Hero paths | Retain |
| Command Palette | Existing `CommandShell` and registry | Retain |
| Whoami and linked evidence | About narrative and Flint/AARC/AWS/GitHub references | Retain |
| Engineering capabilities | Existing four Expertise cards with project links | Retain |
| Project case studies | Dedicated routes and documented AARC/Dorina studies | Retain |
| Engineering decisions | `engineeringStudies` and case sections, no invented outcomes | Retain |
| Arabic typography and RTL | ArabicDisplay, locale strings, RTL showcase/links | Retain; physical checks open |
| Functional and copyable commands | Command registry and `publicClipboard`; approved Contact links | Retain |
| Shareable deep links | Encoded project routes, canonical sharing and sitemap | Retain |
| llms.txt and discoverability | No llms.txt; factual public identity and routing already discoverable | Defer optional file, no ranking claims |
| Terminal 404 | Client terminal fallback, route-level noindex | Retain; verify real HTTP on staging |
| FAQ | About, projects and Contact already answer core questions | Reject duplicate section |
| Verified professional metrics | Dates, credentials and evidence; no defensible quantified outcome supplied | Retain qualitative evidence; reject vanity metrics |

## Review and release gates

Use the existing local development server on port 3000. `/` has the production presentation; `/__expertise` is the development-only lab. `node scripts/expertise-review.cjs <folder> projects` records matching stills/measurements; `project-motion` captures real browser transitions. The `motion` mode captures responsive Expertise, extreme poses, and stepped viewport recordings. `scripts/phase14_review.py` renders before/after sheets from the two folders. The browser GIFs are sampled frames, not real-time performance recordings. No additional server is required.

Final full suite: 86 tests / 23 suites passed. Production build succeeded. Browser captures: 50 frames stepping all projects (including wrap), 22 rapid/reverse frames after GIF encoding, 19 whole-stage reveal frames, 28 downward and 28 upward scroll frames, and 52 per diorama. The full cycle captured 31 samples with the actual transition Canvas visible. Desktop Chromium keyboard and case-link navigation, Back/Forward, the direct AARC canonical, unknown-route noindex, bilingual responsive geometry, reduced motion and Expertise context restoration passed. Contact link semantics/destinations were covered by existing tests; no real contact was initiated. A browser hardware renderer comparison, native scrollbar dragging, live text-zoom, a dedicated DPR 3 pass and physical touch were not certified. Browser review saw no new uncaught runtime exception in the project sweep.

| Production bundle / assets | Phase 13 | Phase 14 |
| --- | ---: | ---: |
| Main JS, gzip B | 407,084 | 406,941 |
| Main CSS, gzip B | 12,662 | 12,636 |
| Lazy case-page JS, gzip B | 3,825 | 3,825 |
| Lazy Expertise JS, gzip B | 8,580 | 8,873 |
| All ten cover WebPs, emitted B | 236,226 | 224,226 |

The showcase code is in the main bundle, not the case-page chunk. No additional asset request or WebGL context; no avatar transfer change. Temporary Chromium sessions were closed and the user's existing dev server kept running.

Physical mobile, Safari, stable hardware profiles, staging HTTP and deployment, source-map policy, full accessibility and dependency security acceptance, and owner asset usage rights (including Bitmoji) remain open. Nothing was merged, pushed or deployed.
