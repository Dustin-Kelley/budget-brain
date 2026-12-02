# Research: Liquid Glass tab bar on the web

**Date:** 2026-12-02
**Question:** Can Budget Brain’s phone tab bar use Apple’s iOS 26 Liquid Glass look, including on an iPhone installed as a PWA?

**Decision:** Yes, as a CSS glass capsule with a sliding selection pill. No Liquid Glass library. No SVG refraction filter. iPhone Safari never bends the live page behind a panel, and the libraries that claim otherwise either frost the same way CSS does, distort the icons, or run WebGL on a screenshot.

## What “liquid” means on the web

Apple’s material has two layers:

1. **Frost.** A translucent fill, a small blur, extra color saturation, a bright top edge, and a hairline rim. This is ordinary CSS (`backdrop-filter: blur() saturate()`, inset shadows, a gradient).
2. **Lens.** Pixels behind the shape bend at the rim. On the web that bend is an SVG `feDisplacementMap`. It only paints when the filter is applied to the backdrop (`backdrop-filter: url(#…)`), and that path is Chromium-only.

WebKit bug [245510](https://bugs.webkit.org/show_bug.cgi?id=245510) has been open since September 2022. A June 2026 testcase still shows Safari and Firefox leaving the backdrop unbent while Chrome bends it. As of the 5 September 2026 comment, proposed WebKit patches were not assigned, and current WebKit trunk crash-loops the GPU process on that testcase. Every browser on an iPhone, including Chrome and an installed PWA, is WebKit. Shipping `backdrop-filter: url()` would do nothing useful on the phone we care about, and on a new enough WebKit it can take the GPU process down.

`CSS.supports('backdrop-filter', 'url(#x)')` returns true in Safari and Firefox anyway. Feature queries cannot detect this gap.

A second trap: if `url()` sits in the same `backdrop-filter` list as `blur()`, Firefox and Safari drop the **whole** declaration, blur included. The bar goes clear.

`filter: url(#…)` (no “backdrop”) does run in WebKit, but it bends the element’s own pixels, not the page behind it. That is the wrong tool for a tab bar: it would warp the icons and labels.

## Options

Figures for downloads and bundle size are from npm, GitHub, and Bundlephobia as compiled on 14 November 2026 in [Liquid Glass React libraries compared](https://liquidglassdesign.com/blog/liquid-glass-react-libraries), checked against the package pages in December 2026. Nothing below had a newer approach that paints a live-page lens in Safari.

| Option | What it does | iPhone Safari / installed PWA | Android Chrome | Cost | License / upkeep | Fit for this tab bar |
| --- | --- | --- | --- | --- | --- | --- |
| [`liquid-glass-react`](https://github.com/rdev/liquid-glass-react) 1.1.1 | SVG displacement on the backdrop, plus blur. Optional `mode="shader"` WebGL path. | Displacement does not show. README says Safari only partially supports it. Shader mode is documented as the least stable. | Full bend in default mode. | ~33 KB gzip. React 19 peer. Mouse-follow elasticity is extra work on a bar that does not need it. | MIT. Last release June 2025. Open layout bug: the component forces `translate(-50%, -50%)`. | The part that works on iPhone is the blur we can write in CSS. |
| [`@nkzw/liquid-glass`](https://www.npmjs.com/package/@nkzw/liquid-glass) | Fork of the above with styling fixes. | Same Safari limit. | Same. | Similar. React 18 peer. | MIT. Last release June 2025. | Same. |
| [`@specy/liquid-glass-react`](https://www.npmjs.com/package/@specy/liquid-glass-react) 1.0.2 | Three.js shader over a captured screenshot of the page. | WebGL runs, but the picture behind the glass is a still image until `updateScreenshot()`. | Same. | Unpacked JS is about 1.1 MB (about 6.5 MB with maps). Each instance is a WebGL context. Init is expensive. | MIT. Published June 2025. Low weekly downloads. | A scrolling finance app would show a stale page under the bar, and the GPU stays busy. Bad for battery. |
| [`@samasante/liquid-glass`](https://github.com/samasante/liquid-glass) 0.1.1 | Headless lens. `filter: url()` bends DOM the component owns, so Safari can refract that copy. Live page behind the box still needs `backdrop-filter: url()`, which is Chrome/Edge only. | Frost, tint, and edge light on a floating bar. Bend only if we hand it a copy of whatever is behind the bar, which is the whole scrolling page. | Live bend of the backdrop. | ~17 KB gzip. No runtime deps. React 18 peer. | MIT. Repo created 23 June 2026 and not touched after that. Author’s own browser notes say a wide dock should stay frost-only: one stretched lens blooms into an oval. | Right warning for a tab bar. Paying 17 KB to be told to use frost is not worth it. |
| CSS glass (chosen) | `blur(18px) saturate(1.7)`, translucent surface, top sheen, inset rim, outer shadow, selection pill that slides and squashes. | This is the layer Safari actually paints. Installed PWAs included. Needs the `-webkit-backdrop-filter` prefix for Safari before 18. | Same frost. We do not add a Chromium-only lens. | No dependency. Blur is limited to a 64px capsule, not the screen. No looping animation. | Ours. | Matches the phone we ship to, keeps labels sharp, and stays inside the monochrome theme. |

## Why the Chromium lens was left out

A cheap progressive enhancement would be a second layer, only in Chromium, with `backdrop-filter: url(#edge)` and no blur on that layer. We skipped it:

- `feImage` displacement maps render blank inside a backdrop filter, even in Chromium ([vantezzen’s notes](https://vantezzen.io/blog/liquid-glass)). The usual edge map never shows up.
- `feTurbulence` does show up, and it looks like noise, not a lens.
- A single map stretched across a wide pill blooms.
- The filter runs again on every scroll frame. The tab bar is on screen the whole time.
- WebKit trunk crash-loops if it is given this declaration. A bad browser check would put that on iPhone. Omitting the declaration is the safe call.

So Android Chrome gets the same frosted capsule as iPhone. That is the look both can share.

## How the bar behaves

- Floating pill, 12px from the screen edges, plus the home-indicator inset. It is not a full-bleed strip.
- On Budget and Transactions the bar shortens so the add button sits on the same row, with a gap. Other pages use the full width. The add button stays 56px and is not covered.
- The selected tab is a pill that slides. For about 180ms it stretches and squashes, then settles. `prefers-reduced-motion` turns the slide and the squash off.
- Each tab is at least 44×44px. The bar is a `nav` named Primary. The current page is `aria-current="page"`. It is not a `tablist`: these controls navigate, they don’t switch in-page panels. Keyboard focus uses a 2px text-color ring. iOS tap highlight is turned off so the flash is not blue.
- Fill stays high (about 88% surface in light, 84% in dark) so gray labels stay readable when a dark card scrolls underneath. Green and red stay reserved for budget status. No blue accent.
- `prefers-reduced-transparency: reduce`, or a browser with no `backdrop-filter`, gets a solid surface, a hairline, and a flat selection pill. The blur is not required for the labels to be readable.
- Drawers still hide the bar. Desktop header tabs and the sidebar are unchanged.

## iOS caveats we designed around

- Do not put `transform`, `filter`, or `will-change` on the element that blurs. Safari can drop the backdrop. A transformed *child* of that element is worse: WebKit paints it as a black disc. The blur sits on the bar’s `::before` layer. The sliding pill is a sibling of that layer, and it is the only thing that transforms.
- Do not put `overflow: hidden` on an ancestor of the bar. The app shell does not.
- The blurred element needs a non-zero background. A fully clear fill is ignored on some iOS versions.
- `viewport-fit: cover` is already set, so `safe-area-inset-bottom` is real in the installed PWA.
- Blur radius stays at 18px. Larger blurs cost more during scroll and turn the bar into gray fog. Saturation is what keeps color from the page (a green or red amount, a card) visible under the glass.
- There is no infinite sheen animation. The only motion is the selection pill, and it runs once per tab change.
