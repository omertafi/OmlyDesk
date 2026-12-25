// OmlyDesk — Activation screen (activate code / sign-up / login)
//
// SCAFFOLDING: this file is intended to be integrated into the RustDesk
// `flutter/lib` tree (e.g. as `lib/omly/activation/activation_screen.dart`).
// It is a standalone, self-contained drop-in and does NOT depend on any
// RustDesk internals. It references a `LicenseApi` service that is assumed to
// exist elsewhere in the app with the methods used below; LicenseApi is NOT
// implemented here. Fonts (Alata, Jost, Tajawal) and colors come from
// `../omly_theme.dart`.
//
// by OMLY Accounting & Bookkeeping · omly.finance

import 'package:flutter/material.dart';

import 'omly_theme.dart';
import 'license_model.dart';
// The LicenseApi service already exists in the project; this screen only
// references it (activate / signup / login) and does NOT implement it.
import 'license_api.dart';

class ActivationScreen extends StatefulWidget {
  const ActivationScreen({
    super.key,
    required this.api,
    required this.deviceUid,
    required this.deviceOs,
    required this.deviceName,
    this.onActivated,
    this.onLoggedIn,
  });

  /// The license/account backend. Not implemented here.
  final LicenseApi api;

  /// Stable unique id of this device, passed to [LicenseApi.activate].
  final String deviceUid;

  /// OS string of this device (e.g. 'Windows 11'), passed to activate().
  final String deviceOs;

  /// Human-readable device/host name, passed to activate().
  final String deviceName;

  /// Called after a successful code activation.
  final VoidCallback? onActivated;

  /// Called after a successful login.
  final VoidCallback? onLoggedIn;

  @override
  State<ActivationScreen> createState() => _ActivationScreenState();
}

class _ActivationScreenState extends State<ActivationScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabs = TabController(length: 3, vsync: this);

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const _BrandMark(),
                  const SizedBox(height: 24),
                  Card(
                    child: Column(
                      children: [
                        TabBar(
                          controller: _tabs,
                          tabs: const [
                            Tab(text: 'Activate'),
                            Tab(text: 'Sign up'),
                            Tab(text: 'Login'),
                          ],
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(20, 22, 20, 22),
                          child: _TabBody(
                            tabs: _tabs,
                            children: [
                              _ActivateTab(
                                api: widget.api,
                                deviceUid: widget.deviceUid,
                                deviceOs: widget.deviceOs,
                                deviceName: widget.deviceName,
                                onSuccess: widget.onActivated,
                              ),
                              _SignupTab(api: widget.api),
                              _LoginTab(
                                api: widget.api,
                                onSuccess: widget.onLoggedIn,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const OmlyFooter(),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Keeps each tab's form mounted (preserving its state) while showing only the
/// active one, and sizes the card to the active tab.
class _TabBody extends StatelessWidget {
  const _TabBody({required this.tabs, required this.children});

  final TabController tabs;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: tabs,
      builder: (context, _) {
        return AnimatedSize(
          duration: const Duration(milliseconds: 180),
          curve: Curves.easeOut,
          alignment: Alignment.topCenter,
          child: IndexedStack(
            index: tabs.index,
            sizing: StackFit.loose,
            children: [
              for (int i = 0; i < children.length; i++)
                // Keep off-screen tabs in the tree but out of layout size.
                Offstage(offstage: tabs.index != i, child: children[i]),
            ],
          ),
        );
      },
    );
  }
}

class _BrandMark extends StatelessWidget {
  const _BrandMark();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: OmlyColors.walnut,
            borderRadius: BorderRadius.circular(16),
          ),
          alignment: Alignment.center,
          child: const Text(
            'OD',
            style: TextStyle(
              fontFamily: OmlyFonts.heading,
              fontSize: 22,
              color: OmlyColors.white,
            ),
          ),
        ),
        const SizedBox(height: 14),
        const Text(
          'OmlyDesk',
          style: TextStyle(
            fontFamily: OmlyFonts.heading,
            fontSize: 24,
            color: OmlyColors.espresso,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Secure remote access',
          style: TextStyle(
            fontFamily: OmlyFonts.body,
            fontSize: 13,
            color: OmlyColors.muted,
          ),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------------------------
// Tab (a): Activate a device with a code.
// ---------------------------------------------------------------------------
class _ActivateTab extends StatefulWidget {
  const _ActivateTab({
    required this.api,
    required this.deviceUid,
    required this.deviceOs,
    required this.deviceName,
    this.onSuccess,
  });

  final LicenseApi api;
  final String deviceUid;
  final String deviceOs;
  final String deviceName;
  final VoidCallback? onSuccess;

  @override
  State<_ActivateTab> createState() => _ActivateTabState();
}

class _ActivateTabState extends State<_ActivateTab> {
  final _formKey = GlobalKey<FormState>();
  final _codeCtrl = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      // Route through LicenseModel so the model's license/plan state updates
      // (drives the connect() gate's `isActivatedUnlimited`).
      await licenseModel.activateCode(_codeCtrl.text.trim());
      if (!mounted) return;
      widget.onSuccess?.call();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Device activated.')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = _friendly(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OmlyHeading(
            'Activate this device',
            subtitle: 'Enter the activation code provided by your administrator.',
          ),
          const SizedBox(height: 18),
          TextFormField(
            controller: _codeCtrl,
            enabled: !_busy,
            textInputAction: TextInputAction.done,
            textCapitalization: TextCapitalization.characters,
            autocorrect: false,
            decoration: const InputDecoration(
              labelText: 'Activation code',
              hintText: 'XXXX-XXXX-XXXX',
            ),
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Enter a code' : null,
            onFieldSubmitted: (_) => _submit(),
          ),
          if (_error != null) _ErrorText(_error!),
          const SizedBox(height: 18),
          _SubmitButton(
            label: 'Activate',
            busy: _busy,
            onPressed: _submit,
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Tab (b): Public sign-up (requires admin approval).
// ---------------------------------------------------------------------------
class _SignupTab extends StatefulWidget {
  const _SignupTab({required this.api});

  final LicenseApi api;

  @override
  State<_SignupTab> createState() => _SignupTabState();
}

class _SignupTabState extends State<_SignupTab> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _busy = false;
  bool _obscure = true;
  String? _error;
  bool _done = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.api.signup(
        _nameCtrl.text.trim(),
        _emailCtrl.text.trim(),
        _passCtrl.text,
      );
      if (!mounted) return;
      setState(() => _done = true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = _friendly(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_done) {
      return const _SignupSuccess();
    }
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OmlyHeading(
            'Create an account',
            subtitle: 'New accounts require administrator approval before use.',
          ),
          const SizedBox(height: 16),
          const _ApprovalNotice(),
          const SizedBox(height: 16),
          TextFormField(
            controller: _nameCtrl,
            enabled: !_busy,
            textInputAction: TextInputAction.next,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Full name'),
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Enter your name' : null,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _emailCtrl,
            enabled: !_busy,
            textInputAction: TextInputAction.next,
            keyboardType: TextInputType.emailAddress,
            autocorrect: false,
            decoration: const InputDecoration(labelText: 'Email'),
            validator: _validateEmail,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _passCtrl,
            enabled: !_busy,
            obscureText: _obscure,
            textInputAction: TextInputAction.done,
            decoration: InputDecoration(
              labelText: 'Password',
              suffixIcon: _RevealButton(
                obscured: _obscure,
                onPressed: () => setState(() => _obscure = !_obscure),
              ),
            ),
            validator: (v) => (v == null || v.length < 8)
                ? 'Use at least 8 characters'
                : null,
            onFieldSubmitted: (_) => _submit(),
          ),
          if (_error != null) _ErrorText(_error!),
          const SizedBox(height: 18),
          _SubmitButton(
            label: 'Create account',
            busy: _busy,
            onPressed: _submit,
          ),
        ],
      ),
    );
  }
}

class _ApprovalNotice extends StatelessWidget {
  const _ApprovalNotice();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: OmlyColors.linen,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: OmlyColors.hairline),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: const [
          Icon(Icons.verified_user_outlined,
              size: 18, color: OmlyColors.walnut),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              'After you sign up, an administrator must approve your account '
              'before you can sign in.',
              style: TextStyle(
                fontFamily: OmlyFonts.body,
                fontSize: 12.5,
                color: OmlyColors.ink,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SignupSuccess extends StatelessWidget {
  const _SignupSuccess();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: const [
        Icon(Icons.mark_email_read_outlined,
            size: 40, color: OmlyColors.success),
        SizedBox(height: 14),
        Text(
          'Account created',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: OmlyFonts.heading,
            fontSize: 20,
            color: OmlyColors.espresso,
          ),
        ),
        SizedBox(height: 8),
        Text(
          'Your account is pending administrator approval. You will be able to '
          'sign in once it has been approved.',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: OmlyFonts.body,
            fontSize: 13.5,
            color: OmlyColors.muted,
            height: 1.45,
          ),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------------------------
// Tab (c): Login.
// ---------------------------------------------------------------------------
class _LoginTab extends StatefulWidget {
  const _LoginTab({required this.api, this.onSuccess});

  final LicenseApi api;
  final VoidCallback? onSuccess;

  @override
  State<_LoginTab> createState() => _LoginTabState();
}

class _LoginTabState extends State<_LoginTab> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _busy = false;
  bool _obscure = true;
  String? _error;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.api.login(_emailCtrl.text.trim(), _passCtrl.text);
      if (!mounted) return;
      widget.onSuccess?.call();
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = _friendly(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OmlyHeading(
            'Welcome back',
            subtitle: 'Sign in with your approved account.',
          ),
          const SizedBox(height: 18),
          TextFormField(
            controller: _emailCtrl,
            enabled: !_busy,
            textInputAction: TextInputAction.next,
            keyboardType: TextInputType.emailAddress,
            autocorrect: false,
            decoration: const InputDecoration(labelText: 'Email'),
            validator: _validateEmail,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _passCtrl,
            enabled: !_busy,
            obscureText: _obscure,
            textInputAction: TextInputAction.done,
            decoration: InputDecoration(
              labelText: 'Password',
              suffixIcon: _RevealButton(
                obscured: _obscure,
                onPressed: () => setState(() => _obscure = !_obscure),
              ),
            ),
            validator: (v) =>
                (v == null || v.isEmpty) ? 'Enter your password' : null,
            onFieldSubmitted: (_) => _submit(),
          ),
          if (_error != null) _ErrorText(_error!),
          const SizedBox(height: 18),
          _SubmitButton(
            label: 'Login',
            busy: _busy,
            onPressed: _submit,
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Shared small widgets & helpers.
// ---------------------------------------------------------------------------
class _SubmitButton extends StatelessWidget {
  const _SubmitButton({
    required this.label,
    required this.busy,
    required this.onPressed,
  });

  final String label;
  final bool busy;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: busy ? null : onPressed,
      child: busy
          ? const SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(
                strokeWidth: 2.2,
                color: OmlyColors.white,
              ),
            )
          : Text(label),
    );
  }
}

class _RevealButton extends StatelessWidget {
  const _RevealButton({required this.obscured, required this.onPressed});

  final bool obscured;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: obscured ? 'Show password' : 'Hide password',
      icon: Icon(
        obscured ? Icons.visibility_outlined : Icons.visibility_off_outlined,
        size: 20,
        color: OmlyColors.muted,
      ),
      onPressed: onPressed,
    );
  }
}

class _ErrorText extends StatelessWidget {
  const _ErrorText(this.message);

  final String message;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.error_outline,
              size: 16, color: OmlyColors.terracotta),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontFamily: OmlyFonts.body,
                fontSize: 12.5,
                color: OmlyColors.terracotta,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

String? _validateEmail(String? v) {
  final value = v?.trim() ?? '';
  if (value.isEmpty) return 'Enter your email';
  final ok = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value);
  return ok ? null : 'Enter a valid email';
}

String _friendly(Object e) {
  if (e is LicenseApiException) {
    final m = e.message.trim();
    return m.isEmpty ? 'Something went wrong. Please try again.' : m;
  }
  final msg = e.toString().replaceFirst('Exception: ', '').trim();
  return msg.isEmpty ? 'Something went wrong. Please try again.' : msg;
}

/// Opens the OmlyDesk activation screen as a full-page route. Used from the
/// connection gate (daily-quota reached) and from settings. Wires the shared
/// LicenseApi + this device's identity in from [licenseModel].
Future<void> showOmlyActivation(BuildContext context) async {
  final api = await licenseModel.uiApi();
  final uid = await licenseModel.deviceUidPublic();
  final os = licenseModel.osStringPublic();
  if (!context.mounted) return;
  await Navigator.of(context).push(
    MaterialPageRoute(
      builder: (ctx) => ActivationScreen(
        api: api,
        deviceUid: uid,
        deviceOs: os,
        deviceName: uid,
        onActivated: () => Navigator.of(ctx).maybePop(),
        onLoggedIn: () => Navigator.of(ctx).maybePop(),
      ),
    ),
  );
}
