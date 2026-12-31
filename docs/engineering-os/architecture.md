# 3D architecture and material studies

## Preserve the physical identity

Inspect `HeroSection.jsx` and `components/ui/Lanyard/{Lanyard.jsx,heroFraming.js,cardGesture.js,paintPersonalBack.js}` together. This is direct Three.js with its own constraints. Keep the baseline commit, two-language stills, print layout and drag recording available for side-by-side comparison.

| Component | Baseline | Trial for Phase 02 |
| --- | --- | --- |
| Card | Portrait 1.6 × 2.25, thickness .018, bevel .007, corner setting .3. Matte physical faces, roughness .85, metalness 0, clearcoat 0, grain scale .06. White edge has clearcoat 1 and roughness capped at .35. | Keep color, dimensions and silhouette fixed. Compare .85 vs .76 roughness and a softer edge coat in separate takes. Judge glancing highlights and small printed text before any geometry change. |
| Strap | Dark `#1a1a1a`, .46 width multiplier, 72 curve samples, four width columns, repeating weave normal at .7, roughness .68, sheen 1. | Inspect weave shimmer and alignment at twist. Compare slightly less sheen before altering width, mesh or map resolution. Do not darken the strap into Silk. |
| Attachment | Graphite `#4d4f55`, metalness 1, roughness .28. Clamp, ring and eyelet are actual meshes. | Trial .36–.42 roughness on identical geometry for satin titanium response. Inspect gaps at maximum extension and oblique flip. Retain graphite if a brighter clip draws attention from the face. |
| Camera and rig | Perspective 24° FOV. Neutral tone mapping at exposure 1, sRGB output. White directional key 1.6 from upper left and fill .35. Eight bright panels baked via PMREM, including two narrow diagonal strips and a rear panel. | Lock framing and exposure. Widen one strip and lower its intensity for a broad edge highlight. Test subtle violet only in the rear reflection. Match portrait whites and name contrast before accepting. No moving camera in the hero. |

Face canvases are 1024 × 1440 at this aspect. Two RGBA8 base levels alone would occupy 11.25 MiB before mipmaps, CPU copies or environment targets. Canvas textures use sRGB and anisotropy capped at 8. Weave uses linear magnification and trilinear minification. Inspect edge aliasing at DPR 1 before touching filters. Antialiased transparent renderer, DPR bounded by device, tier, 1.5 below 768 or 2 otherwise and 2.2M pixels. Avoid new postprocessing, shadow maps, additional textures or increased density. The inactive foil path is still injected into the material. Profile compilation before considering a matte-only variant.

Four joints, two constraint iterations, clamped 1/30s outer delta, 1/960s high desktop or 1/720s other maximum substeps. Below 768 the update target is capped at 30Hz. Gravity 1, damping .65, elasticity .45, initial high-tier breeze .06. Edge resistance and release containment protect the frame. RAF stops when calm, hidden or offscreen. Mouse alone physically drags. A release under 450ms can flip with travel up to 6px mouse or 9px touch/pen. Preserve cancellation, focus outline, Enter/Space, touch pan and pinch. Reduced motion uses a static pose. Existing unmount disposes textures, geometry, materials, environment, listeners and renderer. Test remount, font/language repaint and context restoration under rapid navigation.

## One engineering exhibit

The current system already shares one antialiased, low-power renderer. `ExpertiseSurface` loads it within 160px. `expertiseRenderer` scissors four slots and schedules dirty, engaged or automatic scenes. `expertiseScenes` provides orthographic views, hemisphere fill, key, secondary and lavender rear light. `dioramaKit` batches rigid pieces with instancing and fits bounds across mechanical travel. `dioramaModels` contains the mechanisms. Preserve this separation and the 800,000 pixel ceiling with 1.45 desktop / 1.15 coarse caps. Context loss in the local test changed four ready slots to zero, made the diagrams visible, then restored four.

| Composition | What it teaches | Cost or ambiguity | Verdict |
| --- | --- | --- | --- |
| Exploded assembly | Screens and layers separate to expose relationships. Existing Web animation already demonstrates it. | A whole stack suggests every product needs each layer. Labels and occlusion get difficult on a phone. | Retain as the Web inspection pose. |
| Connected platform | A selected request can pass from a service to data and return. Strong for the backend module. | Permanent connectors can assert unsupported dependencies or make automation look compulsory. | Show only local, justified paths inside the selected example. |
| Workstation | Four independent modules share a desk, common light and HTML index. Inspect one while keeping all four names available. | Requires a selection to compare details. Four current cards can be easier to scan. Shared framing must survive touch widths. | Preferred trial. Keep the existing grid if comprehension or performance worsens. |

### Interaction contract

| Selection | Reusable motion | Explanation and evidence |
| --- | --- | --- |
| Web application | Separate the browser and interface layers | How different workspaces connect to one service. Link AARC. |
| Backend | Existing request/response timing and storage model | How API rules and permissions govern data. Link AARC without exposing private topology. |
| Infrastructure | Open smoked door and extract a chassis with rotating fans | Deploy and operate a service. Link AARC. This rack is illustrative. |
| Internal systems | Send one work item through the switch to one of two trays | Show routing a publishing or communication task. Link Shahm Law as its own example. |

Keep the four choices as real HTML buttons with pressed state, keyboard activation and readable headings. Keep the explanation and ordinary case link in HTML. The selected capability is content state. A renderer adapter translates it to target poses. Use refs and elapsed time for interpolation. Tell the visitor these are independent examples. The board’s dotted guides are alignment marks, not data paths. Preserve all four descriptions in a stacked fallback when script enhancement fails.

Try one orthographic scene with four separately posed groups and shared materials. Keep instancing within moving assemblies. Use current satin `#23252c`, graphite `#41444d`, rail `#9298a8` and lavender `#b19ddb`. Keep transparent glass to the rack and indicators to real state changes. Show one functional motion at a time. Start from existing fitted bounds, test full door swing, tray branches and corner tilt. On small screens prefer a single fitted active group over four unreadable models. Keep existing scissor rendering as the alternate if recomposition requires extra passes.

### Failure and resource policy

- Independent error boundaries and initialization guards for Silk, terminal, card, showcase and exhibit. If a context cannot be created, keep plain surfaces, the portrait with visible identity, static project preview, diagrams and ordinary navigation. No inactive flip affordance. Preserve SSR-independent static hosting and avoid global WebGL probes that retain contexts.
- Do not equate a lazy import with visibility gating. EndingScene renders its Suspense child on mount. Defer the heavy field by actual proximity in a measured follow-up. Compare eliminating the optional LiquidDrag context once the studio is tested. Keep hero and exhibit lifecycles separate.
- On loss, prevent default where recovery is supported, cancel work and expose fallback immediately. Rebuild resources once on restoration. Dispose buffers, targets, listeners and observers on unmount. Releasing one consumer must not dispose another's materials.
- Compare against [measured calls, triangles, buffers and timing](performance.md). Reject a purely cosmetic change that adds contexts, degrades input, clips, confuses the relationship or raises sustained device cost materially. Physical hardware review remains essential.
