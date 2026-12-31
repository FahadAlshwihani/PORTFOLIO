# Baseline audit

## Chain of evidence

- Existing clone, [FahadAlshwihani/PORTFOLIO](https://github.com/FahadAlshwihani/PORTFOLIO), identified from the fetch and push remote. Git fetch and a remote-head listing found exactly two heads before branch creation. Local `main` tracked `origin/main`. Both it and `origin/feature/portfolio-professional-upgrade` resolved to `43b466f25edc7076208f6660a93c01e792fe2639`, with no tree differences. This is the latest common release baseline. No separate approval record or deployed Git revision was found.
- Phase 14’s presentation alignment, automation model and touch capture fix precede review commit `7918442`, then the Router patch and static verifier in `43b466f`. Use these and the running code over older README descriptions of a folder, modal, marquee and typed hero. See [prior review](../phase-fourteen-visual-review.md), [professional upgrade](../professional-upgrade.md), [biography](../phase-nine-biography.md), [motion](../phase-thirteen-motion.md), [dioramas](../phase-eleven-dioramas.md) and [avatar](../phase-twelve-living-avatar.md). No applicable AGENTS.md was present on this checkout.
- No tracked changes. There were 32 untracked PNGs under the TripSplit media folder. Webpack's recursive `projectMedia.js` includes matching files regardless of Git status. A normal build in that directory would measure additional material. Left it intact. Exported the tracked index separately using `git checkout-index --all --prefix=<empty-directory>/` before adding the studies. All nine LFS videos materialized. The research server runs from that snapshot, so later branch edits need a working-tree server for live reload.
- Created the local feature branch at that SHA. Workstation HTTPS push authentication failed. Created the GitHub branch at the same SHA using the connected GitHub app, fetched it and set upstream. No credentials copied or changed. No merge to main, public deployment or contact action.
- Windows, Git 2.49.0.windows.1, Git LFS 3.6.1, Node 22.18.0, npm 10.9.3. No root engines pin or required private environment file. README says Node 18+, but the locked Router requires Node 20+. Lockfile v3. Used `npm ci --legacy-peer-deps --no-audit --no-fund` for the tracked export. No lock edits or upgrades. `npm start` with `HOST=127.0.0.1`, `PORT=3000` and `BROWSER=none` compiled and served HTTP 200.
- Resolved React/DOM 19.2.0, Router DOM 7.18.8, react-scripts 5.0.1, CRACO 7.1.0, Three 0.184.0, Fiber 9.6.1, OGL 1.0.11, GSAP 3.13.0, i18next 26.3.4, react-i18next 17.0.8 and simple-icons 16.26.0. No direct Drei or Rapier. The historical CRACO warning filter is not evidence of active Drei. GSAP occurs in TextType, outside the current homepage path. Preserve CRA, Jest mappings, BrowserRouter, static files and `public/.htaccess`.

## Production comparison

[Production](https://fyaa.io/) returned 200 on the homepage and ten direct English case URLs in a fresh Chrome session. Compared with the clean build, the H1, list of H2s, canonical, main link labels, button count and whitespace-stripped text length agreed on each page. Checked the live hero, scroll progression, Work, Expertise and Contact visually. Production video requests were deliberately suppressed during the case comparison. No live media playback certification. The deployed shell names `main.bb5b3ba9.js` and `main.05526194.css` differ from the local `main.b70612c7.js` and `main.1e31e203.css`. Content agreement does not establish binary identity, patch status or the deployment SHA.

## Layout evidence

Fresh Chrome 159 contexts, DPR 1, English and Arabic browser locales, emulated touch at 390 and 768. Normal-motion viewport captures for the homepage, reduced-motion full-page readings for routes and supplementary home overview. Coordinates below are initial section tops in CSS pixels after fonts, rounded. Each pair is English / Arabic. These distances describe scrolling from the top. Quick Access and the menu also provide jumps.

| Viewport | Profile | Experience | Work | Expertise | Contact | Page height |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 390 × 844 | 895 / 913 | 2892 / 2714 | 4996 / 4507 | 5840 / 5351 | 7640 / 6998 | 8430 / 7762 |
| 768 × 1024 | 1024 / 1024 | 2225 / 2079 | 4200 / 3743 | 5224 / 4767 | 6251 / 5720 | 6872 / 6343 |
| 1024 × 768 | 768 / 768 | 2076 / 2005 | 4172 / 3850 | 4940 / 4618 | 6109 / 5713 | 6795 / 6400 |
| 1440 × 900 | 900 / 900 | 2155 / 2002 | 4034 / 3684 | 4934 / 4584 | 6144 / 5773 | 6881 / 6511 |

88/88 home and case samples matched viewport width, expected language and canonical URL. All 80 case samples had two pagination links. No missing `noopener` on new-tab anchors in the sweep, no page exceptions in this WebGL-enabled matrix. This checks document geometry, not all internal clipping or all assistive technology. Full-height screenshots can miss sticky states or offscreen scenes. Prefer the individual viewport frames. Early Experience frames intentionally include incomplete reveals. Use settled frames for typography review.

## Preserve, refine, investigate

| Area | Evidence | Recommendation |
| --- | --- | --- |
| Identity and Silk | Localized role and portrait share the printed face. The semantic name, positioning and scope statement are visually hidden HTML. The loading fallback is a portrait. A swing frame can temporarily take text out of view. | Keep the central card, original artwork and violet dissolve. Ensure a visible identity in the fallback and test one plain scope line. Never delay Quick Access for the card. |
| Header and palette | Centered avatar is a Home link, with a lazy 2D facial rig and static image. Language and Menu flank it. Menu opens a searchable native dialog with localized descriptions and LTR identifiers. Ctrl+K and Escape restored the card focus in the recording. | Keep avatar and shortcuts. Test plain links before search. Check `$LANG` plus destination abbreviation against the accessible name. Avoid adding a second overlay above the card. |
| Quick Access and phone navigation | Three links lead to Experience, Projects and PDF. At 390, availability falls below the first screen. No always-visible Contact destination. Fixed controls can pass over the timeline year while scrolling. | Keep all three links. Test a named Contact path and anchor clearance. See [navigation comparison](design-system.md#navigation). |
| Profile, Toolkit, AWS | Profile already contains the biography, evidence links, Core Technologies, specializations, location and certification. AWS Certified Cloud Practitioner, CLF-C02, issued 26 Dec 2026, expires 26 Dec 2029 as recorded. | Reuse the existing data and [credential destination](https://www.credly.com/badges/6fcb1d2a-1bcd-4651-af5c-09f3a75eb7de/public_url). No independent re-certification. Avoid duplicating tools, claims or badge. |
| Professional Journey | Timeline, organization marks, dated entries, role text and technology labels. Current role marker depends on localized date text. Last chip starts up to 1.25s after reveal. | Keep Flint Consulting, Emara Hail and Gloria Jean’s titles, dates and descriptions. Preserve chronological reading order. Bring text forward and test changing the marker to explicit content data. |
| Work | Stable title and summary slots, one visible title, image, count, real Explore link and two directional controls. Rich slide-specific ambient tint fills the section. | Keep imagery, color cues and layout stability. A visitor looking for an unlisted title cannot choose it from a visible list here. Compare an index before retiring distortion. |
| Cases | Real routes, native video, gallery controls, disclosure, metadata and private-repository labels. Small architecture labels use translucent white. | Preserve deep links and wraparound pagination. Improve secondary text contrast and RTL spacing. Keep technical details optional. |
| Expertise | Four existing procedural exhibits on one scissored surface. The first three point to AARC, the automation example to Shahm Law. On phones the four items form a long stack. | Preserve mechanisms, SVG alternatives and HTML evidence. A unified view must outperform the current at-a-glance comparison. |
| Closing scene | Static contact text and immediate links over a terminal panel, shared OGL field and footer. WhatsApp is first but receives a similar visual weight to the other three. | Retain WhatsApp draft and destinations, LinkedIn, résumé and GitHub. Give the primary action hierarchy. Reduce motion behind reading areas. No email or external services. |
| Cost and simplification | Hero, showcase and background systems use different schedulers. Legacy Hero CSS, old marquee files and unused token names coexist with current styles. | Trace actual imports and selectors before removal. Remove proven dead rules in focused changes only. Do not add a new motion engine. |

## Route-by-route review

Case pages lead with the title, summary and media, followed by available facts and narrative. All nine videos exposed metadata locally. These checks did not watch every video to completion. Use the original locale entries and project IDs as the contract.

| Canonical path | Evidence and design stress case |
| --- | --- |
| [AARC](https://fyaa.io/projects/aarc) | Four workspaces with one backend. Private code. Expanded engineering disclosure covers public component relationships and operating decisions. Strong lead example. |
| [Shahm Law](https://fyaa.io/projects/shahm-law) | Custom publishing and request workflows. Image-first exception with 15 thumbnail buttons and no video. Keep the selected image and accessible names. |
| [KneeGuide](https://fyaa.io/projects/kneeguide) | Rehabilitation progress. Shorter than the others, no equivalent detailed architecture or challenge list. Avoid inventing clinical results or padding sections. |
| [TripSplit](https://fyaa.io/projects/tripsplit) | Group membership, expenses and remaining budget. Video with no tracked gallery shots. Keep workstation additions out of releases pending review. |
| [Dorina Pro](https://fyaa.io/projects/dorina-pro) | League and knockout logic, browser storage. Second expanded engineering disclosure. Useful counterexample to a universal server diagram. |
| [Student Results](https://fyaa.io/projects/student-results) | Result lookup backed by Sheets. No bespoke backend implied. Avoid showing record data outside approved imagery. |
| [Terhal](https://fyaa.io/projects/terhal) | Bilingual tourism site. Long English parenthetical title tests responsive text and wrapping. |
| [OQOL](https://fyaa.io/projects/oqol) | WordPress editorial control. Long organization name tests index height and narrow CTA stability. |
| [CodeDuo](https://fyaa.io/projects/codeduo) | Corporate services and enquiry path. Keep service presentation distinct from an application backend. |
| [Wasla](https://fyaa.io/projects/social) | Bilingual self-hosted links. Preserve `social` despite the display name. Check wrap back to AARC. |

## Interaction and failure evidence

- Recorded real Chrome frames locally. English desktop drag engaged `grabbing`, release kept `aria-pressed=false`, Enter flipped and Space restored. Arabic emulated tap flipped. A vertical gesture over the card scrolled 260px without a second flip. Next opened Shahm Law in both recordings. No physical touch or pinch claim.
- In separate 1280 × 800 keyboard checks, title focus worked on entry. Browser Back restored the selected item and position. A `focusin` reached `#showcase-explore` but `document.activeElement` was BODY 1.8s later in both locales. Forward restored title focus. The case's own Back control retained link focus. Recheck browser history and scroll restoration before attributing the cause. Legacy `/projects?project=aarc` resolved to the canonical path. Unknown path received client-side noindex.
- **Blocking fallback failure.** An init script returning null for WebGL contexts produced a blank home. An independent run using Chrome `--disable-webgl` left zero root children after 3.2s in both languages. OGL threw while assigning a renderer on a null context from FaultyTerminal. The first probe also reported context creation failure. Check Silk independently when isolating these features. Direct English AARC and Arabic Shahm Law rendered under the flag. Guarding the card alone is insufficient.
- No production fix was attempted. The recorded issues precede the experiment. Reproduction, gates and test conditions continue in [risks](risks.md) and [performance](performance.md).

## Phase 00 verification

| Check | Result |
| --- | --- |
| `npm test -- --watchAll=false --runInBand` with CI enabled | 86 tests passed in 23 suites in the original checkout. The isolated export sits below a dot-prefixed parent and default discovery returned zero matches there. Adding `--testMatch=**/src/**/*.test.*` selected the same 23 suites, all 86 passed in the export too. |
| `npm run build` | Clean production build succeeded before and after adding the review directory. Asset manifest hash unchanged. No study filenames or board marker in the release. No package changes. |
| `node scripts/verify-release.cjs --browser` | Passed 11 static paths and 77 manifest entries. Chrome verified all ten cases in both languages, switching, legacy alias and three noindex paths, including both development labs. |
| Study harness | 40 layouts across five views, both languages and four widths. No reported page errors or horizontal document overflow. Tested ten studio selections per layout, gallery jump, sequence jump, four capability selections and ten distinct project destinations in each work direction. |
| Local media | Eight locale/width folders with 32 frames each. In each folder, use `hero-settled.jpg`, `settled-1.jpg` through `settled-4.jpg`, numbered section frames, `home-reduced.jpg`, the ten slug files and two expanded cases. Separate desktop EN and touch-emulated AR recordings decoded successfully at 13.63s and 9.96s. Review media stays outside Git. |

Existing warnings include stale Baseline mapping and Browserslist data, deprecated Webpack dev-server middleware hooks and package deprecations during installation. No automatic dependency updates. Passing tests do not cover the fallback or persistent-focus failures above.
