import 'package:flutter/foundation.dart';
import '../services/auth_service.dart';

class AuthState extends ChangeNotifier {
  // 10.0.2.2 reaches host machine's localhost from the Android Emulator.
  String _apiBaseUrl = 'http://10.0.2.2:8080';
  String? _token;
  AuthUser? _user;

  String get apiBaseUrl => _apiBaseUrl;
  String? get token => _token;
  AuthUser? get user => _user;
  bool get isAuthenticated => _token != null && _user != null;

  void updateApiBaseUrl(String nextUrl) {
    final cleaned = nextUrl.trim().replaceAll(RegExp(r'/+$'), '');
    if (cleaned.isEmpty || cleaned == _apiBaseUrl) return;
    _apiBaseUrl = cleaned;
    notifyListeners();
  }

  void setSession(AuthResult result) {
    _token = result.token;
    _user = result.user;
    notifyListeners();
  }

  Future<void> logout() async {
    final currentToken = _token;
    if (currentToken != null) {
      try {
        await AuthService(baseUrl: _apiBaseUrl).logout(currentToken);
      } catch (_) {
        // Clear local session even if backend is unreachable
      }
    }
    _token = null;
    _user = null;
    notifyListeners();
  }
}
