# OmlyDesk — Microsoft Store (MSIX) packaging

This folder packages the already-built OmlyDesk Windows app
(`flutter/build/windows/x64/runner/Release`) into an **MSIX** for the Microsoft
Store. The Store signs the package with Microsoft's certificate, so the result
runs on **every** Windows machine — including ones with Smart App Control — with
**no code-signing certificate to buy**.

Contents:
- `AppxManifest.xml` — package manifest (two placeholders to fill, see below).
- `Assets/` — all tile/logo images (OMLY "O" monogram), ready.

## Step 1 — Create the account and reserve the name (you)
1. Go to <https://developer.microsoft.com/store/register>, create a **Company**
   account for OMLY (free). Verify with OMLY's trade licence + `omly.finance`
   domain ownership.
2. In **Partner Center** → create a new app → **reserve the name `OmlyDesk`**.
3. Open the app → **Product management → Product identity**. Copy:
   - **Package/Identity/Name**  → paste into `AppxManifest.xml` `Identity Name`.
   - **Package/Identity/Publisher** (looks like `CN=ABCD1234-...`) → paste into
     `Identity Publisher`.
   - (Keep `PublisherDisplayName` = "OMLY Accounting & Bookkeeping".)

## Step 2 — Build the MSIX (automated once identity is filled)
On a Windows machine with the Windows SDK (`makeappx.exe` on PATH), from the
repo root after a successful `build.py --portable --flutter --hwcodec`:

```powershell
$rel = "flutter\build\windows\x64\runner\Release"
# stage the app + manifest + assets together
Remove-Item -Recurse -Force msix\pkg -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force msix\pkg | Out-Null
Copy-Item "$rel\*" msix\pkg -Recurse
Copy-Item msix\AppxManifest.xml msix\pkg\AppxManifest.xml
Copy-Item msix\Assets msix\pkg\Assets -Recurse
# build the package
makeappx pack /d msix\pkg /p OmlyDesk-1.5.5.msix /o
```

Upload `OmlyDesk-1.5.5.msix` in Partner Center — **do not sign it yourself**;
the Store signs it on publish. (For LOCAL testing only, self-sign with a test
cert and `signtool`.)

> I can wire this into CI (a new job in `omlydesk-win-x64.yml`) so every build
> emits the `.msix` automatically — send me the two identity values and I'll add
> it.

## Step 3 — Submit (you) — checklist
- **Privacy policy URL**: host the provided page at `omly.finance/privacy` and
  enter the URL.
- **Notes for certification**: a working **demo** — a test activation code (or
  login) and confirm `api.omly.finance` is live; and **disclose** that OmlyDesk
  installs a background service for auto-start/unattended access.
- **Description / category**: describe it plainly as a remote-desktop / remote
  support tool. Category: *Productivity* or *Developer tools*.
- Run the **Windows App Certification Kit (WACK)** on the package first.

## Known constraint (service / unattended access)
MSIX apps run with some containerisation. OmlyDesk's unattended-access **service**
may need a packaged-service declaration (`desktop6:Service`) or a first-run
elevation prompt to register it. This is solvable but may take one certification
round to confirm — expect to iterate once with Microsoft's report.
