<p align="center">
  <img src="assets/banner.svg" alt="LinkedIn Banner Studio — Official-spec circular profile frames and seamless 1584x396 top cover banners" width="100%" />
</p>

<p align="center">
  <a href="https://0xdsousa.github.io/linkedin-banner-studio/"><img src="https://img.shields.io/badge/demo-Try%20It%20Live-0A66C2?style=flat-square&logo=githubpages&logoColor=white" alt="Try It Live on GitHub Pages" /></a>
  <img src="https://img.shields.io/badge/node-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/dependencies-0-0A66C2?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/rendering-HTML5%20Canvas-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5 Canvas" />
  <img src="https://img.shields.io/badge/license-MIT-1DB954?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <a href="#features">Features</a> &bull;
  <a href="#quick-start">Quick Start</a> &bull;
  <a href="#official-calibration">Official Calibration</a> &bull;
  <a href="#fonts">Fonts</a> &bull;
  <a href="#how-it-works">How It Works</a> &bull;
  <a href="#license">License</a>
</p>

---

**LinkedIn Banner Studio** is a zero-dependency, 100% local web app that replicates LinkedIn's official circular profile photo frames (`#OPENTOWORK` / `#HIRING`) with **custom hex colors and custom curved text**, plus a matching **`1584 × 396` top cover banner generator** with a live photo background eyedropper so your headshot and cover image flow seamlessly together.

> [!NOTE]
> **100% private & local.** All image cropping, pixel sampling, canvas rendering, and PNG/JPG exports happen entirely inside your browser — your photos and custom font files are never uploaded anywhere.
>
> This project is not affiliated with, endorsed by, or connected to LinkedIn.

<p align="center">
  <img src="assets/preview.png" alt="LinkedIn Banner Studio interface showing circular profile frame editor, live LinkedIn profile header preview, font selector, and color controls" width="96%" />
</p>

```mermaid
flowchart LR
    A["Headshot Photo<br/>(Upload / Drop / Paste)"] --> B["Interactive Pan & Zoom<br/>(1:1 Square Buffer)"]
    B --> C["Circular Frame Renderer<br/>(Dual Linear Fade + Curved Text)"]
    B --> D["Photo BG Eyedropper<br/>& Auto-Match Sampler"]
    C --> E["LinkedIn Avatar<br/>800×800 PNG / JPG"]
    D --> F["Top Cover Banner<br/>1584×396 PNG / JPG"]
```

## Quick Start

### Option A: Use it live in your browser (no install)

Open **[https://0xdsousa.github.io/linkedin-banner-studio/](https://0xdsousa.github.io/linkedin-banner-studio/)** — runs 100% client-side in your browser; your photos and fonts never leave your device.

### Option B: Run locally

Requires **Node.js 18+** — zero `npm install` needed.

```bash
git clone https://github.com/0xDSousa/linkedin-banner-studio.git
cd linkedin-banner-studio
npm start
```

Open **http://127.0.0.1:3000** in your browser.

- Custom port or host: `PORT=4000 npm start` (automatically falls back to the next open port if `3000` is in use).

## Features

### Circular Profile Photo Frame
- **Calibrated to Official LinkedIn Overlays**: Matches LinkedIn's official `800×800` `#OPENTOWORK` and `#HIRING` frames down to the inner radius, `120.5°` (7:00) anchor, dual diagonal linear alpha fades, and full-bleed square corners.
- **Official Font Size Fidelity**: Keeps exact `100%` official LinkedIn cap height (`~52.5 px` at `800×800`) for standard labels, and smoothly auto-scales only when extra-long text would wrap past the readable bottom-left arc — with a live fidelity readout.
- **Custom Hex Color + Presets**: Enter any 3- or 6-digit hex code or use the color picker, with one-click presets including official `#OPENTOWORK` (`#457032`) and `#HIRING` (`#8344CC`) plus automatic low-contrast guidance.
- **Interactive Framing**: Load images via file picker, drag-and-drop, or clipboard paste (`Ctrl+V`), then drag to pan and scroll/slide to zoom. Toggle between **Circle** and **Square Upload** (with LinkedIn's circular crop guide).
- **LinkedIn-Ready Exports**: Export at `800×800` (recommended), `400×400` (LinkedIn minimum), or `1080×1080` (HD) as a full-bleed 1:1 square PNG/JPG (prevents hairline corner gaps under LinkedIn's circular crop) or a transparent circular PNG, or copy straight to clipboard.

### Seamless Top Cover Banner (`1584 × 396`)
- **Pick from Photo (Live Eyedropper)**: Activate the eyedropper and hover over your headshot with a live floating color + hex loupe. Sampling reads from a clean unframed photo buffer (5×5 pixel average) so the circular frame never interferes.
- **Auto-Match Photo BG**: Automatically samples the median backdrop color from the upper-left and upper-right edges of your photo on upload (or on demand).
- **Custom Hex Color & Flow Styles**: Enter any color manually and choose between:
  - **Solid Seamless** — exact flat match to the sampled/chosen color.
  - **Soft Studio Depth** — keeps the exact matched color behind your avatar on the left while adding subtle studio depth across the right side.
  - **Frame Color Accent** — blends your matched background with a soft ambient wash tinted with your circular frame's hex color.
- **Live LinkedIn Profile Header Preview**: Preview the full `4:1` cover banner behind your overlapping circular avatar alongside a `48 px` feed/comment avatar legibility check.

## Official Calibration

Measured directly from LinkedIn's official `800 × 800` `#OPENTOWORK` and `#HIRING` transparent PNG overlays:

| Parameter | Official LinkedIn Asset | Rendered Output |
| --- | --- | --- |
| Inner ring radius | `269.2 px` (`0.6731 × R`) | `0.6731 × R` |
| Band thickness | `130.8 px` (`16.35%` of diameter) | `16.35%` of diameter |
| Text midline radius | `331–335 px` (`0.834 × R`) | `0.834 × R` |
| Text center angle | `120.4°`–`120.6°` (7:00) | `120.5°` (7:00) |
| Cap height (`800×800`) | `50.9–53.2 px` | `~52.5 px` |
| `#OPENTOWORK` span | `111.4°` (`176.1°` → `64.7°`) | `113°` |
| `#HIRING` span | `56.0°` (`148.7°` → `92.6°`) | `58°` |
| Official green / purple | `#457032` / `#8344CC` | `#457032` / `#8344CC` |
| Fade geometry | Dual diagonal linear fades (`~136°` & `~100°`) | Dual diagonal linear fades (auto-expands for longer text) |

## Fonts

LinkedIn's official frames use its proprietary corporate typeface (*Community*), which is not publicly redistributable. The **Banner Font** dropdown includes calibrated open-source options plus local font loading:

- **Montserrat** *(default — closest geometric twin to LinkedIn's official letterforms and stroke weight, rendered at variable weight `660`)*
- **Helvetica / Arimo** *(classic Swiss neo-grotesque — uses system `Helvetica Neue` / `Helvetica` on macOS and Google Fonts `Arimo` on Linux/Windows)*
- **Plus Jakarta Sans**, **Red Hat Display**, and **DM Sans** *(clean geometric alternatives)*
- **+ Load local font (`.ttf` / `.otf` / `.woff2`)**: Load any font file installed locally on your machine straight into the browser via the `FontFace` API.

## How It Works

```text
.
├── assets/
│   ├── banner.svg                # Repository hero banner
│   └── preview.png               # Studio UI screenshot
├── public/
│   ├── index.html                # Single-page studio layout
│   ├── styles.css                # Responsive UI styling
│   └── js/
│       ├── app.js                # State, eyedropper, font loader & exports
│       ├── bannerRenderer.js     # Calibrated LinkedIn circular frame Canvas engine
│       └── topBannerRenderer.js  # Photo BG sampler & 1584x396 top banner Canvas engine
├── server.mjs                    # Zero-dependency Node.js local static server
├── package.json
└── LICENSE
```

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.
