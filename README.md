# ShaderLoop

ShaderLoop is a set of looping hero backgrounds for websites, plus a small React component that plays them. Every loop is a procedural shader rendered on a GPU, and each one returns to its first frame exactly, so the restart never shows.

Four loops are free under the MIT license ([download the $0 MIT Starter ZIP on Whop](https://whop.com/khang-le/shaderloop-free-starter-4-loop-exact-1080p-hero-backgrounds-mit/) or use the `starter/` folder). The full set of 12, with 4K masters and a commercial license, is the ShaderLoop Pro pack ($29 on [Whop](https://whop.com/khang-le/shaderloop-pro-12-4k-animated-backgrounds-react-kit/)). Or pair ShaderLoop Pro with [SonicLaunch Pro](https://khanglvm.github.io/soniclaunch/) (Web Audio UI SFX engine + 12 mastered launch tracks) in the [DevCraft Studio Bundle ($45 one-time, save $13)](https://whop.com/khang-le/devcraft-studio-bundle-soniclaunch-pro-shaderloop-pro/).

Gallery and overlay previewer: <https://khanglvm.github.io/shaderloop/>

## Install via shadcn CLI

Install the zero-dependency `ShaderLoop` component or the pre-wired `ShaderLoopHero` block directly into any shadcn/ui + Tailwind project:

```bash
npx shadcn@latest add https://khanglvm.github.io/shaderloop/r/shaderloop.json
# or install the full hero block pre-wired to the 4 MIT starter loops:
npx shadcn@latest add https://khanglvm.github.io/shaderloop/r/shaderloop-hero.json
```

## Use a loop in React or Next.js

1. Copy [`component/ShaderLoop.tsx`](component/ShaderLoop.tsx) into your project. It has no dependencies and works with React 18 and 19.
2. Put the loop files in `public/loops/`: the 1080p WebM, the 1080p MP4 and the WebP poster.
3. Render the component around your hero content:

```tsx
import { ShaderLoop } from './ShaderLoop';

export function Hero() {
  return (
    <ShaderLoop
      webmSrc="/loops/04-obsidian-prism-1080p.webm"
      mp4Src="/loops/04-obsidian-prism-1080p.mp4"
      posterSrc="/loops/04-obsidian-prism-1080p.webp"
      scrim="dark"
      priority
      style={{ minHeight: '80vh' }}
    >
      <h1>Your headline</h1>
    </ShaderLoop>
  );
}
```

The file starts with `'use client'`, so a Next.js server page can render it directly.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `posterSrc` | `string` | required | Still frame shown first, and the only layer under reduced motion |
| `webmSrc` | `string` | | VP9 WebM loop, tried first |
| `mp4Src` | `string` | | H.264 MP4 loop for browsers that can't play WebM |
| `scrim` | `'none' \| 'light' \| 'dark'` | `'none'` | Gradient over the loop: `light` behind dark text, `dark` behind white text |
| `priority` | `boolean` | `false` | Loads the poster eagerly with `fetchPriority="high"`; use it above the fold |
| `className`, `style` | | | Applied to the wrapper |
| `children` | `ReactNode` | | Content drawn above the loop |
| `alt` | `string` | `''` | Poster alt text; leave empty when the loop is decoration |
| `threshold` | `number` | `0.1` | Share of the element that must be visible before the loop plays |

What the component does on its own:

- Shows the poster on the server render and keeps it up until the video is playing, so there is no blank or black frame.
- Never mounts the video for visitors with `prefers-reduced-motion: reduce`.
- Pauses the video with an `IntersectionObserver` when the hero leaves the viewport, and when the tab is hidden.
- Leaves the poster in place if the browser refuses to autoplay.

## Use a loop in plain HTML, Webflow or Framer

Add [`component/shaderloop-vanilla.js`](component/shaderloop-vanilla.js) to the page and mark the hero element with data attributes:

```html
<div data-shaderloop
     data-webm="/loops/07-terracotta-silk-1080p.webm"
     data-mp4="/loops/07-terracotta-silk-1080p.mp4"
     data-poster="/loops/07-terracotta-silk-1080p.webp"
     data-scrim="dark"
     data-priority
     style="min-height: 80vh">
  <h1>Your headline</h1>
</div>
<script src="/shaderloop-vanilla.js" defer></script>
```

The script sets up every `[data-shaderloop]` element when the page loads. For markup added later, call `ShaderLoop.mount(element)`; it returns a function that removes the loop again.

## The loops

"Tuned for" names the text colour each loop was checked against. In the area where hero copy usually sits, every loop keeps at least a 4.5:1 WCAG contrast ratio with that colour, measured at four points across the loop.

| Slug | Collection | Tuned for | License |
| --- | --- | --- | --- |
| `01-fluted-alabaster` | Optical Light | dark text | MIT |
| `02-champagne-caustics` | Optical Light | dark text | Pro |
| `03-stone-topography` | Optical Light | dark text | Pro |
| `04-obsidian-prism` | Obsidian Craft | white text | MIT |
| `05-brushed-titanium` | Obsidian Craft | white text | Pro |
| `06-deep-slate-caustics` | Obsidian Craft | white text | Pro |
| `07-terracotta-silk` | Editorial Studio | white text | MIT |
| `08-nordic-fog` | Editorial Studio | dark text | Pro |
| `09-smoked-amber` | Editorial Studio | white text | Pro |
| `10-architectural-grid` | Precision Signal | white text | MIT |
| `11-dipole-field` | Precision Signal | white text | Pro |
| `12-horizon-bloom` | Precision Signal | white text | Pro |

## How the loops are made

All 12 loops are procedural shaders written in PyTorch and rendered on a GPU by `render_shaders.py` (included in ShaderLoop Pro). No camera footage, stock video or generative image model is involved; every pixel is computed from math.

Time enters each shader only through whole turns of a circle: the cosine and sine of `2π × frame / N`, or a grid that moves a whole number of cells per loop. Frame `N` is therefore identical to frame `0`. The smoke test renders both for every shader and fails if they differ by more than `2e-3` in linear light; the gap it measures is float rounding, between about `1e-7` and `2e-4`.

Before each frame is rounded to 8 bits, the renderer adds a deterministic film-grain dither, seeded by frame number. It keeps slow gradients from banding after compression, and because the seed repeats with the frame number, the grain loops too.

## Render source (ShaderLoop Pro)

The full PyTorch GPU renderer (`render_shaders.py`) ships with the Pro pack so you can adjust palettes, resolution, or duration and re-render locally or on Google Colab.


You need Python 3.10 or newer, PyTorch, NumPy and an `ffmpeg` build with `libx264` and `libvpx-vp9`. Pillow is optional (it writes the WebP posters; without it the script uses ffmpeg). The full render is designed for an NVIDIA L4 with 24 GB, as on Google Colab, and falls back to `h264_nvenc` if `libx264` is missing.

```sh
# One 320x180 frame of every shader on CPU, with loop, batch and contrast checks. No ffmpeg needed.
python render_shaders.py --smoke-frame

# One 2-second loop at 1280x720, through the whole encode path.
python render_shaders.py --mode preview

# Every deliverable for all 12 loops, then copy the gallery previews into web/.
python render_shaders.py --mode full --out-dir output --site-dir web

# Gallery previews only, rendered straight at 720p (fast, no 4K pass).
python render_shaders.py --mode web --out-dir output --site-dir web
```

Frames go straight from the GPU into ffmpeg through a pipe; nothing is written to disk as PNG. A full render writes:

| Folder | Contents |
| --- | --- |
| `pro-4k-mp4/` | 3840×2160, 60 fps, H.264 CRF 16, yuv420p, `+faststart` |
| `pro-web-webm/` | 1920×1080, 60 fps, VP9, two-pass, under 2.5 MB |
| `pro-web-mp4/` | 1920×1080, 60 fps, H.264 for browsers without WebM |
| `pro-posters/` | WebP posters at 3840×2160 and 1920×1080 |
| `web-previews/` | 1280×720, 30 fps VP9 under 600 KB, plus a 1280×720 WebP poster |
| `catalog.json` | Every loop with its collection, theme, palette, file paths, byte sizes and license |

Other flags: `--only <slug> ...` renders a subset, `--seconds` and `--fps` change the loop, `--batch` sets frames per GPU batch (by default it fits free memory), `--encoder libx264|h264_nvenc`, `--crf`, `--x264-preset`, `--device cuda|mps|cpu`, and `--list` prints the catalogue.

## Gallery

[`web/index.html`](web/index.html) is a single self-contained page. It reads `./previews/<slug>.webm` and `./previews/<slug>.webp`. When a preview is missing, it shows the poster; when the poster is missing too, it draws a soft field in the loop's palette. To publish on GitHub Pages, copy `web/` to `docs/`.

## License

The component, the vanilla helper and the four starter loops (`01-fluted-alabaster`, `04-obsidian-prism`, `07-terracotta-silk`, `10-architectural-grid`) are MIT licensed; see [LICENSE](LICENSE). The other loops and the 4K files are covered by the [ShaderLoop Pro commercial license](https://whop.com/khang-le/shaderloop-pro-12-4k-animated-backgrounds-react-kit/).

---

### More Creator & Developer Kits
- **[DevCraft Studio Bundle ($45, save $13)](https://whop.com/khang-le/devcraft-studio-bundle-soniclaunch-pro-shaderloop-pro/)** - ShaderLoop Pro + SonicLaunch Pro combined
- **[3D Creator Studio Bundle ($59, save $28)](https://whop.com/khang-le/3d-creator-studio-bundle-studiolume-terrakit-formaprops/)** - StudioLume Pro + TerraKit Pro + FormaProps Pro together
- **[SonicLaunch](https://khanglvm.github.io/soniclaunch/)** - Zero-dependency TypeScript Web Audio engine + SaaS UI SFX & launch tracks
- **[ClipVault](https://khanglvm.github.io/clipvault/)** - 36 UCS v8.2 48kHz/24-bit editing SFX + 12 Content-ID-safe music beds
- **[StudioLume](https://khanglvm.github.io/studiolume/)** - 24 GPU-rendered 4K Radiance 32-bit `.hdr` studio lighting domes for Blender Cycles, Three.js & R3F
- **[TerraKit](https://khanglvm.github.io/terrakit/)** - 12 hydraulically eroded 16-bit terrain heightmaps & RGBA splatmaps for UE5, Unity, Godot & Blender
- **[FormaProps](https://khanglvm.github.io/formaprops/)** - 16 watertight parametric hard-surface 3D props (GLB, FBX, OBJ, STL, `.blend`, `.forma`)
- **[AtelierPrint Vol. 1](https://khanglvm.github.io/atelierprint/)** - 6 minimalist architectural wall art prints at true 300 DPI across 5 frame ratios
