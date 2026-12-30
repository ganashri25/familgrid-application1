import 'dart:convert';
import 'package:http/http.dart' as http;

class AuthUser {
  final String id;
  final String email;
  final String fullName;
  final bool isActive;

  AuthUser({
    required this.id,
    required this.email,
    required this.fullName,
    required this.isActive,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: json['id']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      fullName: json['fullName']?.toString() ?? '',
      isActive: json['isActive'] == true,
    );
  }
}

class AuthResult {
  final String message;
  final String token;
  final String expiresAt;
  final AuthUser user;

  AuthResult({
    required this.message,
    required this.token,
    required this.expiresAt,
    required this.user,
  });

  factory AuthResult.fromJson(Map<String, dynamic> json) {
    return AuthResult(
      message: json['message']?.toString() ?? '',
      token: json['token']?.toString() ?? '',
      expiresAt: json['expiresAt']?.toString() ?? '',
      user: AuthUser.fromJson(json['user'] as Map<String, dynamic>),
    );
  }
}

class AuthMessage {
  final String message;
  final String? devResetToken;

  AuthMessage({required this.message, this.devResetToken});

  factory AuthMessage.fromJson(Map<String, dynamic> json) {
    return AuthMessage(
      message: json['message']?.toString() ?? '',
      devResetToken: json['devResetToken']?.toString(),
    );
  }
}

class AuthService {
  final String baseUrl;

  AuthService({required this.baseUrl});

  Map<String, dynamic> _decodeOrThrow(http.Response res) {
    Map<String, dynamic> body = {};
    try {
      body = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      body = {};
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception(
        body['error']?.toString() ?? 'Request failed (HTTP ${res.statusCode})',
      );
    }
    return body;
  }

  Future<AuthResult> signup({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/signup'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'fullName': fullName,
        'email': email,
        'password': password,
      }),
    );
    return AuthResult.fromJson(_decodeOrThrow(res));
  }

  Future<AuthResult> login({
    required String email,
    required String password,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    return AuthResult.fromJson(_decodeOrThrow(res));
  }

  Future<AuthMessage> logout(String token) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/logout'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );
    return AuthMessage.fromJson(_decodeOrThrow(res));
  }

  Future<AuthMessage> forgotPassword(String email) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/forgot-password'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email}),
    );
    return AuthMessage.fromJson(_decodeOrThrow(res));
  }

  Future<AuthMessage> resetPassword({
    required String token,
    required String newPassword,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/reset-password'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'token': token, 'newPassword': newPassword}),
    );
    return AuthMessage.fromJson(_decodeOrThrow(res));
  }
}
