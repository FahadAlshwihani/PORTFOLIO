# Phase 13 — Experience motion and Expertise presentation

Started from `12f42fc` with the Phase 11.1 dioramas already present. The avatar, its assets, navbar, Hero, Silk, Command Palette, LiquidDrag internals and native video controls were not edited. No separate Education section exists on the current home or case routes; academic background remains in Profile.

## Reference audit

Experience uses the existing pooled `IntersectionObserver`, not a GSAP scroll scrub. Its stationary `article` uses threshold `0.2` and switches on `entry.isIntersecting`, including sub-20% intersections (the threshold is not an entrance gate). An exit removes the state and reverses the CSS transitions. The company, role, description and technology labels use an opacity 0→1 and `translateY(16px)`→0 transition over `.5s ease`; the Experience logo additionally grows from `.92`. The spine grows on its own `.7s ease` schedule, and the dot, dates, watermark and content retain their original delays. Mobile uses a single-column timeline and the same foreground motion. Existing reduced-motion styles remain in place. Observer targets are unregistered on unmount.

| Before | After | Why |
| --- | --- | --- |
| Profile and footer had separate timings; About metadata also staggered | Reused the Experience content declaration and observer through `Reveal chapter` | Same entry and exit motion without copying the timeline decoration or adding choreography. |
| Projects revealed the entire showcase | Revealed the heading and summary only | Keeps the LiquidDrag canvas, active slide, gestures, and actions outside the moving subtree. |
| Large section fades and focus could compete | Stationary observed groups; focus and reduced motion show content immediately | No transformed anchor and no invisible links intercepting pointer input. A failed observer leaves content visible. |

Profile biography, credentials and metadata reveal separately. Expertise uses independent heading and grid boundaries; its canvas **and slots** are in the same animated subtree, so the opacity/translation is shared and the slot-relative scissor stays stable. The terminal and footer content reveal without moving their background scene or sticky ancestor. Case pages reveal editorial and evidence groups independently, keeping media controls, the disclosure summary, back and pagination navigation outside the motion. The Experience timeline markup and choreography were not rewritten; its shared content transition was moved unchanged to Reveal CSS. There are no new permanent loops, scroll listeners, blur, or arbitrary staggering.

## Diorama presentation

The number now occupies a card corner rather than its own 18px flow row, allowing the constant-height cards to devote that space to the models. Diagrams retain their reserved slots and existing grid. A shallower browser sightline, adjusted angles for each scene, and slightly tighter angular travel give the camera more usable room while preserving pointer response. The fit still recomputes the motion envelope for full signed yaw and pitch, combined extremes, door swing, server extraction, and exploded layers. The uniform safety padding is now 4% per limiting edge; bounds remain isolated by scissor. Browser and projection regression checks cover intermediate poses as well as endpoints.

Graphite and satin remain dark, but brighter neutral fill and rail highlights improve shape separation. The screen is darker against clearer UI details; wider routed signals show request and response without text labels. The rack gets clearer metal fans and smoked glass without changing its door/server sequence. The workflow uses contrasting output rims, preserving both lanes and the original routing sequence. No geometry-count increase, texture, GLB, lighting dependency, shadow map, bloom or additional WebGL context.

## Local review

Scroll the [home page](http://localhost:3000/) in both directions or open the [development-only pose lab](http://localhost:3000/__expertise). Use the slider endpoints for signed yaw/pitch and full travel. The portfolio's touch-emulated automatic motion and projected bounds were checked separately from lab exercise.

`node scripts/expertise-review.cjs <output-folder> phase13` captures English/Arabic layouts, fixed-position checkpoint scroll recordings in both directions and rapid jumps, Experience comparison, expanded case-study content, static reduced motion and lab extremes. `python scripts/phase13_scroll_gifs.py <output-folder>` encodes multi-frame Chromium captures for review. The GIFs are time-compressed browser screenshots sampled along the scroll path, not real-time device frame benchmarks. The review harness uses the already-running port 3000; do not run a second development server.

Motion review verdict: ready for owner review. Physical mobile, Safari, production staging, and hardware CPU/GPU profiling remain open, as do all prior accessibility, security, source-map, staging HTTP and public asset usage-rights gates. This is not production approval.

## Verification and measurements

- 85 tests in 23 suites passed; the production build compiled successfully. Existing outdated browser-data notices remain.
- Chromium checked Arabic and English at 320, 375, 390, 430, 768, 1024, 1440 and 1920px: no horizontal overflow or visual-slot overlap was reported. Both emulated 390px touch drags scrolled the page 467 CSS px and continued rendering the visible automatic scenes. Inspected both desktop layouts, mobile cards and combined extremes. No clipping was seen in the reviewed poses; automated projection tests also checked the intermediate travel and signed angles.
- The computed Experience and Expertise transition properties, timing functions and durations matched. Tested reverse visibility, keyboard focus on an otherwise hidden control, AARC's expanded case study, and immediate visibility with reduced motion. Forced context loss restored the SVGs, then the WebGL models. The reduced-motion scene settled; the offscreen buffer cleared once with zero subsequent model draw calls. A baseline Hero dragging automation check did not reliably engage drag; no new physical or synthetic drag acceptance is claimed. Existing Hero tests passed and Hero files did not change.
- Main JS 406,975 → 407,085 B gzip; main CSS 12,640 → 12,662 B; lazy Expertise 8,562 → 8,580 B. The avatar chunk and assets remained identical.
- One existing Expertise context; 996×803 on the desktop hover check and 1014×788 on the reduced-motion check. Baseline four-scene hover: 120 calls / 27,344 triangles (Phase 11.1). Phase 13: 122 / 27,344; changing materials slightly increased the number of batches, not geometry. Rest: 121 / 27,332. A loaded software-rendered browser sample submitted five frames in roughly 900ms (last CPU submission 8.5ms); this was slower than the previous local sample and did not isolate the cause. No stable physical GPU or FPS comparison is claimed.
