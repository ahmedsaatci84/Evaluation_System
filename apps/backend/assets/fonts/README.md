# PDF fonts

The PDF reports need a TrueType font with Arabic glyphs. The API looks, in order, for:

1. `PDF_FONT_PATH` / `PDF_FONT_BOLD_PATH` from the environment
2. `assets/fonts/Amiri-Regular.ttf` + `Amiri-Bold.ttf` (drop them here; <https://github.com/aliftype/amiri/releases>)
3. `assets/fonts/NotoNaskhArabic-Regular.ttf` + `-Bold.ttf` (<https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic>)
4. Debian/Ubuntu `fonts-noto-core` (installed in the Docker image), Alpine `font-noto-arabic`
5. Windows `arial.ttf` / `tahoma.ttf` / `times.ttf`, macOS Geeza Pro
6. Any `*arab*` / `*amiri*` / `*naskh*` font under `/usr/share/fonts`

Without one of these the reports fall back to Helvetica and Arabic text renders as boxes.
