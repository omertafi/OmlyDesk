# OmlyDesk branding assets

Drop OMLY artwork here and copy it over the stock RustDesk assets listed below.
Nothing in this folder is wired into the build yet — it is a staging area and a
checklist so the asset swap is explicit and reversible. See `../BRANDING.md` for
the full picture.

Brand: **OMLY Accounting & Bookkeeping** — colors **navy + gold**,
tagline "Numbers you trust. Growth you deserve."

## Put source art in
- `branding/logo/`   — master logo (SVG preferred) + horizontal lockup
- `branding/icon/`   — app icon master (1024×1024 PNG) to generate platform icons

## Replace these stock files (same filename/size as original)
Desktop / shared:
- `res/icon.ico`           Windows app icon
- `res/icon.png`           generic app icon
- `res/128x128.png`        Linux icon
- `res/mac-icon.png`       macOS icon source
- `res/logo.svg`           in-app logo
- `res/logo-header.svg`    header logo
- `flutter/assets/icon.svg` Flutter in-app icon

Android:
- `flutter/android/app/src/main/res/mipmap-*/ic_launcher.png`

iOS:
- `flutter/ios/Runner/Assets.xcassets/AppIcon.appiconset/*.png`

## Colors
- Flutter accent: `flutter/lib/common.dart` → `MyTheme.accent`
  - current (stock): `Color(0xFF0071FF)` (RustDesk blue)
  - OMLY navy (placeholder — confirm exact hex): `Color(0xFF0A1E3F)`
  - OMLY gold (placeholder — confirm exact hex): `Color(0xFFC9A227)`

## Regenerating platform icons
`res/gen_icon.sh` + `res/mac-icon.png` regenerate the icon set upstream; reuse it
after dropping the new master icon.
