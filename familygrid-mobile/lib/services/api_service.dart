import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/api_models.dart';

class ApiService {
  // 10.0.2.2 reaches the host machine's localhost from the Android Emulator.
  // Change this in Settings when running on a physical device or iOS Simulator.
  static const String defaultBaseUrl = 'http://10.0.2.2:8080';

  final String baseUrl;

  ApiService({this.baseUrl = defaultBaseUrl});

  Future<HealthResponse> getHealth() async {
    final response = await http.get(Uri.parse('$baseUrl/api/health'));
    if (response.statusCode != 200) {
      throw Exception('HTTP ${response.statusCode}: ${response.body}');
    }
    return HealthResponse.fromJson(
      jsonDecode(response.body) as Map<String, dynamic>,
    );
  }

  Future<MembersResponse> getMembers() async {
    final response = await http.get(Uri.parse('$baseUrl/api/members'));
    if (response.statusCode != 200) {
      throw Exception('HTTP ${response.statusCode}: ${response.body}');
    }
    return MembersResponse.fromJson(
      jsonDecode(response.body) as Map<String, dynamic>,
    );
  }

  Future<EventsResponse> getEvents() async {
    final response = await http.get(Uri.parse('$baseUrl/api/events'));
    if (response.statusCode != 200) {
      throw Exception('HTTP ${response.statusCode}: ${response.body}');
    }
    return EventsResponse.fromJson(
      jsonDecode(response.body) as Map<String, dynamic>,
    );
  }
}
