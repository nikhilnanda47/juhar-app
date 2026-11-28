# Juhar logo files

Vector (SVG) versions of the logo, drawn from shapes. The name is converted to outlines, so no font is needed to show them.
They are a clean redraw of the concept picture (namaste hands, temples, ikat bands, a diamond frame, a gold vine through the name),
not a copy of it. **This is a first version: have the designer review it, and check who owns the design and whether it can be
registered as a trademark, before it is used on print or packaging.**

| File | Use |
|---|---|
| `logo-full.svg`, `logo-full-dark.svg` | The full logo (emblem, name, vine, tagline): splash screen, link-preview image, print. Dark version is for dark backgrounds. |
| `logo-horizontal.svg`, `logo-horizontal-dark.svg` | Emblem on the left, name and tagline on the right: website and admin headers. |
| `emblem.svg`, `emblem-dark.svg` | The emblem alone, with the temples and ikat bands. For large sizes. |
| `emblem-simple.svg`, `emblem-simple-dark.svg` | Frame, checkerboard and hands only: still readable at 32 px. Favicon, small headers. |
| `app-icon.svg` | The app icon on a maroon square (export to a 1024 x 1024 PNG). |
| `app-icon-foreground.svg` | The same emblem on a transparent background, inside Android's safe zone (the adaptive icon's foreground). |

Colours: deep maroon `#7A1020` (darker `#4A0812`, lighter `#9B1B2E`), gold `#D4A537` (light `#F2D57E`, dark `#A87B1E`), cream `#FFF4DB`.
Fonts used for the outlines: Noto Serif Medium (name) and DM Sans Regular (tagline), both open-source.

## Changing it
`build_logo.py` makes every file. It needs Python with `fonttools` (`pip install fonttools`). Run it from the repo root:

```bash
python3 brand/build_logo.py brand
```
