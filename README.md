# ComfyPeek

**See more. Click less.**

Instant image previews, zoom, pan and image information for ComfyUI. Inspired by Imagus-style hover previews.

![Version](https://img.shields.io/badge/version-1.5-92bd9e) ![ComfyUI](https://img.shields.io/badge/ComfyUI-extension-36483e) ![Dependencies](https://img.shields.io/badge/extra_dependencies-none-92bd9e)

## Download

inside ComfyUI/custom_nodes

```bash
git clone https://github.com/Dead-Pianist/ComfyPeek.git
```

or

[Download ComfyPeek 1.5](docs/ComfyPeek-1.5.zip)

## Features

- Instant hover previews over images only; node controls remain accessible.
- Optional customizable hold-to-preview shortcut (Alt by default).
- Locked zoom, wheel scaling, automatic mouse panning, adjustable sensitivity and right-click reset.
- Horizontal/vertical flip and 90-degree rotation, without modifying the original image.
- Image information on demand: dimensions, megapixels, file size and supported embedded PNG prompts and generation parameters.
- Portrait previews use a side information panel; landscape or narrow windows use a panel below. Information mode disables zoom and supports scrolling.
- Save original images or open them in a browser tab.
- Customizable temporary bypass key (Ctrl by default), master power switch, adjustable background dimming and built-in help.
- Menus, dialogs and overlapping interface panels block accidental hover previews.
- Local settings with browser fallback; no metadata sent externally.

## Installation

1. Download and extract the ZIP.
2. Place `ComfyPeek` in `ComfyUI/custom_nodes/` so that `ComfyPeek/__init__.py` is directly inside the extension folder.
3. Restart ComfyUI and hard-refresh the browser (`Ctrl+F5`).
4. Hover over an image. Use the cursor-and-square button to open settings.

No additional dependencies are required. Remove previous ImagusHoverPreview installations to avoid conflicts. When updating, retain `settings.json`.

## Controls

| Input | Action |
|---|---|
| Hover | Preview image |
| Alt (optional) | Hold to preview when hover-only is disabled |
| Ctrl (hold) | Temporary bypass |
| Left click / Z | Lock zoom |
| Scroll | Zoom in/out |
| Mouse movement | Pan |
| Right click | Reset zoom and position |
| Esc / left click in zoom | Exit zoom |
| H / V | Flip horizontal / vertical |
| Q / E | Rotate left / right |
| I | Open / close image information |
| Page Up / Down | Scroll information |
| S | Save original image |
| O | Open original in new tab (browser only) |

Click X or press I to return from information mode to the preview. Esc dismisses the preview. Save and Open use the unmodified original. Browser download preferences determine whether a save dialog appears.

## Settings

Settings are written to `settings.json` in the extension directory, with browser local storage as fallback. Defaults: enabled, hover-only on, activation Alt, bypass Ctrl, dimming on at 50%, pan sensitivity 1.6× (range 0.5–3×).

## Compatibility and privacy

ComfyPeek handles exposed DOM previews and supported canvas image bounds. Some third-party node preview implementations may not trigger. Prompt information requires supported embedded PNG metadata. No metadata is sent externally.

## Release notes

**1.5** — Prevents previews through overlapping panels, menus and dialogs. Visible modal dialogs suspend canvas hover.

**1.4** — Master power button, disabled settings appearance, centered help icon, return from metadata to preview.

**1.3** — On-demand metadata mode, temporary bypass shortcut, grouped settings and context-menu protection.

**1.2** — Image-only hit testing, pan sensitivity, metadata, file-backed settings and dedicated help screen.

**1.1** — Zoom activation fixes, right-click reset, panning optimization and background dimming.

**1.0** — First ComfyPeek release: hover, zoom, auto pan, flip, rotate, save and open.

## Website

The animated project website is in `docs/index.html`. Enable GitHub Pages from the `main` branch, `/docs` folder, to publish it.
