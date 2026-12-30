# Phase Twelve — Living interactive Bitmoji avatar

## Starting point

Branch `feature/portfolio-professional-upgrade` at `1a93186`. Phase Eleven was already implemented in `946d86f` with the shared Expertise renderer and centralized Arabic display variants. The only pre-existing change was untracked `AGENTS.md`; it remains untouched. The fixed bilingual header had two edge controls and negative space in the middle. The new link occupies that space without changing either edge control, the Hero, LiquidDrag, or the Expertise renderer.

## Source inventory

All 13 decoded files have the prefix **WhatsApp Sticker 2026-12-29 at**; the filename suffixes below are literal. All are single-frame, 512×512 RGBA WebP with meaningful alpha. Decoder metadata and per-pixel hashes are produced by the inventory script. No exact duplicate hashes. The clean open smile has pose similarities to #04 and #10, and #02 and #13 share a similar surprise expression; they are not interchangeable crops.

| # | Filename suffix | Pose; eyes and pupils | Brows; mouth and jaw | Occlusion or extra element | Preparation decision |
| --- | --- | --- | --- | --- | --- |
| 01 | 10.43.56 AM.56 AM | Near-front, both open and visible | Relaxed; open smile, slightly lowered jaw | None | Base, eyes, brows, mouth patch |
| 02 | 10.45.09 AM.09 AM | Front, both wide and visible | Raised; rounded open mouth, lowered jaw | None | Surprise timing and aperture reference, not lower-face transplant |
| 03 | 10.45.11 AM.11 AM.๘翼 | Front, both partly open and visible | Inner lift; frown, jaw near rest | None | Classification only |
| 04 | 10.45.13 AM.13 AM | Tilted, one pupil visible | Asymmetric; open smile | None | Wink reference, not a compatible cutout |
| 05 | 10.45.14 AM.14 AM.¾ | Slight downward pose, narrowed eyes and visible pupils | Lowered; frown, compressed jaw | None | Classification only |
| 06 | 10.45.16 AM.16 AM.๘翼 | Tilted, one eye open | Asymmetric; tongue out, open jaw | Tongue | Not used |
| 07 | 10.45.18 AM.18 AM | Turned, pupils visible | Uneven; tight mouth, jaw obscured | Thinking hand | Not used |
| 08 | 10.45.20 AM.20 AM | Front, eyes open and pupils visible | Raised; mouth and jaw obscured | Hand over mouth | Not used |
| 09 | 10.45.21 AM.21 AM | Mild tilt, squint, pupils partly visible | Raised inner brows; frown | Hand beside face | Not used |
| 10 | 10.45.23 AM.23 AM | Tilted, both open and visible | Friendly; soft open smile | Thumbs-up beside face | Friendly expression reference, no extraction |
| 11 | 10.45.26 AM.26 AM | Front, narrowed eyes and visible pupils | Lowered; mouth obscured | Censorship banner | Not used |
| 12 | 10.45.27 AM.27 AM | Front, both eyes closed | Relaxed; closed smiling mouth | Hearts across cheeks | Closed-lid contour reference, no extraction |
| 13 | 10.45.33 AM.33 AM | Front, both wide and visible | Raised or partly obscured; wide-open lowered jaw | External cloud and head effect | Not used |

## Rig and quality decisions

Chose an image-derived **2.5D Canvas renderer**. Stable pixels retain the original shemagh, agal, beard, moustache, nose, skin and silhouette. The clean smile is the only runtime source. Manual landmarks map a fixed 376px calibration crop into normalized coordinates; the scripts generate the landmarks, registered local atlas, base before reconstruction, and neutral reconstruction.

- Extracted both irises from original pixels, continuing the occluded lower rim from the same iris, and isolated the two source eyebrows with hand-fit feathered masks. The eye whites, skin behind the movable eyes and eyebrows, and eyelid Bézier apertures are reconstructed. Pupils are clipped inside separate eyelid contours. This is not a pre-rendered sticker switch.
- The mouth patch carries the real lip, teeth, moustache, and beard-transition pixels. It uses a pinned piecewise vertical warp with feathered outer edges rather than crossfading faces. Relaxed, smile and laugh use different opening, eyebrow and squint values. Surprise is a restrained widened-eye / brow-raise / open-smile approximation, **not** the source's very different O-shaped mouth.
- Yaw/pitch/roll combine a restrained outer transform, side-dependent eye width, and independent internal parallax. The enlarged dark/light browser lab and 56/44px swatches were inspected before integration. This is a frontal-source rig informed by several views, not true multi-view texture blending or a volumetric head. Large yaw, independent cheek sculpting, jaw geometry and full source-expression transfer were not attempted: the supplied views are expression changes mixed with occlusion and pose, not clean matching angle plates. Clean neutral left/right three-quarter plates and a separate compatible round-mouth reference would enable those improvements.

## Behavior and accessibility

`faceRig` owns bounded pose and drawing; `avatarBehavior` owns elapsed-time decisions; `mountAvatar` owns passive input and the scheduler. On fine input the pupils lead the head toward the cursor and ease back on pointer exit or timeout. Hover adds a friendly expression with a cooldown. Touch-capability defaults to scroll tracking, with direction, speed threshold, and a surprise cooldown; a real pointer event switches the active input without remounting. No touch interception, pointer capture, or device sensors. Greetings take priority over subdued idle smile, glance, wink and laugh. Blink timing is independent. A single one-shot timer schedules the next event and RAF runs only while interpolating. Hiding, reduced motion, and teardown cancel both.

The centered 56px/44px semantic Home link uses the existing `/#home` section convention and focus state, with an English/Arabic accessible name, visible keyboard outline, and decorative img/canvas. Fallback is the original static smile, visible on initialization, denied motion, unavailable Canvas or atlas failure. No expression announcements. No new route is published: `/__avatar` exists only in development, and the optimized JS did not contain its route or preview component. The build still emits source maps under the existing policy; they can include development guard source text.

## Measured validation

| Measure | Phase Eleven | Phase Twelve |
| --- | ---: | ---: |
| Main JS, gzip | 403.95 kB | 404.45 kB (+500 B) |
| Main CSS, gzip | 12.31 kB | 12.47 kB (+158 B) |
| Avatar runtime, lazy gzip | — | 3.70 kB |
| Avatar images | — | 13,930 B static + 69,430 B atlas = 81.4 KiB |
| Added runtime packages / WebGL contexts | — | 0 / 0 |

Normal first-use requests: one static WebP, one deferred JS chunk, one atlas. Reduced users start with static only. Backing surface is capped at 144²; the sampled desktop used 56². Rendered Chromium at all 12 requested portrait/tablet/desktop/landscape combinations in both languages. No geometry overlap or document overflow; smallest measured gap was 22px at 320px Arabic. Verified keyboard Home from AARC, Back and Forward, Command Palette close and focus restoration; no browser console errors in that check. Pointer frames advanced in sampled bursts (for example 45→49 and 51→55 between captures) and stopped between settled samples (45→45 in the later session). Sampled draw submission high-water mark was 0.50 ms, **not** end-to-end frame timing, idle CPU, GPU timing, memory profiling, or comparative page trace.

58 tests across 20 suites passed. Tests cover bounded pose, priority and cooldown, blink and idle, touch scroll behavior and hybrid switching, no continuous steady drawing, media preference and visibility changes, RAF/timer disposal, asset failure, and reduced-motion Home semantics. Production build succeeded with existing outdated browser-data notices. The browser motion GIF uses actual samples from the local rig lab and is not an on-device scroll recording.

Still pending: actual touch scroll, pinch zoom, mobile Safari timing, reduced-motion and hidden tab on physical devices, full scrolling/interaction regression recordings, Lighthouse/CPU/memory/paint profiling, direct gesture checks for Hero and LiquidDrag, and owner acceptance. Earlier security, staging HTTP status, and source-map requirements remain open. No production deployment. **Owner must verify public Bitmoji usage rights before release.** Source files stayed on the machine; only the two sanitized derivatives are imported, no stickers or contact sheets are copied into the public build, and no metadata, tracking, camera or microphone access is added.

## Local review and regeneration

Use the existing development server, or `npm start` if no server is running. Visit `http://localhost:3000/` for the header and `http://localhost:3000/__avatar` for manual controls and the full expression cycle. Original contact sheet, landmark/texture plates, per-pose browser screenshots, bilingual navbar captures, and animated GIF are available in the local review directory reported with the handoff.

```powershell
python -B scripts/avatar_sources.py "<owner-source-folder>" "<review-output-folder>"
python -B scripts/prepare_avatar.py "<owner-source-folder>" src/assets/avatar "<review-output-folder>"
```

Requires Pillow for asset preparation only. The scripts never write to the source folder. To replace the source, inspect the new contact sheet, update the base hash and coordinates in `prepare_avatar.py`, and match the crop and overlay calibration in `faceRig.js`. Re-run the enlarged dark/light, viewport and fallback checks before changing the shipped textures.

## Phase 12.1 — expressive motion and personality

Baseline HEAD `1e579ef` on the same feature branch, with untracked `AGENTS.md` only. Fresh baseline: 58 passing tests, and a matched Chromium pitch capture. The old pointer used the same roughly 0.43-viewport-height divisor above and below the fixed avatar; available upward travel was only about 40px, so the top of the viewport yielded about one-tenth of a normalized gaze unit. Fully engaged downward pointer input provided 0.72 pitch, then 7/376 of translation per pitch unit: about **0.75px at 56px**, before considering internal shape changes. The facial response was correspondingly much easier to see than the head.

Pitch is now normalized separately above/below the avatar with a small dead zone. Head targets rise from 0.66/0.72 to 0.96/0.97 for yaw/pitch. Translation coefficients are 22px and 14px in the calibrated 376px image, and the cached face composite uses five overlapping affine strips and pitch-dependent visible-forehead/cheek compression. This displaces the face coherently instead of translating only the pupils. At 60px the downward translation contribution alone is about **2.17px**; local compression and face displacement add to the visible nod. Diagonals remain bounded, gaze still damps faster than the head, and the model does not claim volumetric rotation or exact angles.

The base, irises, brows, smile, shemagh, agal, and beard still use #01. All 13 PNG/WebP signatures, source numbers and hashes were regenerated locally and checked against the prior inventory; source pixels and names were not changed. #02 now contributes only a registered crop of the rounded interior and lower lip. #03, #04, #05, #07, #10 and #12 informed the safe range; they are not in the runtime atlas. Curved closed lids, narrow relaxed smile, and the feathered cheek-colored backing are reconstructed. Yawn uses the rounded lip patch with narrowing lids, a pitch change and eased open/hold/close envelope. It remains a restrained approximation without independent jaw geometry; other sticker mouth/jaw poses and true multi-view rotation are not implemented. A hard residual edge under the mouth was removed after the enlarged light/dark inspection.

The existing scheduler adds a deadline for relaxed (15s), drowsy (36s), a single yawn (47s), and sleep (67s). Once the sleeping pose settles, the next deadline is infinite and no timer or RAF is retained. Input wakes the avatar; eyes open with slower damping. Normal blink, slower relaxed blink, occasional idle wink/smile/laugh, and scroll surprise retain separate timing and priority. Hiding or enabling reduced motion returns to the unchanged static fallback and cancels all work. Resuming starts cleanly, without replaying missed events.

Only semantic enabled controls receive click acknowledgments; Home greeting takes precedence. Selection checks presence, size and clipped geometry at most every 125ms, reads no selected text, and does not preserve a selection range. Palette open/close comes from its existing React lifecycle; language and route changes are also observed without changing navigation. The touch/pen model follows signed scroll deltas, smooths absolute velocity, and uses burst gating and cooldown for surprise. The 60/48px link stays centered: the Hero's strap can still pass behind the avatar, but the layers are not attached, and neither an opaque background nor a change to Hero behavior was justified for that transient overlap.

### Verification and media

- Live Chromium measured down pitch +0.97, top −0.77, left/right yaw −0.95/+0.83, and ±yaw plus about +0.97 pitch at the lower corners. Palette opened with the `palette` expression. A real double-click selection on the AARC description produced `focus`; no text was read. The live header entered `sleeping` after roughly 70 seconds, and keyboard Home with Back/Forward remained intact. Resting RAF/timeout and stable sleep are also asserted deterministically; no continuous sleep effects.
- English desktop and Arabic 320px/390px/tablet/landscape were inspected. The smallest measured control gap was 20px at 320px, with no horizontal overflow at the checked sizes. The desktop actual-size recording and both-language stills are in the local handoff. The mobile-size scroll GIF uses the real behavior model in the browser lab; it is **not** evidence of real mobile scrolling or touch emulation. The before/after pitch GIF uses matched controlled slider inputs; accelerated idle is labeled and otherwise only available in development.
- 63 tests passed in 21 suites; production build succeeded. Main JS **404.67 kB gzip (+213 B)**, CSS **12.47 kB (+5 B)**, lazy avatar chunk **5.80 kB (+2.10 kB)**, and the two images total **93,046 B (90.9 KiB)**. Same three first-use requests, zero runtime packages or WebGL contexts added. Live draw-submission high-water sample 1.50 ms versus Phase Twelve's sample of 0.50 ms; this does not measure complete frame time or CPU/GPU overhead.
- Full site recordings, actual touch/pen scroll and device lifecycle timings, Safari, Lighthouse/paint/CPU profiling, and full manual Hero/LiquidDrag gesture regression checks remain pending. Existing automated regression suites passed. Prior source-map, staging HTTP, security, accessibility, physical-device and owner Bitmoji usage-rights gates remain open. Not approved for deployment.

## Phase 12.3 — final facial and composition polish

Started at `c39b9df` on the feature branch. All 13 freshly decoded source hashes matched the Phase 12.2 inventory. No source sticker, Hero asset, approved layout, trigger, or navigation route changed. No new dependency or WebGL context. The original static fallback and lazy loading are unchanged.

The round mouth previously clipped a small interior crop into a curve below the unchanged lower face. The revised atlas registers the actual shaded rim and cavity from #02 into a single local sprite. For round poses its top is anchored just below the #01 moustache. Only the lower rim travels with the opening. A second, feathered patch from the cleaned #01 lower face moves central chin and beard shading subtly, pinned into the sides and below. #03 still supplies the neutral lip strip; #01 still supplies the smile, head and eye textures. This is local jaw perception, not a reconstructed moving jaw outline. A whole #02 jaw/moustache transplant was rejected because its corners, beard and nose sit at different locations. The frontal-source architecture cannot show hidden rotation or independent jaw geometry without new source angles, and another whole-face warp would compromise character identity.

Neutral has a near-closed aperture and slight natural asymmetry, not a resting grin. Happy raises the corners and cheek more than neutral while leaving the broader, eyes-narrowed laugh distinct. Thinking uses a stronger raised-side brow and up-left glance; focused holds a steadier gaze and mild brow tension. Bored uses weighted asymmetric lids and slight downward side gaze; drowsy retains its lower head. Angry remains lab-only. Surprise uses a wider rounded rim with open eyes; yawn uses a taller opening and heavy lids. The yawn envelopes stagger the eyelids, rim/jaw and head through open/hold/close. Blink now closes faster than it reopens, and wake lifts and opens before greeting. Surprise adds brief recoil to the current tracking pose without overriding the scroll direction. The 15/36/47/67-second inactivity deadlines, rigid head transform and event-driven scheduler are retained.

The avatar was already above the Hero and page content; the distracting overlap was visible through the transparent header. A pointer-transparent, feathered violet scrim immediately behind the avatar softens text and the hanging strap without moving the centered 60px/48px control. A full header surface, avatar frame, backdrop filter and off-center placement were rejected. The strap below the avatar remains visible and can still align with it; there is no lanyard edit.

### Evidence and measurements

- Inspected all 13 expression stills at dark/light 320px and 60px/48px, plus the matched Phase 12.2 vs 12.3 expression sheet. Real browser frames were exported and verified: expression transitions (61 GIF frames), accelerated in-lab yawn/sleep/wake (163), desktop viewport pointer/scroll (45), and phone-width live page scrolling (34). The last recording uses a fine pointer with a resized viewport; it is **not touch emulation**. Checked desktop and Arabic phone stills and page text moving behind the scrim. Checked 320/375/390, tablet 834, desktop 1024, and 667×375 landscape in Chromium; minimum observed control clearance was 20px at 320px, without horizontal overflow. Language switching, Command Palette keyboard interaction, Home, Back and Forward were exercised. Full native gesture regression across Hero, LiquidDrag and miniatures remains pending; existing automated regression coverage passed.
- Live active tracking sampled cumulative draw counts from 110 through 287 during six pointer placements. Drowsy idle held at 405 across consecutive samples; a separate settled sleeping window held at 567, then keyboard activation resumed drawing at 569 with the `waking` state. Canvas draw-submission high-water sample was 1.10 ms (prior phase sample 1.00 ms), not comparative end-to-end frame timing. Existing hidden-tab, reduced-motion and teardown tests pass; physical-device visibility and CPU/GPU tracing were not verified.
- **71 tests / 22 suites, production build succeeded.** Main JS 404.66 kB gzip (unchanged at reported precision), CSS 12.57 kB (was 12.47), lazy avatar JS 6.38 kB (was 5.97), and both images total 90,714 B / **88.6 KiB** (was 79.4 KiB). Same three avatar requests, zero runtime packages and WebGL contexts added. Generated footage and review sheets are not published.

**Ready for owner visual acceptance on the local feature branch. Not production-approved.** A true jaw profile or wide turns require additional compatible source angles or an explicitly approved separately rigged model. No further speculative deformation is planned. Touch emulation and physical mobile/Safari acceptance remain open along with accessibility acceptance, dependency/React Router and Node tooling review, source maps, staging HTTP 404, Lighthouse and CPU/GPU frame profiling, and owner confirmation of Bitmoji public usage rights.

## Phase 12.3.1 — surgical lip restoration

The visual result described below was superseded by [Phase 12.3.2](#phase-1232--original-mouth-fidelity).

Root cause: the reconstructed base correctly removed the baked-in grin, but the #03 lip strip was then stretched into and clipped by the mouth-interior aperture. With `mouth=.012`, the neutral bounding height was about 3.25 source pixels before Bézier clipping, less than 0.52 CSS pixels at 60px. This eliminated the shaded tissue along with the opening. Sleep's smaller aperture had the same defect.

Rechecked all 13 original sticker hashes (unchanged) and compared #01, #02, #03, #04, #05, and #10. Re-registered the tissue around #03's closed seam, roughly x=219–293 near its fitted y=319–340 lip contour, keeping naturally muted shading and tapering corners without transferring its frown, moustache or beard. The rig draws upper and lower tissue against the respective mouth edges, with fixed minimum thickness outside the aperture. Only teeth/interior still use the aperture. A transparent atlas gutter avoids bleeding in the adjacent smile swatch. #01 laugh/interior and #02 rounded rim/jaw behavior remain registered as before. #04, #05 and #10 were references, not new runtime donors. There is no change to face geometry, head/eye/brow rendering, pose constants, scheduler, behavior, navbar, fallback or other sections. The closed lip contour is locally reconstructed rather than a directly available neutral sticker.

Inspected the four-way close-up comparison (original reference / 12.2 / 12.3 / corrected), all 13 dark/light expression swatches, and the live 60px/48px header. Captured a 44-frame actual browser mouth sequence and a 149-frame **accelerated lab** yawn, sleep and wake sequence. These are Chromium captures, not physical-device or Safari validation. Fine lip highlights are necessarily less legible at 48px. Do not attempt further speculative deformation.

75 tests passed across 22 suites; production build succeeded. Main JS remains 404.66 kB and CSS 12.57 kB gzip; lazy avatar runtime 6.47 kB (was 6.38). Atlas grew 614 bytes; total avatar images 91,328 bytes (89.2 KiB). No new dependency, request, WebGL context or render loop. This is a local owner-review correction only. All Phase 12.3 production release gates remain open.

## Phase 12.2 — stable head and independent expressions

Fresh baseline: branch `feature/portfolio-professional-upgrade` at `0acc82a`, 63 passing tests / 21 suites, one pre-existing live dev server, and untracked `AGENTS.md`. The old 12.1 renderer multiplied height by `1 - .115 * |pitch|` and width by `1 - .11 * |yaw|`, then added shears and resampled five slices at different heights. Even a coherent input/pose was rendered with changing agal, scarf and facial landmark proportions. The corrected path paints the frontal base once, with translation and restrained in-plane tilt only; tiny eye/brow offsets and eye-width differences are local depth cues. There is no whole-head scaling, shear, slicing or extra working canvas. Touch scroll still uses eased targets and the existing velocity/burst filter, with a lower maximum pose. This reads as a restrained head lift/drop with parallax, not a volumetric nod/turn.

Approximate screenshot silhouette bounds in the identical 320px dark swatch (RGB-distance threshold and at least 12 foreground pixels per row/column; this is not 3D metrology):

| Pose | 12.1 width × height | 12.2 width × height |
| --- | ---: | ---: |
| Neutral | 244 × 288 | 244 × 288 |
| Left | 221 × 295 | 244 × 290 |
| Right | 223 × 297 | 243 × 291 |
| Up | 243 × 255 | 244 × 288 |
| Down | 244 × 256 | 244 × 288 |
| Lower-left | 220 × 263 | 245 × 290 |
| Lower-right | 221 × 264 | 243 × 289 |

The previous smile was both baked into the base and redrawn as an open-smile patch under relaxed/rounded blending. Persistent defaults also started with a nonzero smile and open aperture. The atlas now reconstructs the lower face once behind every aperture, with the original #01 moustache isolated over that reconstruction; no grin remains behind closed configurations. The scripts re-decoded the same 13 source stickers and verified the known source hashes. #01 supplies original head, eyebrows, irises and an interior smile crop; #02 supplies the registered round interior; #03 supplies a locally straightened inner lip strip that excludes the frowning corners. #04, #05, #07, #09, #10 and #12 informed contours only. No hands, hearts, full expression stickers or new identity. The original static fallback is unchanged.

The expression library shares coordinated brow height/angle/asymmetry, gaze, eyelid shape, cheek lift, signed smile/frown corners, and aperture/roundness across lab and scheduler. A single moving contour clips the mouth textures to avoid double lips. The scheduler waits for wake before greeting, briefly closes the mouth when interrupting an incompatible open cavity, and restores the persistent pose after reactions. Sleep overrides facial reactions without a lingering smile; yawn and surprise use a rounded cavity, unlike laughing. Inactivity deadlines, placement (60/48px), fallback, visibility handling, and public reaction triggers are unchanged. Angry is lab-only. The yawn is still a local facial approximation without an independently shifting jaw; thinking/focused and bored/drowsy can be subtle at 48px. Larger rotation or stronger cheek/jaw motion would need clean matching neutral angle plates or a separate owner-approved layered/modelled rig; another whole-head warp would erase the observed silhouette improvement.

Browser evidence is in the local handoff directory: 13 dark/light/60px/48px expression poses, nine matched before/after head poses, a 58-frame expression sequence, an 88-frame accelerated inactivity sequence, a 27-frame live desktop pointer/page-scroll sequence, and a 17-frame Arabic phone-width page-scroll sequence. Sampled enlarged dark/light poses and frames from both expression recordings were inspected. The live phone-width browser still reported a fine pointer, so the real page footage is **not** touch-emulated scroll tracking. No measured before touch-scroll recording, native device comparison or fresh complete sleep draw-counter run was produced. Scheduler tests verify timer/RAF teardown, sleeping invariants, and wake sequencing. The live desktop sample recorded 194 total draws over the interaction check and a 1.00 ms draw-submission high-water sample, not page-frame/CPU/GPU timing.

70 tests passed in 22 suites. Production build succeeded: main JS **404.66 kB gzip (-3 B)**, CSS **12.47 kB unchanged**, lazy avatar JS **5.97 kB (+0.17 kB)**, and images **81,280 B (79.4 KiB)** versus 93,046 B. The static image, lazy JS and atlas still use the same request pattern; zero new dependencies or WebGL contexts. Runtime touch tracking, physical-device and Safari acceptance, full gesture regressions, performance profiling and all existing security, accessibility, staging HTTP, source-map and Bitmoji usage-rights gates remain open. Not approved for deployment.

## Phase 12.3.2 — original mouth fidelity

The avatar at branch HEAD used the same rig and textures as `33e1598`; the subsequent Expertise commits were left intact. Inspected all thirteen original stickers, with close-ups of #01, #02, #03, #04, #05 and #10. The defect was not insufficient lip thickness: `33e1598` painted out the original lip/cheek shadows, restored a rigid #01 moustache, and applied independently sampled upper/lower lip strips over that synthetic backing. The isolated strip had no common registration with the moustache, corners, or beard transition. The rounded cavity had the same attachment problem.

`scripts/avatar_lower_face.py` matches a small set of landmarks across the original moustache crown, lip contact, corners, chin and top of the beard. A pinned local piecewise-affine warp, with a bounded residual edge alignment pass, prepares a low-resolution atlas of neighboring poses. Feathering is around the **whole** region, not the individual lips. #03 supplies the resting tissue and hair, with its drooped corners relaxed in registration; #01 supplies all of the smile and laugh texture, including teeth and contact shadow; #02 supplies the round lower face, including its changed moustache contour; #05 supplies the central tension texture for the lab-only angry pose. #04 and #10 informed the smile but were not transplanted because of angle/occlusion. No hands, stickers, cheek outlines or new art are shipped. Yawn is a restrained lengthening of the registered #02 lower-face pose, not a true jaw model or a separate original yawn source. Sleep uses the closed resting plate.

| Before | After | Why |
| --- | --- | --- |
| Separate fixed moustache, lip strip, aperture and jaw accent | One registered local lower-face region | Keeps contact shading and mouth corners connected to the surrounding face. |
| Independently fading the rounded opening | Interpolate neighboring registered tiles; incompatible shapes meet at rest | Avoids overlapping unregistered smiles and rounded mouths. |

Motion verdict: ready for owner review. The source-based transitions are more coherent at navbar size; the enlarged test can still show transient softening at the lip contact and tip of the goatee. The source set contains no truly frontal relaxed pose or yawn pair, so this is still a 2D reconstruction, not the character's original rig. Existing pose constants, motion timing, behavior, scheduler, reduced-motion/static fallback, head transforms, eyes, brows and navbar layout were not changed. No additional runtime dependencies, requests, canvases, WebGL contexts, or animation loops.

Browser review: three-way full-face and crop comparisons on dark and light backgrounds, the 13-pose sheet, intermediate Chromium frame review and a 138-frame GIF of transitions in the existing lab. The live header measured 60 CSS px desktop and 48 CSS px with Chromium touch emulation; both stayed at one counted draw during the sampled 850 ms settled window. A composited pixel comparison confirmed the existing iris/brow cells and upper head area remained unchanged. This is not physical mobile, Safari or end-to-end profile validation.

84 tests passed across 23 suites, and the final production build succeeded. Main JavaScript is 406,975 B gzip (+1 B) and CSS is unchanged at 12,640 B gzip. Lazy avatar JavaScript changed from 6,469 B to 6,312 B gzip. Total WebP transfer increased from 91,328 B to 171,550 B (167.5 KiB) to carry the pre-registered transition textures instead of recreating lower-face geometry during animation. The 340×521 RGBA atlas would occupy about 692 KiB decoded (baseline 384×352, about 528 KiB), excluding browser internals. The separate 13,930 B fallback did not change.

Reproduce with Pillow (`python -B scripts/prepare_avatar.py <original-stickers> <generated-output> <review-folder>`). Only replace `avatar-face.webp`; the original static `avatar-home.webp` is unchanged. With the already-running dev server, use `/__avatar` or `node scripts/avatar_mouth_browser.cjs <review-folder>/after full`. Capture the baseline into `<review-folder>/before` with the same helper before replacing the atlas/renderer, then run `python -B scripts/avatar_mouth_review.py <original-stickers> <review-folder>`. The local source collection and review images must not be published as production assets.

All existing production security, physical-device, Safari, performance, accessibility, staging HTTP, source-map and owner Bitmoji usage-rights gates remain open. Not approved for deployment.
