// OmlyDesk — license/activation model.
//
// The glue between `LicenseApi` (typed wrapper over api.omly.finance) and the
// RustDesk client. It owns the device registration, the periodic heartbeat, the
// connection gate (`ensureCanConnect`) and the daily-quota session accounting.
//
// Policy enforced here (client side; the server is the authoritative truth):
//   * A device with an active UNLIMITED license (plan.dailyMinutes == null)
//     may connect freely.
//   * Otherwise each outgoing connection must open a session within the
//     daily_free 60-min/day quota; when the quota runs out the connection is
//     refused and any live session is torn down.
//
// Everything is defensive: network/transport failures fail OPEN (the server
// still enforces quota on the next online heartbeat/startSession) so a
// connectivity blip never bricks the app.

import 'dart:async';

import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

import '../models/platform_model.dart';
import 'license_api.dart';

/// Outcome of the pre-connection license check.
class ConnectGate {
  final bool allowed;

  /// One of: null (allowed), 'need_activation', 'daily_quota_exceeded',
  /// 'device_blocked'. Drives which dialog the UI shows.
  final String? blockCode;
  final String message;
  final QuotaInfo? quota;

  const ConnectGate(
    this.allowed, {
    this.blockCode,
    this.message = '',
    this.quota,
  });

  static const allow = ConnectGate(true);
}

class LicenseModel {
  LicenseApi? _api;

  // Persisted identifiers.
  static const String kToken = 'omly-license-token';
  static const String kDeviceDbId = 'omly-license-device-id';

  String? _deviceUid; // RustDesk stable id (what the peer dials)
  String? _deviceDbId; // DB UUID returned by register/activate
  PlanSummary? _plan;
  License? _license;

  Session? _activeSession;
  QuotaInfo? _quota;

  Timer? _heartbeatTimer;
  Timer? _countdown;

  bool _blocked = false;
  String? _blockedReason;

  /// Wired by the UI layer to force-close any live outgoing session when the
  /// daily quota is hit (set in main.dart / common.dart).
  Future<void> Function()? onForceDisconnect;

  // ---- derived state ----

  bool get isBlocked => _blocked;

  /// Activated with a plan that has no daily time cap.
  bool get isActivatedUnlimited =>
      (_api?.isAuthenticated ?? false) &&
      _license?.status == 'active' &&
      _plan != null &&
      _plan!.dailyMinutes == null;

  PlanSummary? get plan => _plan;
  QuotaInfo? get quota => _quota;

  // ---- accessors for the activation UI ----
  Future<LicenseApi> uiApi() => _ensureApi();
  Future<String> deviceUidPublic() => _uid();
  String osStringPublic() => _osString();

  // ---- lifecycle ----

  Future<LicenseApi> _ensureApi() async {
    if (_api != null) return _api!;
    String base = '';
    try {
      base = await bind.mainGetApiServer();
    } catch (_) {}
    final api = LicenseApi(
      baseUrl: base.isNotEmpty ? base : apiServer,
      onToken: (t) => bind.mainSetLocalOption(key: kToken, value: t ?? ''),
    );
    try {
      final saved = bind.mainGetLocalOption(key: kToken);
      if (saved.isNotEmpty) api.setToken(saved);
    } catch (_) {}
    _api = api;
    return api;
  }

  Future<String> _uid() async {
    if (_deviceUid != null && _deviceUid!.isNotEmpty) return _deviceUid!;
    try {
      _deviceUid = await bind.mainGetMyId();
    } catch (_) {
      _deviceUid = '';
    }
    return _deviceUid ?? '';
  }

  String _osString() {
    if (kIsWeb) return 'web';
    switch (defaultTargetPlatform) {
      case TargetPlatform.windows:
        return 'windows';
      case TargetPlatform.macOS:
        return 'macos';
      case TargetPlatform.linux:
        return 'linux';
      case TargetPlatform.android:
        return 'android';
      case TargetPlatform.iOS:
        return 'ios';
      default:
        return 'desktop';
    }
  }

  /// Called once early in `main()` after `bind` is ready. Registers the device
  /// (idempotent on the server) and starts the heartbeat. Never throws.
  Future<void> bootstrap() async {
    try {
      final api = await _ensureApi();
      final uid = await _uid();
      if (uid.isEmpty) return;

      // Restore a previously-stored DB device id.
      try {
        final saved = bind.mainGetLocalOption(key: kDeviceDbId);
        if (saved.isNotEmpty) _deviceDbId = saved;
      } catch (_) {}

      try {
        final device = await api.registerDevice(uid,
            name: uid, os: _osString());
        _deviceDbId = device.id;
        await bind.mainSetLocalOption(key: kDeviceDbId, value: device.id);
        if (device.status == 'blocked') {
          _blocked = true;
          _blockedReason = device.blockedReason;
        }
      } on LicenseApiException catch (e) {
        if (e.isDeviceBlocked) {
          _blocked = true;
          _blockedReason = e.message;
        }
        // other errors (incl. network) are ignored — fail open.
      } catch (_) {}

      _startHeartbeat();
    } catch (_) {
      // never let licensing break app startup
    }
  }

  void _startHeartbeat() {
    _heartbeatTimer?.cancel();
    _heartbeatTimer =
        Timer.periodic(const Duration(seconds: 60), (_) => _beat());
  }

  Future<void> _beat() async {
    final id = _deviceDbId;
    if (id == null || id.isEmpty) return;
    try {
      final api = await _ensureApi();
      final r = await api.heartbeat(id, status: 'online');
      _quota = r.quota;
      if (r.device.status == 'blocked') {
        _blocked = true;
        _blockedReason = r.device.blockedReason;
      }
      if (r.sessionStopped || r.quota.isExhausted) {
        await _teardownSession();
      }
    } catch (_) {
      // ignore transient heartbeat failures
    }
  }

  // ---- the connection gate ----

  /// Decides whether an outgoing remote-control connection may start. Called at
  /// the top of `connect()`. Fails open on transport errors.
  Future<ConnectGate> ensureCanConnect() async {
    if (_blocked) {
      return ConnectGate(false,
          blockCode: 'device_blocked', message: _blockedReason ?? '');
    }
    if (isActivatedUnlimited) return ConnectGate.allow;

    // Free / unactivated path: must open a session within the daily quota.
    try {
      final api = await _ensureApi();
      final uid = await _uid();
      if (uid.isEmpty) return ConnectGate.allow; // can't identify -> fail open
      final r = await api.startSession(uid);
      _activeSession = r.session;
      _quota = r.quota;
      _startCountdown(r.quota);
      return ConnectGate(true, quota: r.quota);
    } on LicenseApiException catch (e) {
      if (e.isDailyQuotaExceeded) {
        return ConnectGate(false,
            blockCode: 'daily_quota_exceeded', message: e.message);
      }
      if (e.isDeviceBlocked) {
        _blocked = true;
        return ConnectGate(false,
            blockCode: 'device_blocked', message: e.message);
      }
      // network/other -> fail open (server still enforces on heartbeat)
      return ConnectGate.allow;
    } catch (_) {
      return ConnectGate.allow;
    }
  }

  void _startCountdown(QuotaInfo q) {
    _countdown?.cancel();
    if (!q.limited || q.remaining == null) return;
    final mins = q.remaining!;
    if (mins <= 0) return;
    _countdown = Timer(Duration(minutes: mins), () async {
      await _teardownSession();
    });
  }

  /// Book the minutes used and close the live window (quota hit or normal end).
  Future<void> _teardownSession() async {
    _countdown?.cancel();
    final s = _activeSession;
    _activeSession = null;
    if (s != null) {
      try {
        final api = await _ensureApi();
        await api.stopSession(s.id);
      } catch (_) {}
    }
    try {
      await onForceDisconnect?.call();
    } catch (_) {}
  }

  /// Call when the user closes a remote session normally, so minutes are booked.
  Future<void> endSessionBooking() async {
    _countdown?.cancel();
    final s = _activeSession;
    _activeSession = null;
    if (s == null) return;
    try {
      final api = await _ensureApi();
      await api.stopSession(s.id);
    } catch (_) {}
  }

  // ---- activation (called from the activation screen) ----

  Future<ActivationResult> activateCode(String code) async {
    final api = await _ensureApi();
    final uid = await _uid();
    final r = await api.activate(code, uid, os: _osString(), name: uid);
    _deviceDbId = r.device.id;
    _license = r.license;
    _plan = r.plan;
    _blocked = false;
    try {
      await bind.mainSetLocalOption(key: kDeviceDbId, value: r.device.id);
    } catch (_) {}
    return r;
  }

  Future<AuthResult> login(String email, String password) async {
    final api = await _ensureApi();
    return api.login(email, password);
  }

  Future<AuthResult> signup(String name, String email, String password) async {
    final api = await _ensureApi();
    return api.signup(name, email, password);
  }

  void dispose() {
    _heartbeatTimer?.cancel();
    _countdown?.cancel();
  }
}

/// App-wide singleton.
final licenseModel = LicenseModel();
