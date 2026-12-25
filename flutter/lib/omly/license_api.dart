// OmlyDesk License / Accounts API client.
//
// Thin, typed Dart wrapper over the OmlyDesk license-server (Fastify + Prisma).
// Every method here maps 1:1 to a real backend route that the desktop client
// is expected to call. Admin-only routes (/api/v1/admin/*) are intentionally
// NOT wrapped — they require an admin JWT and are not used by the client.
//
// Backend route map (all under the `/api/v1` prefix except health probes):
//   POST /api/v1/auth/signup            -> { user, token }            (201)
//   POST /api/v1/auth/login             -> { user, token }            (200)
//   POST /api/v1/auth/forgot            -> { message }                (200)
//   POST /api/v1/activate               -> { token, device, license, plan } (200)
//   POST /api/v1/devices/register       -> { device }                 (201)
//   POST /api/v1/devices/:id/heartbeat  -> { device, quota, sessionStopped }
//   POST /api/v1/sessions/start         -> { session, quota }         (201)
//   POST /api/v1/sessions/stop          -> { session }                (200)
//   GET  /health                        -> { status, time }
//   GET  /ready                         -> { status }
//
// Error shape (any non-2xx): { "error": { "code", "message", "details"? } }
//
// NOTE on auth: the client-facing routes above are currently public (no JWT
// required by the server). activate / login / signup nonetheless RETURN a JWT.
// This client stores that token and sends it as `Authorization: Bearer <token>`
// on every subsequent request, which is harmless today and forward-compatible
// if those routes are later gated. The admin surface is out of scope.

import 'dart:convert';
import 'package:http/http.dart' as http;

/// Base URL of the OmlyDesk API. In the RustDesk build this should mirror the
/// compile-time `API_SERVER` / `OMLYDESK_API_SERVER` value (see BRANDING.md).
/// No trailing slash.
const String apiServer = 'https://api.omly.finance';

/// Version prefix every API route is mounted under (see src/app.ts).
const String _apiPrefix = '/api/v1';

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/// Thrown for any non-2xx response. Mirrors the server's stable error shape
/// `{ error: { code, message, details? } }`. For transport/parse failures the
/// [code] is a synthetic value (e.g. `network_error`).
class LicenseApiException implements Exception {
  final int statusCode;
  final String code;
  final String message;
  final dynamic details;

  LicenseApiException({
    required this.statusCode,
    required this.code,
    required this.message,
    this.details,
  });

  /// `true` when the daily free-plan quota is exhausted
  /// (server code `daily_quota_exceeded`).
  bool get isDailyQuotaExceeded => code == 'daily_quota_exceeded';

  /// `true` when the license's device limit is reached (`device_limit_reached`).
  bool get isDeviceLimitReached => code == 'device_limit_reached';

  /// `true` when the device has been blocked by an admin (`device_blocked`).
  bool get isDeviceBlocked => code == 'device_blocked';

  @override
  String toString() =>
      'LicenseApiException($statusCode $code: $message${details != null ? ' $details' : ''})';
}

// ---------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------

/// End-user account (password hash is never returned by the server).
class AccountUser {
  final String id;
  final String name;
  final String email;
  final String type; // 'client' | 'public'
  final String status; // 'pending' | 'active' | 'suspended'
  final String? planId;
  final DateTime? createdAt;

  AccountUser({
    required this.id,
    required this.name,
    required this.email,
    required this.type,
    required this.status,
    this.planId,
    this.createdAt,
  });

  factory AccountUser.fromJson(Map<String, dynamic> j) => AccountUser(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        email: j['email'] as String? ?? '',
        type: j['type'] as String? ?? 'public',
        status: j['status'] as String? ?? 'pending',
        planId: j['planId'] as String?,
        createdAt: _parseDate(j['createdAt']),
      );
}

/// A device row as serialized by the backend (camelCase Prisma fields).
class Device {
  final String id;
  final String deviceUid;
  final String name;
  final String os;
  final String? ip;
  final String? ownerUserId;
  final String? licenseId;
  final DateTime? lastSeen;
  final String status; // 'online' | 'offline' | 'pending' | 'blocked'
  final String? blockedReason;
  final DateTime? createdAt;

  Device({
    required this.id,
    required this.deviceUid,
    required this.name,
    required this.os,
    this.ip,
    this.ownerUserId,
    this.licenseId,
    this.lastSeen,
    required this.status,
    this.blockedReason,
    this.createdAt,
  });

  factory Device.fromJson(Map<String, dynamic> j) => Device(
        id: j['id'] as String,
        deviceUid: j['deviceUid'] as String? ?? '',
        name: j['name'] as String? ?? '',
        os: j['os'] as String? ?? '',
        ip: j['ip'] as String?,
        ownerUserId: j['ownerUserId'] as String?,
        licenseId: j['licenseId'] as String?,
        lastSeen: _parseDate(j['lastSeen']),
        status: j['status'] as String? ?? 'pending',
        blockedReason: j['blockedReason'] as String?,
        createdAt: _parseDate(j['createdAt']),
      );
}

/// A license row as serialized by the backend.
class License {
  final String id;
  final String code;
  final String? userId;
  final String planId;
  final int deviceLimit;
  final String status; // 'active' | 'expired' | 'suspended'
  final DateTime? expiresAt;
  final DateTime? createdAt;

  License({
    required this.id,
    required this.code,
    this.userId,
    required this.planId,
    required this.deviceLimit,
    required this.status,
    this.expiresAt,
    this.createdAt,
  });

  factory License.fromJson(Map<String, dynamic> j) => License(
        id: j['id'] as String,
        code: j['code'] as String? ?? '',
        userId: j['userId'] as String?,
        planId: j['planId'] as String? ?? '',
        deviceLimit: (j['deviceLimit'] as num?)?.toInt() ?? 0,
        status: j['status'] as String? ?? 'active',
        expiresAt: _parseDate(j['expiresAt']),
        createdAt: _parseDate(j['createdAt']),
      );
}

/// Plan summary returned inline by the /activate route.
/// `dailyMinutes` is null for unlimited plans; 60 for the `daily_free` plan.
class PlanSummary {
  final String id;
  final String key; // e.g. 'daily_free', 'client_free', 'basic', 'pro'
  final String name;
  final int deviceLimit;
  final int? dailyMinutes;

  PlanSummary({
    required this.id,
    required this.key,
    required this.name,
    required this.deviceLimit,
    this.dailyMinutes,
  });

  bool get isDailyLimited => dailyMinutes != null;

  factory PlanSummary.fromJson(Map<String, dynamic> j) => PlanSummary(
        id: j['id'] as String,
        key: j['key'] as String? ?? '',
        name: j['name'] as String? ?? '',
        deviceLimit: (j['deviceLimit'] as num?)?.toInt() ?? 0,
        dailyMinutes: (j['dailyMinutes'] as num?)?.toInt(),
      );
}

/// Per-day quota snapshot (returned by activate*, sessions/start, heartbeat).
/// For unlimited plans `limited == false` and the minute fields are null.
class QuotaInfo {
  final bool limited;
  final int? dailyMinutes;
  final int usedToday;
  final int? remaining;

  QuotaInfo({
    required this.limited,
    this.dailyMinutes,
    required this.usedToday,
    this.remaining,
  });

  /// `true` when a limited plan has no remaining minutes today.
  bool get isExhausted =>
      limited && remaining != null && remaining! <= 0;

  factory QuotaInfo.fromJson(Map<String, dynamic> j) => QuotaInfo(
        limited: j['limited'] as bool? ?? false,
        dailyMinutes: (j['dailyMinutes'] as num?)?.toInt(),
        usedToday: (j['usedToday'] as num?)?.toInt() ?? 0,
        remaining: (j['remaining'] as num?)?.toInt(),
      );
}

/// A remote-control session row.
class Session {
  final String id;
  final String deviceId;
  final DateTime? startedAt;
  final DateTime? endedAt;
  final int minutes;

  Session({
    required this.id,
    required this.deviceId,
    this.startedAt,
    this.endedAt,
    required this.minutes,
  });

  bool get isOpen => endedAt == null;

  factory Session.fromJson(Map<String, dynamic> j) => Session(
        id: j['id'] as String,
        deviceId: j['deviceId'] as String? ?? '',
        startedAt: _parseDate(j['startedAt']),
        endedAt: _parseDate(j['endedAt']),
        minutes: (j['minutes'] as num?)?.toInt() ?? 0,
      );
}

// ---- Composite response wrappers ----

/// Result of /auth/signup and /auth/login.
class AuthResult {
  final AccountUser user;
  final String token;
  AuthResult({required this.user, required this.token});
}

/// Result of /activate: carries a device-scoped JWT plus the bound entities.
class ActivationResult {
  final String token;
  final Device device;
  final License license;
  final PlanSummary plan;
  ActivationResult({
    required this.token,
    required this.device,
    required this.license,
    required this.plan,
  });
}

/// Result of a device heartbeat: refreshed device plus live quota, and whether
/// the server auto-stopped an in-progress session because the quota ran out.
class HeartbeatResult {
  final Device device;
  final QuotaInfo quota;
  final bool sessionStopped;
  HeartbeatResult({
    required this.device,
    required this.quota,
    required this.sessionStopped,
  });
}

/// Result of /sessions/start: the open session plus the current quota.
class SessionStartResult {
  final Session session;
  final QuotaInfo quota;
  SessionStartResult({required this.session, required this.quota});
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

/// Typed HTTP client for the OmlyDesk license server.
///
/// Holds an in-memory JWT once the client authenticates (login/signup) or
/// activates a license. Inject a token-persistence callback via [onToken] to
/// store it (e.g. in RustDesk's config) and pass a saved token to [setToken]
/// on startup.
class LicenseApi {
  /// Base URL without trailing slash. Defaults to [apiServer].
  final String baseUrl;

  /// Underlying HTTP client (injectable for tests).
  final http.Client _http;

  /// Called whenever the stored token changes (new token or cleared -> null).
  final void Function(String? token)? onToken;

  String? _token;

  LicenseApi({
    String? baseUrl,
    http.Client? httpClient,
    this.onToken,
  })  : baseUrl = (baseUrl ?? apiServer).replaceAll(RegExp(r'/+$'), ''),
        _http = httpClient ?? http.Client();

  /// The current JWT, if any.
  String? get token => _token;

  /// `true` if a JWT is held.
  bool get isAuthenticated => _token != null && _token!.isNotEmpty;

  /// Set (or restore) the JWT without a network call. Does not fire [onToken].
  void setToken(String? token) {
    _token = (token != null && token.isNotEmpty) ? token : null;
  }

  /// Clear the stored JWT (fires [onToken] with null).
  void clearToken() {
    _token = null;
    onToken?.call(null);
  }

  void _storeToken(String token) {
    _token = token;
    onToken?.call(token);
  }

  // ---- Auth ----

  /// POST /api/v1/auth/signup. Creates an end-user account and stores the JWT.
  /// [type] is optional; the server defaults self-signups to 'public'.
  Future<AuthResult> signup(
    String name,
    String email,
    String password, {
    String? type,
  }) async {
    final body = <String, dynamic>{
      'name': name,
      'email': email,
      'password': password,
      if (type != null) 'type': type,
    };
    final json = await _post('/auth/signup', body, auth: false);
    final result = AuthResult(
      user: AccountUser.fromJson(json['user'] as Map<String, dynamic>),
      token: json['token'] as String,
    );
    _storeToken(result.token);
    return result;
  }

  /// POST /api/v1/auth/login. Authenticates and stores the JWT.
  Future<AuthResult> login(String email, String password) async {
    final json = await _post(
      '/auth/login',
      {'email': email, 'password': password},
      auth: false,
    );
    final result = AuthResult(
      user: AccountUser.fromJson(json['user'] as Map<String, dynamic>),
      token: json['token'] as String,
    );
    _storeToken(result.token);
    return result;
  }

  /// POST /api/v1/auth/forgot. Always returns a generic message (no enumeration).
  Future<String> forgotPassword(String email) async {
    final json = await _post('/auth/forgot', {'email': email}, auth: false);
    return json['message'] as String? ?? '';
  }

  // ---- Activation ----

  /// POST /api/v1/activate. Binds [deviceUid] to the license [code] and stores
  /// the returned device-scoped JWT. Idempotent for an already-bound device.
  ///
  /// [os] and [name] describe this device (e.g. 'Windows 11', host name).
  Future<ActivationResult> activate(
    String code,
    String deviceUid, {
    required String os,
    required String name,
  }) async {
    final json = await _post(
      '/activate',
      {'code': code, 'device_uid': deviceUid, 'os': os, 'name': name},
      auth: false,
    );
    final result = ActivationResult(
      token: json['token'] as String,
      device: Device.fromJson(json['device'] as Map<String, dynamic>),
      license: License.fromJson(json['license'] as Map<String, dynamic>),
      plan: PlanSummary.fromJson(json['plan'] as Map<String, dynamic>),
    );
    _storeToken(result.token);
    return result;
  }

  // ---- Devices ----

  /// POST /api/v1/devices/register. Self-registers a device (created in
  /// `pending` status if new). [ip] is optional; the server uses the request
  /// IP when omitted. Returns the device, whose `id` is needed for heartbeats.
  Future<Device> registerDevice(
    String deviceUid, {
    required String name,
    required String os,
    String? ip,
  }) async {
    final json = await _post('/devices/register', {
      'device_uid': deviceUid,
      'name': name,
      'os': os,
      if (ip != null) 'ip': ip,
    });
    return Device.fromJson(json['device'] as Map<String, dynamic>);
  }

  /// POST /api/v1/devices/:id/heartbeat. Refreshes last-seen/status and runs
  /// server-side quota enforcement. [deviceId] is the device's DB id (from
  /// [registerDevice] or [activate]), NOT the RustDesk device_uid.
  ///
  /// If a limited device has exhausted its daily minutes the server stops its
  /// open session and reports `sessionStopped == true`.
  Future<HeartbeatResult> heartbeat(
    String deviceId, {
    String? status, // 'online' | 'offline'
    String? ip,
  }) async {
    final json = await _post('/devices/$deviceId/heartbeat', {
      if (status != null) 'status': status,
      if (ip != null) 'ip': ip,
    });
    return HeartbeatResult(
      device: Device.fromJson(json['device'] as Map<String, dynamic>),
      quota: QuotaInfo.fromJson(json['quota'] as Map<String, dynamic>),
      sessionStopped: json['sessionStopped'] as bool? ?? false,
    );
  }

  // ---- Sessions (daily-quota free plan) ----

  /// POST /api/v1/sessions/start. Opens (or returns the existing open) session
  /// for [deviceUid]. Throws [LicenseApiException] with code
  /// `daily_quota_exceeded` when the daily free plan is already used up, or
  /// `device_blocked` when the device is blocked.
  Future<SessionStartResult> startSession(String deviceUid) async {
    final json = await _post('/sessions/start', {'device_uid': deviceUid});
    return SessionStartResult(
      session: Session.fromJson(json['session'] as Map<String, dynamic>),
      quota: QuotaInfo.fromJson(json['quota'] as Map<String, dynamic>),
    );
  }

  /// POST /api/v1/sessions/stop. Closes [sessionId], recording elapsed minutes.
  /// Idempotent for an already-stopped session.
  Future<Session> stopSession(String sessionId) async {
    final json = await _post('/sessions/stop', {'session_id': sessionId});
    return Session.fromJson(json['session'] as Map<String, dynamic>);
  }

  // ---- Health probes (root-mounted, no /api/v1 prefix) ----

  /// GET /health. Liveness probe.
  Future<bool> health() async {
    try {
      final json = await _get('/health', prefixed: false);
      return json['status'] == 'ok';
    } catch (_) {
      return false;
    }
  }

  /// GET /ready. Readiness probe (DB reachable).
  Future<bool> ready() async {
    try {
      final json = await _get('/ready', prefixed: false);
      return json['status'] == 'ready';
    } catch (_) {
      return false;
    }
  }

  /// Dispose the underlying HTTP client.
  void close() => _http.close();

  // ---- internals ----

  Uri _uri(String path, {bool prefixed = true}) =>
      Uri.parse('$baseUrl${prefixed ? _apiPrefix : ''}$path');

  Map<String, String> _headers({bool auth = true}) => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (auth && isAuthenticated) 'Authorization': 'Bearer $_token',
      };

  Future<Map<String, dynamic>> _post(
    String path,
    Map<String, dynamic> body, {
    bool auth = true,
    bool prefixed = true,
  }) async {
    http.Response res;
    try {
      res = await _http.post(
        _uri(path, prefixed: prefixed),
        headers: _headers(auth: auth),
        body: jsonEncode(body),
      );
    } catch (e) {
      throw LicenseApiException(
        statusCode: 0,
        code: 'network_error',
        message: 'Network request failed: $e',
      );
    }
    return _decode(res);
  }

  Future<Map<String, dynamic>> _get(
    String path, {
    bool auth = true,
    bool prefixed = true,
  }) async {
    http.Response res;
    try {
      res = await _http.get(
        _uri(path, prefixed: prefixed),
        headers: _headers(auth: auth),
      );
    } catch (e) {
      throw LicenseApiException(
        statusCode: 0,
        code: 'network_error',
        message: 'Network request failed: $e',
      );
    }
    return _decode(res);
  }

  Map<String, dynamic> _decode(http.Response res) {
    Map<String, dynamic> json;
    try {
      json = res.body.isEmpty
          ? <String, dynamic>{}
          : jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      throw LicenseApiException(
        statusCode: res.statusCode,
        code: 'bad_response',
        message: 'Non-JSON response (HTTP ${res.statusCode})',
      );
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return json;
    }

    // Stable server error shape: { error: { code, message, details? } }.
    final err = json['error'];
    if (err is Map<String, dynamic>) {
      throw LicenseApiException(
        statusCode: res.statusCode,
        code: err['code'] as String? ?? 'error',
        message: err['message'] as String? ?? 'Request failed',
        details: err['details'],
      );
    }
    throw LicenseApiException(
      statusCode: res.statusCode,
      code: 'error',
      message: 'Request failed (HTTP ${res.statusCode})',
    );
  }
}

DateTime? _parseDate(dynamic v) {
  if (v == null) return null;
  if (v is String && v.isNotEmpty) return DateTime.tryParse(v);
  return null;
}
