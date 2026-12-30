import 'package:flutter/material.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';

enum _AuthMode { login, signup, forgot, reset }

class AuthScreen extends StatefulWidget {
  final String apiBaseUrl;
  final bool startInSignup;
  final VoidCallback? onBackToWelcome;
  final ValueChanged<AuthResult> onAuthenticated;

  const AuthScreen({
    super.key,
    required this.apiBaseUrl,
    this.startInSignup = false,
    this.onBackToWelcome,
    required this.onAuthenticated,
  });

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  late _AuthMode _mode;

  @override
  void initState() {
    super.initState();
    _mode = widget.startInSignup ? _AuthMode.signup : _AuthMode.login;
  }
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmPasswordCtrl = TextEditingController();
  final _tokenCtrl = TextEditingController();
  final _newPasswordCtrl = TextEditingController();
  final _confirmNewPasswordCtrl = TextEditingController();

  bool _loading = false;
  bool _showPassword = false;
  bool _showConfirmPassword = false;
  bool _showNewPassword = false;
  bool _showConfirmNewPassword = false;
  String? _error;
  String? _success;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmPasswordCtrl.dispose();
    _tokenCtrl.dispose();
    _newPasswordCtrl.dispose();
    _confirmNewPasswordCtrl.dispose();
    super.dispose();
  }

  void _setMode(_AuthMode mode) {
    setState(() {
      _mode = mode;
      _error = null;
      _success = null;
    });
  }

  Future<void> _submit() async {
    setState(() {
      _error = null;
      _success = null;
    });

    if (_mode == _AuthMode.login) {
      final emailRegex = RegExp(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
      if (!emailRegex.hasMatch(_emailCtrl.text.trim())) {
        setState(() => _error = 'Please enter a valid email address.');
        return;
      }
      if (_passwordCtrl.text.isEmpty) {
        setState(() => _error = 'Please enter your password.');
        return;
      }
    }

    if (_mode == _AuthMode.signup) {
      if (_nameCtrl.text.trim().length < 2) {
        setState(() => _error = 'Full name must be at least 2 characters.');
        return;
      }
      final emailRegex = RegExp(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
      if (!emailRegex.hasMatch(_emailCtrl.text.trim())) {
        setState(() => _error = 'Please enter a valid email address.');
        return;
      }
      final pw = _passwordCtrl.text;
      if (pw.length < 8 || !RegExp(r'[A-Za-z]').hasMatch(pw) || !RegExp(r'\d').hasMatch(pw)) {
        setState(() => _error = 'Password must be at least 8 characters and include letters and numbers.');
        return;
      }
      if (pw != _confirmPasswordCtrl.text) {
        setState(() => _error = 'Password and Confirm Password do not match.');
        return;
      }
    }

    if (_mode == _AuthMode.forgot) {
      final emailRegex = RegExp(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
      if (!emailRegex.hasMatch(_emailCtrl.text.trim())) {
        setState(() => _error = 'Please enter a valid email address.');
        return;
      }
    }

    if (_mode == _AuthMode.reset) {
      if (_tokenCtrl.text.trim().length < 16) {
        setState(() => _error = 'Please enter a valid reset token.');
        return;
      }
      final pw = _newPasswordCtrl.text;
      if (pw.length < 8 || !RegExp(r'[A-Za-z]').hasMatch(pw) || !RegExp(r'\d').hasMatch(pw)) {
        setState(() => _error = 'New password must be at least 8 characters and include letters and numbers.');
        return;
      }
      if (pw != _confirmNewPasswordCtrl.text) {
        setState(() => _error = 'New Password and Confirm New Password do not match.');
        return;
      }
    }

    setState(() {
      _loading = true;
    });
    final service = AuthService(baseUrl: widget.apiBaseUrl);
    try {
      if (_mode == _AuthMode.login) {
        final result = await service.login(
          email: _emailCtrl.text.trim(),
          password: _passwordCtrl.text,
        );
        widget.onAuthenticated(result);
      } else if (_mode == _AuthMode.signup) {
        final result = await service.signup(
          fullName: _nameCtrl.text.trim(),
          email: _emailCtrl.text.trim(),
          password: _passwordCtrl.text,
        );
        widget.onAuthenticated(result);
      } else if (_mode == _AuthMode.forgot) {
        final result = await service.forgotPassword(_emailCtrl.text.trim());
        setState(() {
          _success = result.devResetToken != null
              ? '${result.message} Dev token: ${result.devResetToken}'
              : result.message;
          if (result.devResetToken != null) {
            _tokenCtrl.text = result.devResetToken!;
          }
        });
      } else {
        final result = await service.resetPassword(
          token: _tokenCtrl.text.trim(),
          newPassword: _newPasswordCtrl.text,
        );
        setState(() {
          _success = result.message;
          _passwordCtrl.clear();
          _newPasswordCtrl.clear();
          _confirmNewPasswordCtrl.clear();
          _tokenCtrl.clear();
          _mode = _AuthMode.login;
        });
      }
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'FamilyGrid',
                      style: TextStyle(
                        color: AppTheme.navy,
                        fontSize: 24,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'Secure JWT Account Access',
                      style: TextStyle(
                        color: AppTheme.teal,
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _tab('Login', _AuthMode.login),
                        _tab('Sign Up', _AuthMode.signup),
                        _tab('Forgot', _AuthMode.forgot),
                        _tab('Reset', _AuthMode.reset),
                      ],
                    ),
                    const SizedBox(height: 14),
                    if (_error != null) _banner(_error!, isError: true),
                    if (_success != null) _banner(_success!, isError: false),
                    if (_mode == _AuthMode.signup) ...[
                      TextField(
                        controller: _nameCtrl,
                        decoration: const InputDecoration(labelText: 'Full Name'),
                      ),
                      const SizedBox(height: 10),
                    ],
                    if (_mode != _AuthMode.reset) ...[
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(labelText: 'Email'),
                      ),
                      const SizedBox(height: 10),
                    ],
                    if (_mode == _AuthMode.login || _mode == _AuthMode.signup) ...[
                      TextField(
                        controller: _passwordCtrl,
                        obscureText: !_showPassword,
                        decoration: InputDecoration(
                          labelText: 'Password',
                          suffixIcon: IconButton(
                            tooltip: _showPassword ? 'Hide password' : 'Show password',
                            icon: Icon(
                              _showPassword ? Icons.visibility_off : Icons.visibility,
                              color: AppTheme.teal,
                            ),
                            onPressed: () => setState(() => _showPassword = !_showPassword),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    if (_mode == _AuthMode.signup) ...[
                      TextField(
                        controller: _confirmPasswordCtrl,
                        obscureText: !_showConfirmPassword,
                        decoration: InputDecoration(
                          labelText: 'Confirm Password',
                          suffixIcon: IconButton(
                            tooltip: _showConfirmPassword ? 'Hide confirm password' : 'Show confirm password',
                            icon: Icon(
                              _showConfirmPassword ? Icons.visibility_off : Icons.visibility,
                              color: AppTheme.teal,
                            ),
                            onPressed: () => setState(() => _showConfirmPassword = !_showConfirmPassword),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                    ] else if (_mode == _AuthMode.login) ...[
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () => _setMode(_AuthMode.forgot),
                          child: const Text(
                            'Forgot Password?',
                            style: TextStyle(
                              color: AppTheme.teal,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ),
                    ],
                    if (_mode == _AuthMode.reset) ...[
                      TextField(
                        controller: _tokenCtrl,
                        decoration: const InputDecoration(labelText: 'Reset Token'),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _newPasswordCtrl,
                        obscureText: !_showNewPassword,
                        decoration: InputDecoration(
                          labelText: 'New Password',
                          suffixIcon: IconButton(
                            tooltip: _showNewPassword ? 'Hide new password' : 'Show new password',
                            icon: Icon(
                              _showNewPassword ? Icons.visibility_off : Icons.visibility,
                              color: AppTheme.teal,
                            ),
                            onPressed: () => setState(() => _showNewPassword = !_showNewPassword),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _confirmNewPasswordCtrl,
                        obscureText: !_showConfirmNewPassword,
                        decoration: InputDecoration(
                          labelText: 'Confirm New Password',
                          suffixIcon: IconButton(
                            tooltip: _showConfirmNewPassword ? 'Hide confirm new password' : 'Show confirm new password',
                            icon: Icon(
                              _showConfirmNewPassword ? Icons.visibility_off : Icons.visibility,
                              color: AppTheme.teal,
                            ),
                            onPressed: () => setState(() => _showConfirmNewPassword = !_showConfirmNewPassword),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    ElevatedButton(
                      onPressed: _loading ? null : _submit,
                      child: _loading
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : Text(
                              _mode == _AuthMode.login
                                  ? 'Login'
                                  : _mode == _AuthMode.signup
                                      ? 'Create Account'
                                      : _mode == _AuthMode.forgot
                                          ? 'Request Reset Link'
                                          : 'Reset Password',
                            ),
                    ),
                    if (_mode == _AuthMode.login) ...[
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Text(
                            "Don't have an account?",
                            style: TextStyle(
                              color: AppTheme.textSecondary,
                              fontSize: 13,
                            ),
                          ),
                          TextButton(
                            onPressed: () => _setMode(_AuthMode.signup),
                            child: const Text(
                              'Sign Up',
                              style: TextStyle(
                                color: AppTheme.teal,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                    if (_mode == _AuthMode.forgot)
                      TextButton(
                        onPressed: () => _setMode(_AuthMode.reset),
                        child: const Text(
                          'Have a reset token? Reset Password',
                          style: TextStyle(
                            color: AppTheme.teal,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    if (_mode == _AuthMode.forgot || _mode == _AuthMode.reset)
                      TextButton(
                        onPressed: () => _setMode(_AuthMode.login),
                        child: const Text(
                          '← Back to Login',
                          style: TextStyle(
                            color: AppTheme.teal,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    if (widget.onBackToWelcome != null) ...[
                      const SizedBox(height: 8),
                      TextButton(
                        onPressed: widget.onBackToWelcome,
                        child: const Text(
                          '← Back to Welcome',
                          style: TextStyle(
                            color: AppTheme.teal,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _tab(String label, _AuthMode mode) {
    final active = _mode == mode;
    return ChoiceChip(
      label: Text(label),
      selected: active,
      selectedColor: AppTheme.navy,
      backgroundColor: AppTheme.cream,
      labelStyle: TextStyle(
        color: active ? AppTheme.mint : AppTheme.navy,
        fontWeight: active ? FontWeight.w600 : FontWeight.w500,
      ),
      onSelected: (_) => _setMode(mode),
    );
  }

  Widget _banner(String text, {required bool isError}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isError ? AppTheme.softCoralBg : AppTheme.softMintBg,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: isError ? AppTheme.coral : AppTheme.teal,
          width: 1.5,
        ),
      ),
      child: Text(
        text,
        style: const TextStyle(
          color: AppTheme.navy,
          fontSize: 13,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }
}
