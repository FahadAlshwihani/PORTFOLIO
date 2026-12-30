# FYAA professional upgrade

## Baseline and scope

The site is a React 19 / React Router 7 client SPA built with CRA and CRACO. Apache's existing fallback serves the app shell for client routes. `i18next` owns language and persistence, the app sets document direction, and the bundled Thmanyah faces already serve Arabic and English. No font files or dependencies were added.

The Lanyard uses Three.js directly, Silk uses React Three Fiber, the menu uses GSAP, Contact uses OGL, and LiquidDrag uses its own WebGL2 renderer. The existing observer pools and shared frame scheduler are left intact. Project metadata, media, selection storage, and previous/next navigation remain in their existing systems.

Baseline: 24 passing tests. Gzipped production main JS: 445.53 kB; main CSS: 13.55 kB. These are build sizes, not runtime timing measurements.

## Reviewing locally

Stay on `feature/portfolio-professional-upgrade`. Reuse the existing development server if one is running. Otherwise run `npm start` and open the URL it prints. Run `npm test -- --watchAll=false --runInBand` and `npm run build` separately from development-server work where possible.

- Check the Hero statement and availability, then run `certifications` from the palette to see the AWS badge, dates and links. Availability is configured in `src/app/professionalProfile.js`.
- Use the header prompt or Ctrl/Cmd+K to open the palette. Search by command, alias, or translated label. Escape dismisses it. Commands share the existing résumé, profile links, routes, and language state.
- Open `/projects?project=aarc` and expand the engineering case study. The canonical case page is `/projects/aarc`, with the existing walkthrough, architecture, technologies and links. The optional notes use a keyed content model in `engineeringStudies.js` and the locale files.
- Try an unknown path for the terminal 404. The app updates existing metadata tags; Apache still serves the SPA shell, so the client 404 UI is not an HTTP 404 and crawlers that do not execute JS receive the shared default metadata.

The repository has no published contact email, so the palette does not invent one. AARC deliberately omits unsupported outcomes, specific authentication mechanisms, and private infrastructure details. Credential URLs and dates are supplied by the portfolio owner; no external verification service is called from the app.

## Phase two

Baseline from `fd83573`: 28 tests; gzipped main JS 449.62 kB and CSS 14.46 kB. The fixed header now exposes one Menu trigger for the native command dialog. Home, Skills and the existing WhatsApp destination were added to the registry before removing the legacy GSAP menu and active-section observer. GSAP remains in use by Contact.

The Hero keeps the existing Three.js renderer, card faces, materials, solver and Silk background. A bounded card stage separates the canvas from the visible H1 and supporting text. Pointer type controls whether a gesture may grab the solver: mouse and pen may drag, touch may only tap. Movement, cancellation and long presses reject flips. Enter and Space activate the same face state. Reduced motion uses a direct orientation change. With no usable WebGL context the retained poster shows the front only.

Thmanyah remains the local Arabic system. Its existing display/sans/serif hierarchy and shaping were reviewed in Chromium. IBM Plex Sans Arabic would be a sensible neutral UI alternative and Readex Pro a more geometric one, but neither was installed or rendered side-by-side; there was no measured benefit to adding assets or changing the established metrics. Commands and credentials keep LTR isolation while Arabic Contact output uses the local content face instead of inherited monospace tracking.

Dorina Pro now uses the same optional engineering disclosure as AARC. It documents the already-described browser-only competition logic, derived standings and local persistence, without new metrics. The canonical project routes, sitemap entries and Apache SPA fallback are unchanged. Unknown application routes still display the client terminal 404 without changing the HTTP status of the shared shell.

## Phase three

The Phase Two canvas was physically bounded by the upper card stage. Three.js could move the card past that stage, but the framebuffer could not draw it there, regardless of stacking order. The single existing Lanyard canvas now covers the whole Hero. An independent layout row reserves the resting card's size and the camera projects the card to that position. The existing Silk background stays behind the text, the card composites above the text, and the header and native modal remain above the card. The scene layer is pointer-transparent; the Hero delegates pointer input only when a ray hits the card. The keyboard focus ring follows the projected card, not the canvas.

Mouse dragging uses soft edge resistance and release damping. Touch and pen tap without capture and preserve vertical pan and pinch zoom. Movement, cancellation, and a completed drag do not flip. Enter and Space keep working; reduced motion skips physical dragging and animated flipping. Tests cover pointer-type policy and framing bounds. The palette keeps its native dialog, adds a 44 px close control on touch and narrow layouts, keeps right-aligned Arabic descriptions opposite isolated command identifiers, and lets the list scroll independently of its controls.

Chromium viewport checks covered the requested desktop and phone sizes, tablet portrait and landscape, and short phone landscape in both languages. Downward and sideways mouse drags and both card faces were visually inspected. Keyboard selection brought the final palette command fully into view; Escape returned focus and unlocked the page. These were viewport checks, not physical-device or native virtual-keyboard tests.

Fresh browser measurements versus Phase Two: at 1280 × 720 the canvas grew from 439 to 720 CSS px tall (555,335 to 910,800 backing pixels). At 390 × 844 it grew from 456 to 844 CSS px tall (171,000 to 316,500 backing pixels). The measured ultrawide canvas remained below 2.2 million backing pixels. Backing size is a workload proxy, not a GPU timing measurement. The existing visibility, idle scheduling and motion preferences still apply; there is no second Lanyard renderer or additional render loop.

Validation: 35 automated tests passed across 10 suites; the production build succeeded. Gzipped main JS is 447.19 kB (+1.17 kB versus the reported Phase Two build); main CSS is 13.21 kB (+0.30 kB). The build reports stale browser compatibility data; no dependencies changed.

## Phase five

- **About and capabilities:** The profile now links to the Flint Consulting experience, AARC, the existing AWS credential, and the configured GitHub profile. Skills replaces moving logo rows and the duplicate About stack list with four delivery capabilities. The sources are the existing Flint Consulting entry and the AARC and Dorina Pro project records. No standalone Services section or quantified experience claims were added.
- **Evidence and credibility:** Existing engineering disclosures now lead with the problem and solution. AARC retains its public logical architecture and walkthrough; Dorina Pro describes browser-local storage and points to its existing project media. Status comes from the project records, not from public URLs. The existing credential badge, issue and expiry dates, and Credly URLs are unchanged.
- **Terminal and discoverability:** Contact keeps its WhatsApp draft and adds a bilingual inquiry introduction. The palette copies public links only after selection and offers a selectable URL when permission is unavailable. Sharing uses the canonical public project origin, including when tested locally. The homepage has a localized client-and-career description; no new asset or external tracking request was added.

Review with `npm start`: check About, `/#skills`, `/projects/aarc`, `/projects/dorina-pro`, and `/#contact`. Search the Command Palette for `copy portfolio` and `start-project`. Check an unknown route separately: the client shows a localized 404 and applies noindex, but the Apache fallback serves the shared shell. A deployment-specific Phase Six option is to generate an allowlist from the same canonical project routes and serve a real 404 for unmatched routes; verify aliases and valid reloads in staging before changing Apache.

### Scope checklist

The original Muse recommendation document was not present in the repository or supplied with this request. The following checklist covers the twelve corresponding workstreams in the Phase Five brief, not an attributed Muse transcript.

| Workstream | Disposition |
| --- | --- |
| About narrative | Completed |
| Professional references | Completed |
| Evidence-led capabilities | Completed |
| AARC engineering study | Completed |
| Dorina Pro engineering study | Completed |
| Extra case studies | Intentionally skipped: no additional verified evidence gathered |
| Professional statistics | Intentionally skipped: qualitative evidence is more useful here |
| AWS credibility | Completed without duplicating the credential |
| Functional terminal copy actions | Completed in the palette; existing Contact actions retained |
| Project inquiry | Completed |
| Canonical sharing and discoverability | Completed for sharing and localized metadata; optional llms.txt and FAQ skipped |
| HTTP-level 404 | Deferred to Phase Six; client behavior preserved |

## Phase six — local release review

Baseline from a fresh production build on Phase Five HEAD: 428.72 kB main JS and 13.26 kB main CSS, gzip. Browser baseline at 390px: Capabilities started with 96px of padding; Projects measured full opacity at rest. The earlier dim transition was not reproduced as a stuck overlay. The known reveal gate and the existing black fade are distinct: the gate now activates at 6% on entry, retaining the exit hysteresis and the same LiquidDrag renderer. Capabilities starts at 56px on phones.

The capabilities grid replaces dormant marquee styles with two asymmetric desktop rows, a tablet grid and a phone stack. Its diagrams are inline SVG and conceptual, not project topology. About consolidates repetitive sidebar rows and keeps references and the actual credential together. Case studies distinguish challenge and solution from architecture; Contact emphasizes the existing inquiry without changing its address or draft. There are no new assets, fonts, dependencies, timers or WebGL contexts. The Experience layout and approved Hero were left unchanged. The bilingual skip link focuses the current route's main landmark without changing the URL.

Security review: the new links use existing route or public URL controls; new content is rendered as text, and no new clipboard action, external origin or unsafe HTML sink was introduced. The dependency audit reports 75 advisories (4 critical, 42 high, 18 moderate, 11 low). Critical entries are transitive: cross-spawn, proxy-addr, shell-quote and websocket-driver. Prioritize tracing build/dev-server reachability and replacing or updating the React Scripts toolchain on a separate branch. Direct React Router and i18next advisories also need patch-version review and browser regression testing. An advisory count is not proof of runtime exposure. No forced fixes were applied. The baseline emits about 12.1 MB of source maps; review disabling public publication or storing maps privately during deployment. This local refinement does not change production hosting.

### Original Muse recommendations

| # | Recommendation | Status |
| --- | --- | --- |
| 1 | Availability and response expectations | Partially completed — availability shown, no response promise |
| 2 | Outcome-oriented Hero identity | Completed |
| 3 | Intent-driven navigation | Completed |
| 4 | Copyable terminal actions | Completed |
| 5 | Ctrl/Cmd+K palette | Completed |
| 6 | Interactive Whoami narrative | Completed |
| 7 | Evidence-led project case studies | Completed for AARC and Dorina Pro |
| 8 | Arabic typography and RTL | Completed in the implementation; physical-device review outstanding |
| 9 | Engineering decision notes | Completed |
| 10 | llms.txt and shareable project URLs | Partially completed — canonical sharing; optional file skipped |
| 11 | Terminal 404 and concise FAQ | Partially completed — client fallback; FAQ skipped |
| 12 | Truthful professional statistics | Intentionally skipped — qualitative evidence instead |

Before production: test direct reloads of every sitemap route in staging, plus the legacy project query alias, an invalid slug, and an arbitrary unknown route. Confirm canonical and social metadata and the server response separately; the current Apache shell fallback can return 200 even when the SPA correctly renders its 404. Use a staged allowlist or server-rendered not-found response only after route compatibility is proven. Review the advisory paths and source-map publishing policy before approving release. Physical-device checklist: iPhone/iPad Safari and Android touch scrolling over the card, tap versus drag, hybrid input, palette keyboard and orientation, and representative GPU frame times.

Final production build: 429.36 kB gzipped main JS (+645 B), 13.50 kB main CSS (+240 B); 42 tests across 13 suites passed. No Lighthouse or GPU timing is claimed.

Chromium geometry checks found no document overflow across all 13 requested sizes plus 667 × 375, in both languages. Representative views were visually inspected, not every screen at every size. Local checks covered the AARC query alias and reload/canonical, both case-study routes, Arabic client 404/noindex, keyboard card flip, palette last command and Escape/focus restoration, skip navigation, and the WhatsApp draft link without sending. Full-page image/recording coverage, fresh hardware drag tests, browser clipboard failure, résumé download and native mobile interactions were not completed in this pass. See the existing local review instructions above.

## Phase Seven — Contact and Arabic release review

Contact now has one terminal panel with immediately available actions, rather than an independent WhatsApp CTA plus a delayed duplicate. The project draft and verified WhatsApp destination are unchanged. LinkedIn is the recruitment and professional collaboration path; résumé and GitHub remain accessible. The WhatsApp palette command scrolls to the contact action. The repository contains no approved public email, so none is exposed. Removing the typing sequence also removes its hidden duplicate transcript that reserved mobile space.

The Arabic pass removes decorative elongation and rewrites representative UI, profile, capabilities, and study labels in a more natural register. The approved Hero copy and project facts are unchanged. The business capability now uses Shahm Law as evidence for publishing, service queues, and messaging workflows documented in the project record.

`npm audit --omit=dev` still reports 75 advisories: 11 low, 18 moderate, 42 high, and 4 critical. npm's install categories are not the deployment boundary: `react-scripts` is listed under dependencies, but its Node processes are build/preview tooling for the Apache static deployment. `npm ls` traced cross-spawn through CRACO, ESLint and the Node build/dev stack; shell-quote through react-dev-utils and launch-editor; proxy-addr through Express in webpack-dev-server; and websocket-driver through SockJS in webpack-dev-server. These paths do not establish a reachable production browser or Apache vulnerability; they remain relevant to local tooling, CI and any exposed development server. Keep preview tooling private. In contrast, the installed i18next 26.3.3 and React Router DOM 7.9.4 are used by browser code; review compatible candidates i18next 26.3.4+ and React Router 7.11.1+ against the current advisory set and rerun localized routing and rendering tests. The scanner's proposed React Scripts 0.0.0 replacement is not a compatible fix. No versions or lockfile were changed.

Apache fallback remains unchanged: valid deep links and unknown paths can receive the same 200 shell, then the client renders a 404 and sets noindex for the unknown route. Verify real status in staging before changing routing. Keep production source maps off the public artifact or publish them to private monitoring storage after approval; this pass does not alter deployment or map policy.

First hands-on review: open an Arabic and English homepage; drag across all three Hero links and confirm release does not navigate; flip with mouse, touch and keyboard; scroll over the card on a phone and tablet; open the palette, press Escape, and check focus return; enter `start-project` and `whatsapp`; inspect the draft without sending; try LinkedIn and download the résumé; open the AARC and Dorina Pro routes; repeat with reduced motion. Treat local review readiness separately from production approval.

Validation: 44 tests across 14 suites and a successful production build. Main gzip size versus Phase Six: 397.39 kB JS (−31.98 kB) and 12.06 kB CSS (−1.44 kB). Chromium checked nine layouts per language with no horizontal overflow. At 390 × 844 the unified terminal measured 489 px tall in Arabic and 516 px in English. Verified keyboard palette routing and focus to WhatsApp, the draft URL, an actual résumé download, and mouse drag/release across the Hero links without navigation. No message was sent. Full-page capture suppressed portions of viewport-triggered content, so viewport captures are the visual evidence. Lighthouse, GPU timings, fresh reduced-motion and physical-device checks are still outstanding.
## Phase Eight — final acceptance

The Phase Seven WhatsApp difference was persistent CSS (a special border and offset shadow), not screenshot timing. All Contact actions now share icon dimensions and resting, hover, active, and focus rules. Draft behavior is unchanged but is no longer implementation copy. The footer uses a translucent dark surface with lighter text.

The two browser-runtime packages were updated within their existing major versions: i18next 26.3.3 → 26.3.4 and React Router DOM 7.9.4 → 7.14.2. The lockfile delta is scoped. Re-audit: 74 entries (4 critical, 42 high, 17 moderate, 11 low); i18next no longer appears as a direct finding, but the re-audit still includes Router through 7.14.2. Do not treat this as a complete Router fix. The critical Node tooling paths documented above remain. No forced fixes or deployment changes were made. The app ships a static SPA; staging must separately validate Apache response codes and public source-map policy. Dev-server advisories matter if the preview is exposed, but do not by themselves establish browser or Apache reachability.

### Original Muse checklist closure

| # | Original recommendation | Status | Source and evidence | Remaining / acceptance |
| --- | --- | --- | --- | --- |
| 1 | Availability indicator and response expectations | Partial | HeroSection, professionalProfile; localized availability in Hero | Accepted without response promise |
| 2 | Outcome-oriented Hero identity | Completed | HeroSection and locale files; semantic identity remains in the DOM | Accept |
| 3 | Intent-driven navigation | Completed | HeroSection, commandRegistry, HeroSection.test | Accept; physical-device review |
| 4 | Copyable functional terminal actions | Completed | CommandPalette, publicClipboard.test | Accept; browser-denial smoke check pending |
| 5 | Ctrl/Cmd+K Command Palette | Completed | CommandShell and CommandShell.test | Accept; native mobile keyboard pending |
| 6 | Interactive Whoami narrative | Completed | About and Capabilities.test verify link destinations | Accept |
| 7 | Problem-to-solution project case studies with evidence | Completed | EngineeringStudy and its tests, AARC and Dorina Pro records | Accept |
| 8 | High-quality Arabic typography and RTL | Completed | Arabic locale, typography tokens, responsive visual checks | Accept for local review; physical Safari pending |
| 9 | Engineering decision notes | Completed | engineeringStudies and engineering locale entries | Accept |
| 10 | llms.txt and shareable project URLs | Partial | ProjectCasePage builds canonical public links; sitemap and robots retained | Accept canonical sharing; optional file deferred |
| 11 | Terminal 404 and concise FAQ | Partial | NotFound, PageMetadata, public/.htaccess | Client UI accepted; FAQ intentionally omitted; staging HTTP status pending |
| 12 | Truthful professional statistics | Intentionally Deferred | About and Skills use qualitative evidence | Accepted without fabricated metrics |

Release decision: NO-GO for deployment until the remaining browser Router advisory is dispositioned against actual usage, staging route/status and source-map policy are verified, and Fahad completes the physical-device acceptance checks. Local review is appropriate.

Final validation: 44 tests in 14 suites passed, and the production build succeeded. Main JS 398.70 kB gzip (+1.31 kB versus Phase Seven); CSS 12.11 kB (+53 B). Chromium checked five sizes per language with matching resting borders and no horizontal overflow; keyboard palette routing focused the WhatsApp link, résumé download succeeded, and keyboard flip changed the card state. Mobile and desktop Contact captures are the visual evidence. Complete reveal-aware full-page exports, Lighthouse, GPU/scroll profiling, fresh pointer drag and reduced-motion checks, and physical/staging checks are not signed off.
## Phase Nine — recruiter-first review

The Hero now links to About, Projects and Experience, and availability is career-focused. Removed the project intake card, freelance command aliases, recruitment-as-sales language, and WhatsApp prefill in both locales. The old inquiry command was a palette shortcut to the existing Contact anchor, not a public route. Contact, résumé and professional links remain; project case-study descriptions were not rewritten as marketing copy.

See [the bilingual biography comparison](phase-nine-biography.md) for the exact versions recovered from pre-upgrade history, Phase Eight and the revised four-paragraph version. The Flint Consulting and project records substantiate API architecture, permissions, Linux production work and backups; Windows Server appears only in the skills inventory, so production ownership and recovery were not claimed. The AWS credential remains intact. About allocates more width to the biography, with the existing responsive layout and credential.

Motion remains on Reveal's shared IntersectionObserver pool and CSS presets. Contact previously subscribed once without a visual preset. Capabilities used a once-only stagger. Both now use the section preset and the existing exit-hysteresis option: 0.9s ease fade and translation, no blur or nested stagger. Focus within keeps controls visible; the existing reduced-motion override stays in effect. About and its credential continue as one composition, while Experience items, Projects and case-study groups keep their existing reveals.

Muse closure: career availability still carries no response-time promise (1 Partial); Hero positioning, navigation and Whoami remain Completed (2, 3, 6); Arabic/RTL remains Completed in implementation, with device acceptance pending (8). Other Phase Eight entries and the production NO-GO carry forward. No dependency, hosting, source-map, or 404 policy changes.

Validation: 44 tests passed; production build 398.50 kB JS and 12.07 kB CSS gzip (−201 B / −36 B versus Phase Eight). Chromium desktop English and phone Arabic were inspected. Native keyboard scrolling reached Contact and toggled both section observers off on exit; a complete repeat-cycle timing and reduced-motion matrix was not verified. Full-page captures are not signed off. Lighthouse, profiling, staging, outstanding dependency advisories and physical-device regression acceptance remain open.

## Phase Ten — design system and recruiter quick access

The Hero previously owned the raised offset shadow and pixel arrow, while Contact used a flatter hover style and Expertise used conventional evidence links. `src/components/ui/PixelAction` now shares the Hero-style surface, offset shadow, press motion, focus outline and directional pixel arrow. Native links retain their semantics. Section styles still own layout and padding. Dark Glass is a separate translucent informational surface for the Expertise cards, without backdrop blur; Terminal remains the enclosing solid Contact surface. The Command Palette, Experience and project showcase retain their own approved compositions.

- **Hero:** Quick Access now lists Experience, Projects and Résumé in that order. The first two use the current section navigation, and the third downloads the same PDF as Contact and the Command Palette. About remains in the palette. The career availability copy, Silk, lanyard and card implementation are unchanged.
- **About:** The four Phase Nine paragraphs and AWS verification remain unchanged. The sidebar adds readable static tags grouped by backend (Python, Django, Django REST Framework), frontend (React, JavaScript), databases (PostgreSQL, MySQL), and infrastructure and tools (Linux, Nginx, Gunicorn, Docker, Git). Commit `267e194` records the prior portfolio stack; the existing skills inventory documents Git, and the biography, Flint role and AARC study substantiate the other choices. AWS remains under certification; Redis was not restored without evidence.
- **Expertise and Contact:** The asymmetric grid, SVGs and evidence destinations remain. Only the related project links use Pixel 3D. Contact uses the same interaction on all four actions. WhatsApp still opens the existing canonical conversation URL with no prefill; no message was sent.

### Projects UX review

The showcase already gives visitors an identifiable overview through a project name, image, summary, slide position, and Explore link. On desktop and the Arabic phone-width view, AARC media and title remained readable. AARC loaded on its dedicated route, survived reload, and Browser Back and Forward returned to the showcase and study respectively. This is routed navigation, not a modal. Route code sets focus on the project heading; the browser history check did not independently audit all focus transitions or every project.

Role and primary technologies are available on the detail route rather than at the overview level. There, metadata, real walkthroughs and links provide evidence, and AARC and Dorina Pro provide additional structured engineering studies. A short role/stack line in the showcase is a possible follow-up only if recruiter review confirms the extra density is worthwhile. No changes were made to Projects, Experience, routes, media or confidential link handling.

### Validation and release status

44 tests passed in 14 suites. The production build succeeded with the existing browser-data warnings: main JavaScript **398.85 kB gzip (+352 B)**, main CSS **12.21 kB gzip (+136 B)** versus Phase Nine. No dependency, asset, WebGL context or render loop was added. Bundle deltas are not runtime measurements.

Chromium checks covered English desktop and Arabic phone-width layouts, résumé download via Enter, four identical resting Contact shadows, AARC direct loading/reload/Back/Forward and two settled Expertise entry/exit cycles (approximately 1 and below .02 opacity). Existing Reveal and reduced-motion tests passed. Phone-width viewport resizing is not physical-device or mobile-input emulation. Representative section screenshots were captured; complete reveal-aware full-page exports, a physical drag/gesture retest, and fresh Lighthouse/GPU profiling were not completed.

Production remains **NO-GO** pending the previous dependency security review, staging route/HTTP 404 and source-map policy, performance profiling and physical-device acceptance. No advisories were remediated and no infrastructure was changed. For local review, use the existing server at `http://localhost:3000`; if it is stopped, start a single server with `npm start`.

## Phase Eleven — engineering miniatures and Arabic display typography

### Renderer audit and implementation

The project uses Three.js 0.184.0, React Three Fiber 9.6.1 and OGL 1.0.11; Drei is not installed. The approved lanyard manages its own Three.js renderer, generated/loaded textures, responsive DPR and physics. Silk uses R3F with visibility-driven frame scheduling; Contact's FaultyTerminal uses OGL; LiquidDrag manages a separate WebGL2 shader and fallback. Reveal remains the CSS/observer system and applies only at its existing level. None of those renderers was changed.

`ExpertiseSurface` waits until the grid is within 160px of the viewport before importing `expertiseRenderer`. It adds one context, not four. One transparent grid-local canvas uses scissor regions derived from each reserved card slot. Because the cards and canvas share the Reveal transform, they move together. Slot intersection gates draw work; tab visibility suspends scheduling; resize refreshes measurements and DPR (1.45 desktop, 1.15 coarse, 800,000 framebuffer pixel ceiling). No resize/layout reads run in steady-state frames. Mesh batches reuse two geometries and five materials. No textures, real-time shadows, bloom, or additional libraries. The original SVGs cover loading and unavailability, including context loss. Cleanup cancels RAF, detaches observers/listeners, disposes resources and releases the context.

| Miniature | Resting structure | Animated behavior |
| --- | --- | --- |
| Web application | Browser chrome, overlay interface, secondary panel | Layer separation, packet movement and pointer tilt |
| Backend | Clients, API gateway, layered database | Request/response packets and gateway activity |
| Infrastructure | Four rack units, vents, status indicators, lateral nodes | Chased status lights and packet transmission |
| Automation | Input, branching decision, two checked output nodes | Progress packets and sequential completion indicators |

Desktop movement interpolates toward the pointer and back to rest. Coarse input automatically animates only visible slots; a mouse can take over on a hybrid device. No pointer capture or scroll overrides. Reduced motion renders static compositions on demand. The Bento layout, card content, and evidence links remain.

### Arabic presentation

`ArabicDisplay` contains explicit U+0640 display variants (e.g. مجالات خبرتي → مجـالات خبـرتي; وصول سريع → وصـول سريـع; خلّنا نتواصل → خلّنــا نتواصـل). Selected body components opt into exact-word variants rather than text-wide justification. Names, technologies, dates, project titles and identifiers remain canonical. The visible text is selectable and carries the display elongation when copied; the offscreen canonical copy is excluded from selection and is the only variant read by assistive technology. Command search already removes Tatweel in normalization. Locale files, SEO and route strings are unchanged.

### Verification

- 50 tests passed in 17 suites, including lazy mount and disposal, motion/visibility gates, static fallback markup, canonical Arabic labels and matching, and existing project evidence links.
- Production build succeeded. Main JS is **403.95 kB gzip** (+5.11 kB versus Phase Ten), CSS **12.31 kB gzip** (+103 B), and the new lazy scene chunk is **4.10 kB gzip**. Scene creation and renderer setup remain deferred; initial JS did increase, so this is not a zero-cost bundle change. The existing outdated browser-data notices remain.
- The local Chromium desktop drew four scenes on one canvas, at 63 draw calls for the sampled settled four-slot frame. Per-hover counters grew for all four miniatures (web 2→8, backend 12→18, deployment 22→28, workflow 31→35). After navigating offscreen no slots remained active; returning drew all four again. Before approaching Expertise, the canvas had not drawn. Phone-width Arabic layout showed only the two visible slots active with no horizontal overflow. Inspected Arabic Contact and Expertise and corrected a Hero selector that initially conflicted with the display spans.
- Browser artifacts include desktop resting and individual hover frames, Arabic mobile Hero/Expertise and representative Arabic section captures. These are screenshots and counter samples, not a frame-time trace. No physical touch or Safari test, hidden-tab browser trace, forced real context loss, browser reduced-motion emulation, coarse-input browser cycle recording, Lighthouse run, or fresh GPU/main-thread profile was completed. Production acceptance remains open on those items and the Phase Ten blockers.

Phase 11.1 supersedes the original model geometry, camera framing and interaction cycles. See [Engineering Dioramas](phase-eleven-dioramas.md) for the model details, clipping analysis, review lab and validation. The original grid, fallback diagrams, bilingual content and Tatweel are unchanged.

## Phase Twelve — living identity avatar

Added a centered bilingual Home control with a demand-rendered facial rig sourced from the owner's original Bitmoji. See [the Phase Twelve report](phase-twelve-living-avatar.md) for inventory, architecture, visual limits, bundle data and local review instructions. The existing release blockers remain open, including owner verification of public Bitmoji usage rights.

Phase 12.1 refines visible pitch/yaw, registers the original round mouth interior, adds calm inactivity and wake-up stages, and responds to meaningful interactions using geometry only. See the [Phase 12.1 notes](phase-twelve-living-avatar.md#phase-121--expressive-motion-and-personality) for measured results, recordings and open verification.

Phase 12.2 removes whole-head compression and the smile from the neutral texture, introduces distinct coordinated expressions, and keeps sleeping relaxed until the waking transition completes. See the [Phase 12.2 visual review](phase-twelve-living-avatar.md#phase-122--stable-head-and-independent-expressions) for measurements, browser evidence, and pending physical-device acceptance.

Phase 12.3 retains the rigid 2.5D head and polishes rim/jaw coordination, expression timing, and local header contrast. See the [final local visual review](phase-twelve-living-avatar.md#phase-123--final-facial-and-composition-polish). It is ready for owner visual acceptance; production gates remain open.

Phase 12.3.2 replaces the detached lip patch with [registered original lower-face textures](phase-twelve-living-avatar.md#phase-1232--original-mouth-fidelity). The avatar behavior, header, and Phase 11.1 dioramas are unchanged. Owner visual review and all production release gates remain open.

Phase 13 shares the Experience foreground motion across editorial content and refines the existing diorama presentation. See [the motion and Expertise report](phase-thirteen-motion.md) for the reference audit, exclusions, and visual checks.

Phase 14 normalizes the project display, brings its full canvas and controls into the Experience reveal, and polishes the existing exhibits. See [the Phase 14 report](phase-fourteen-visual-review.md) for the presentation measurements, Muse matrix and remaining acceptance gates.
