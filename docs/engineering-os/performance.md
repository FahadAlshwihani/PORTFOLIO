# Measured baseline

31 December 2026. Clean tracked snapshot `43b466f`. Windows, Node 22.18.0, npm 10.9.3, Chrome 159.0.8154.113 headless. Local tools were installed outside the project. No build flags, dependencies or bundling configuration changed. There is no redesign performance delta in Phase 00.

## Shipping inventory

Read raw lengths and `node:zlib.gzipSync` default byte counts from the clean production output. Chunk responsibilities were checked against the build maps. Gzip estimates differ from actual host encoding.

| Resource | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| Main JS | 1,513,944 | 408,242 |
| Main CSS | 60,545 | 12,636 |
| 786 · OGL vendor | 50,352 | 13,789 |
| 187 · closing shader JS | 9,669 | 3,777 |
| 187 · closing CSS | 205 | 168 |
| 131 · Expertise | 22,329 | 8,873 |
| 527 · avatar | 14,741 | 6,312 |
| 56 · case JS | 14,131 | 3,823 |
| 56 · case CSS | 2,195 | 839 |
| 222 · command palette | 3,994 | 1,762 |

`static/media` contains 22 WebPs (629,372 B) comprising ten display covers (224,226 B), ten previews (233,596 B) and two avatar images (171,550 B). 18 PNGs total 2,667,718 B, including a 769,366 B gallery shot. 15 WOFF2 files total 1,181,036 B. Résumé 48,334 B. Separate public assets include the 75,485 B portrait and 1,175,588 B social image. No shipped GLB or GLTF. Geometry is procedural. The build includes source maps. Its 101 files total 467,076,691 B on disk.

Nine LFS videos total **452,466,883 B**. KneeGuide is largest at 109,638,941 B, AARC 96,380,698 B and TripSplit 82,850,679 B. These are storage sizes. The case video uses a poster and `preload="metadata"`. No video file appeared in the homepage Lighthouse navigation requests. Verify range support and transferred bytes separately on a staging host before changing media.

## Lighthouse navigation

Lighthouse 12.8.2, three fresh CLI runs per condition, English homepage, simulated defaults. Mobile 412 × 823 DPR 1.75, 150ms RTT, 1638.4 Kbps and 4× CPU. Desktop preset 1350 × 940 DPR 1, 40ms RTT, 10240 Kbps and 1× CPU. Medians by metric, rounded.

| Local transport | Performance | FCP | LCP | Speed index | TBT | CLS | Transfer B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Brotli mobile | 29 | 4.81s | 7.40s | 8.63s | 10,438ms | 0 | 1,346,177 |
| Brotli desktop | 56 | 1.08s | 1.43s | 3.28s | 2,378ms | .0232 | 1,357,740 |
| Plain mobile | 26 | 7.96s | 13.69s | 11.25s | 10,646ms | 0 | 2,614,932 |
| Plain desktop | 41 | 2.04s | 2.45s | 3.76s | 2,358ms | .0232 | 2,626,495 |

All four conditions reported 100 accessibility, best practices and SEO. A zero-weight label-content-name-mismatch finding still points to `.lang-switch`. Check visible abbreviation and accessible name through voice control. The homepage scores do not cover case text contrast, WebGL absence, keyboard journeys or audit completeness.

The LCP element was the portrait in `.lanyard-still-print` in all 12 reports. Compressed mobile LCP ranged 7.398–7.417s and desktop 1.414–1.428s. A read-only HEAD to the deployed main JS returned Brotli and 386,852 B. The local Brotli response for a different bundle was about 351kB including headers. This is a controlled transport comparison, not a production timing estimate. Compression helps paint but leaves large simulated blocking times. Treat LCP ≤2.5s, CLS ≤0.1 and INP ≤200ms at the 75th percentile as field goals. No field data, actual INP or real-phone results were collected.

### Repeat conditions

1. Use the [tracked-only setup](baseline.md#chain-of-evidence), then `npm run build`. Serve `build` on loopback with SPA fallback and static file support. For the uncompressed control use Express static at 4173. For the second server, precompress JS, CSS, HTML, JSON and webmanifest with Node Brotli quality 9 before the run, send `Content-Encoding: br` to supporting clients and otherwise use static files. Port 4174. No proxy, service worker or dev server in the measured path.
2. With a separate local Lighthouse 12.8.2 CLI and Chrome, use `lighthouse http://127.0.0.1:4174/ --quiet --chrome-flags="--headless --mute-audio" --output=json --output-path=<unique-file>`. Alternate default mobile and `--preset=desktop` three times, then repeat for 4173. Check runtime errors, run warnings, LCP node and request sizes. Keep reports outside source control.
3. Compare medians under identical transport, browser, locale, power and hardware. Track variance. Investigate larger changes before accepting trade-offs. Keep a separate real-device and staging series.

## Graphics and responsiveness

Separate unthrottled local Playwright Core 1.57.0 pass, 1440 × 900 desktop followed by 390 × 844 emulated touch, DPR 1, English, fresh contexts in one Chrome process, medium tier. ANGLE reported NVIDIA GeForce GTX 1050 Ti / D3D11. Both widths used that desktop renderer. First-run initialization and later browser caches make direct desktop-to-phone comparison inappropriate.

**Protocol.** Observe successful canvas WebGL contexts before application load. Count live, connected contexts separately from detached probes and disposed canvases. Count drawArrays / drawElements and instanced variants by canvas, multiplying triangle-mode counts by instances between RAF ticks. Collect RAF intervals, buffered LCP, layout shifts excluding recent input, long tasks, Event Timing ≥16ms with an interaction ID, and JS heap snapshots with precise memory enabled. Wait 6s after load, Enter on card, wait 1.5s, Ctrl+K, Escape, center Work 2s, activate Next, wait 1.7s, center exhibit 1.8s, hover rack on desktop or observe automatic motion on touch for 2.2s, then Contact and back Home at 2.2s intervals.

| Connected context | Desktop backing pixels | 390 backing pixels | Last sampled draw calls / triangles when drawing |
| --- | --- | --- | --- |
| Lanyard | 1440 × 900 | 390 × 895 | 7 / 10,518 |
| Silk | 1440 × 1305 | 390 × 1223 | 1 / 2 |
| FaultyTerminal | 1876 × 1172 | 585 × 1266 | 1 / 1 |
| LiquidDrag | 1200 × 750 | 390 × 844 | 1 / 1 during change |
| Expertise | 996 × 803 | 343 × 1603 | 128 / 27,296 desktop, 86 / 21,572 with partial mobile visibility |

Both runs went from **3 connected contexts on Home to 4 at Work and 5 after Expertise**. Five remained connected on return. Pause and disposal are different. The hardware probe uses a detached canvas and the instrumentation retained references for inspection. These figures are not all driver allocations. At the rack the desktop terminal rendered in 367 sampled intervals while Expertise drew in 73. The terminal was also drawing at Work near the next section. Check its visibility margin, covered pixels and effect dependencies before changing the exhibit. Forced loss on the Expertise canvas restored its SVGs and then all four ready slots.

| Observed, unthrottled | Desktop | 390 emulation |
| --- | ---: | ---: |
| Initial LCP / layout shift sum | 1068ms / .0172 | 316ms / 0 |
| RAF interval p50 / p95 at home | 6.1 / 6.2ms | 6.1 / 6.2ms |
| Initial long tasks / max | 6 / 1270ms | 4 / 148ms |
| Whole sequence long tasks / summed duration | 10 / 4344ms | 5 / 475ms |
| Largest observed interaction event duration | 136ms keyboard | 88ms click |
| Used JS heap at home / sampled peak / return | 11 / 18 / 15 MiB | 13 / 28 / 24 MiB |

RAF percentiles conceal startup stalls. They measure callback spacing, not completed GPU frames. Event samples include synthetic input. Heap was neither forced through GC nor traced over repeated cycles. No leak or sustained FPS conclusion follows.

## Where to spend engineering time

A separate six-second cold desktop CPU sample mapped expensive first uses to OGL `setShaders` (~1.30s sampled), Three program link and uniform initialization in the lanyard render and PMREM stacks (~.66s and multiple smaller samples), context setup (~.48s) and the tier probe (~.35s). These are sample attributions, not additive savings. The OGL vendor and closing chunks appeared in initial Lighthouse requests despite code splitting. With WebGL off and only the OGL vendor request held pending locally, the main content remained after 5s but a second graphics creation error still occurred. This supports independently guarding both backgrounds.

Prioritize fallback isolation, then measure deferring the closing field, tier probing and nonessential shader compilation one variable at a time. Verify portrait visibility and actual time to usable card separately. Preserve static-first content during initialization. Do not raise DPR or add postprocessing to compensate. Re-run the same tests with and without WebGL and with reduced motion. No analytics were installed.

## Phase 01 comparison

Measured the Phase 01 application at e8aa1b6 against the original 43b466f build. Same Chrome, hardware, Brotli server and Lighthouse presets as above. Three cold runs per profile because blocking time varied. Medians below. Both builds exclude the 32 untracked TripSplit screenshots.

| Profile | Performance | FCP | LCP | TBT | CLS | Transfer B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 34 | 3.76s | 7.20s | 8,051ms | .00068 | 1,238,490 |
| Desktop | 62 | 1.03s | 1.44s | 1,863ms | .00034 | 1,250,053 |

Mobile TBT ranged from 7,939 to 9,648ms. Desktop LCP was effectively flat. Neither profile requested OGL or the terminal chunk on initial navigation. Direct Three.js ownership of Silk's single plane keeps its original GLSL and removes the Fiber wrapper from the initial bundle. Main JS is 1,170,600 raw / 312,618 gzip bytes, down 95,624 gzip bytes. Main CSS is 63,618 / 13,455, up 819 gzip bytes.

One instrumented journey at each width showed 2 connected contexts at Home, 3 at Work and 5 after Expertise, retained on return. The detached probe was released. Card and Silk still submitted 7 calls / 10,518 triangles and 1 / 2 respectively in sampled frames. The first desktop Expertise visit included a 1,276ms long task. Deferral reduces startup work but can still interrupt that first visit. Profile that transition and the card environment separately before changing quality. These are simulated and local Chromium results. No field, Safari or physical phone measurements.

## Phase 02 Hero

Compared a84984d against 5e6adfb with the same three-run local Brotli protocol. Mobile medians were 7.15s LCP and 3,871ms TBT, desktop 1.40s and 878ms. Paint timing barely changed. These are simulated Chrome results, with no Safari or physical phone coverage.

The card created 3 programs instead of 8. The initial page still held 2 live contexts. Precomputing the fixed studio removed runtime PMREM generation. The trade-off was a main JS increase from 312,618 to 323,073 gzip bytes. Both 1024 × 1440 faces, the camera and mesh counts stayed fixed. The [studio generator](../../scripts/bake-card-studio.html) documents how to regenerate the neutral CubeUV data after changes to lights or Three.js. Revisit the retained mip range before using roughness below .21.

## Phase 03 Project Studio

Three cold Lighthouse runs per preset using the Phase 02 local Brotli protocol and lockfile. A fresh 46800c2 control measured mobile LCP 7.07s and TBT 3,868ms, desktop 1.38s and 873ms. Studio medians were 6.39s and 5,397ms on mobile, 1.17s and 1,254ms on desktop. Simulated blocking time regressed despite earlier paint. Profile the remaining long tasks before attributing their cost to a specific renderer. No physical phone or Safari coverage.

Deferring offscreen Studio finishes reduced simulated TBT from 6,289ms mobile and 1,663ms desktop in the first locked candidate. The Hero requested no project previews or videos. Home and Work each held two connected contexts, down from three at Work. Main JS and CSS are 316,237 and 12,282 gzip bytes. Case CSS is now loaded on its route, increasing that chunk from 839 to 2,761 gzip bytes.
