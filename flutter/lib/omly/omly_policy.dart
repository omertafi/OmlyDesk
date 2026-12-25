// OmlyDesk enforced device policies.
//
// Applied at every main-window startup so the device behaves like a managed
// remote-support endpoint (AnyDesk/TeamViewer-style), not a stock RustDesk.
// Best-effort: never throws, never blocks startup.

import '../models/platform_model.dart';

// Mirrors flutter/lib/consts.dart (kOptionVerificationMethod) and
// flutter/lib/models/server_model.dart (kUsePermanentPassword) without pulling
// those imports into the hot startup path.
const String _kVerificationMethod = 'verification-method';
const String _kUsePermanentPassword = 'use-permanent-password';

/// Force OmlyDesk policy on each launch. Currently: always use a permanent
/// (unattended) password so the device is reachable without manual approval.
/// The password value itself stays the user's to set/see via the normal UI.
Future<void> applyOmlyDeskPolicies() async {
  try {
    await bind.mainSetOption(
      key: _kVerificationMethod,
      value: _kUsePermanentPassword,
    );
  } catch (_) {
    // policy is best-effort; never break startup
  }
}
