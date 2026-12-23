# OmlyDesk Branding

OmlyDesk is a branded fork of [RustDesk](https://github.com/rustdesk/rustdesk).
This document records **exactly** what the `feat/client-branding` change does,
what is gated on secrets/server config, and how to produce a fully branded
build later.

Guiding principle: minimal, config-driven, reversible. The Rust **crate stays
`rustdesk`**, the Flutter package stays `flutter_hbb`, bundle identifiers and
on-disk paths are untouched, and the `libs/hbb_common` submodule is **not**
modified (per `AGENTS.md`, it is shared with the server and costly to change).

---

## 1. What changed, file by file

Display-name strings only. These are cosmetic/fallback strings; none rename the
crate, the Flutter package, a bundle id, or any path.

| File | Change |
| --- | --- |
| `flutter/windows/runner/Runner.rc` | `FileDescription` `"RustDesk Remote Desktop"` → `"OmlyDesk Remote Desktop"`; `ProductName` `"RustDesk"` → `"OmlyDesk"`. `InternalName`/`OriginalFilename` (`rustdesk.exe`) kept — those are paths. |
| `flutter/windows/runner/main.cpp` | Window-title fallback `app_name = L"RustDesk"` → `L"OmlyDesk"`. |
| `flutter/linux/my_application.cc` | GTK header-bar + window titles `"rustdesk"` → `"OmlyDesk"` (2 occurrences). |
| `.github/workflows/omlydesk-build.yml` | **New** CI workflow (see §5). |
| `BRANDING.md`, `branding/` | **New** docs + asset placeholders. |

### Important: the authoritative runtime app name is NOT changed

At runtime the window title comes from the native lib's `get_rustdesk_app_name`,
which returns `hbb_common::config::APP_NAME` (default `"RustDesk"`). The C++/`.rc`
strings above are only the **fallbacks** used before/without that lookup.

`APP_NAME` lives in the `libs/hbb_common` submodule and also derives the config
directory name, so changing it affects config compatibility. It was left as-is
deliberately. To change it fully, see §3 (two options).

---

## 2. Server config — baked at build time from secrets (no hardcoding)

RustDesk bakes the server/key into the binary at **compile time** via
`option_env!` reads in `libs/hbb_common/src/config.rs`. This fork sets those env
vars in CI from repository secrets — nothing is hardcoded in source.

| Compile-time env var | Repo secret (in the workflow) | Meaning |
| --- | --- | --- |
| `RENDEZVOUS_SERVER` | `OMLYDESK_RENDEZVOUS_SERVER` | ID / relay (rendezvous) server host |
| `RS_PUB_KEY` | `OMLYDESK_RS_PUB_KEY` | Rendezvous server public key |
| `API_SERVER` | `OMLYDESK_API_SERVER` | Web API base URL |

All three are **optional** — if a secret is unset it is passed as an empty
string and the build falls back to upstream defaults (fine for a first dry
build). Set them in **Settings → Secrets and variables → Actions**.

> Skeptic's note (verify, don't trust): after the submodule is checked out,
> confirm the exact names by reading `libs/hbb_common/src/config.rs` for the
> `option_env!("RENDEZVOUS_SERVER")`, `option_env!("RS_PUB_KEY")`,
> `option_env!("API_SERVER")` reads before relying on them.

---

## 3. Default image quality + codec preferences — CONFIG-GATED (not forced)

Requested: default quality = best/clarity, prefer hardware codecs (H264/H265)
and AV1 where allowed. These defaults are **not** hardcoded in the checked-out
tree; the option fallbacks live in `libs/hbb_common` (submodule), and the
option keys are in `libs/base/src/config/keys.rs`
(`OPTION_IMAGE_QUALITY`, `OPTION_CODEC_PREFERENCE`, `OPTION_ENABLE_HWCODEC`,
`OPTION_AV1_TEST`). Changing them was intentionally **not** forced, to avoid
touching the submodule / risking the build. Two safe ways to apply them:

**Option A — `default-settings` block (preferred, no source edit).**
RustDesk ships a "custom client" config consumed by `read_custom_client()` in
`src/common.rs` (from a `custom.txt` next to the binary). It can set `app-name`
**and** `default-settings`, e.g.:

```json
{
  "app-name": "OmlyDesk",
  "default-settings": {
    "image-quality": "best",
    "codec-preference": "h265",
    "enable-hwcodec": "Y",
    "av1-test": "Y"
  }
}
```

Caveat (verified in `src/common.rs`): `custom.txt` is **base64 + signature
verified against a RustDesk-held public key**, so a valid blob is produced by
the RustDesk hosting/console (self-host server pro or rustdesk.com). This is the
intended, reversible path for app-name + defaults + server in one shot.

**Option B — one-line submodule default (fork-owned).**
In the fork's own `hbb_common`, change the relevant option default fallbacks and
`APP_NAME`. This is a submodule edit (an extra round-trip per `AGENTS.md`) and
is the only way to change `APP_NAME`/defaults without a signed `custom.txt`.

**TODO (needs decision):** pick A or B and apply the quality/codec defaults.
Until then the client uses upstream defaults and asks nothing of the build.

---

## 4. Logo & colors — placeholders (where asset files go)

No binary assets were replaced (kept reversible). Replace these in place with
OMLY artwork; see `branding/README.md` for the full checklist.

Logo / icon source files:
- `res/icon.ico`, `res/icon.png`, `res/128x128.png`, `res/mac-icon.png`
- `res/logo.svg`, `res/logo-header.svg`
- `flutter/assets/icon.svg`
- `flutter/android/app/src/main/res/mipmap-*/`, `flutter/ios/Runner/Assets.xcassets/AppIcon.appiconset/`

Brand colors (OMLY = navy + gold). The Flutter accent is a single constant:
- `flutter/lib/common.dart` → `MyTheme.accent = Color(0xFF0071FF)` (RustDesk blue).
  Replace with OMLY navy, e.g. `Color(0xFF0A1E3F)`; use gold `Color(0xFFC9A227)`
  for highlights. **Set exact hex from the official OMLY palette before release.**

These color/asset swaps are left as a documented TODO so this branch stays a
minimal, display-safe change.

---

## 5. CI: `.github/workflows/omlydesk-build.yml`

A minimal, dry-run-friendly workflow that builds the **Rust core**
(`librustdesk` + default binary) for **Linux (ubuntu-24.04)** and **Windows
(windows-2022)**, injecting the §2 server config from secrets at the build step.
Modeled on the repo's existing `ci.yml` (same vcpkg commit, Linux deps, pinned
action SHAs). Submodules are checked out `recursive` (required — the server
config lives in `hbb_common`).

It intentionally does **not** reproduce the full Flutter desktop packaging
(installer, portable pack, signing) — that is the 3000-line
`.github/workflows/flutter-build.yml`. For a full branded release, call that
workflow (`workflow_call`) exporting the same `RENDEZVOUS_SERVER` /
`RS_PUB_KEY` / `API_SERVER` env vars, plus the §3/§4 branding, and build with
`python3 build.py --flutter`.

Build risks / first-run notes:
- Untested here (no heavy build was run). vcpkg deps (aom, opus, libvpx,
  libyuv, …) and toolchain pins can need tuning on the first real run.
- Windows may additionally need LLVM/Clang on `PATH` for the native deps; add an
  LLVM setup step if the first run fails there (see `flutter-build.yml`).
- Rust is pinned to 1.75 to match `Cargo.toml`'s `rust-version` and upstream CI.

---

## 6. How to do a full branded build later (summary)

1. Set repo secrets `OMLYDESK_RENDEZVOUS_SERVER`, `OMLYDESK_RS_PUB_KEY`,
   `OMLYDESK_API_SERVER`.
2. Apply §3 (quality/codec defaults) via a signed `custom.txt` (Option A) or a
   fork `hbb_common` edit (Option B); the same mechanism can set `APP_NAME`.
3. Replace §4 logo/icon assets and set the navy/gold accent.
4. Extend CI to `workflow_call` into `flutter-build.yml` for packaged
   installers, or run `python3 build.py --flutter` locally.

## 7. Reverting

Everything on `feat/client-branding` is additive or a small string swap. Revert
the display-name edits in the three source files, delete
`.github/workflows/omlydesk-build.yml`, `BRANDING.md`, and `branding/` to return
to stock RustDesk.
