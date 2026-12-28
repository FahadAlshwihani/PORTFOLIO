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
