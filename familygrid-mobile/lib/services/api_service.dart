import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/api_models.dart';

class ApiService {
  static const String defaultBaseUrl = 'http://10.0.2.2:8080';

  final String baseUrl;
  final String? token;

  ApiService({this.baseUrl = defaultBaseUrl, this.token});

  Map<String, String> _headers() {
    final map = <String, String>{'Content-Type': 'application/json'};
    if (token != null && token!.isNotEmpty) {
      map['Authorization'] = 'Bearer $token';
    }
    return map;
  }

  dynamic _decodeOrThrow(http.Response res) {
    dynamic body;
    try {
      body = res.body.isNotEmpty ? jsonDecode(res.body) : null;
    } catch (_) {
      body = null;
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final err = (body is Map<String, dynamic> && body['error'] != null)
          ? body['error'].toString()
          : 'Request failed (HTTP ${res.statusCode})';
      throw Exception(err);
    }
    return body;
  }

  Future<HealthResponse> getHealth() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/health'),
      headers: _headers(),
    );
    return HealthResponse.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  // Members
  Future<MembersResponse> getMembers() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/members'),
      headers: _headers(),
    );
    return MembersResponse.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<FamilyMember> createMember({
    required String userId,
    required String fullName,
    String relationship = 'member',
    String? gender,
    String? birthDate,
    String? email,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/members'),
      headers: _headers(),
      body: jsonEncode({
        'userId': userId,
        'fullName': fullName,
        'relationship': relationship,
        'gender': gender,
        'birthDate': birthDate,
        'email': email,
      }),
    );
    return FamilyMember.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<FamilyMember> updateMember({
    required String id,
    required String fullName,
    String relationship = 'member',
    String? gender,
    String? birthDate,
    String? email,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/members/$id'),
      headers: _headers(),
      body: jsonEncode({
        'fullName': fullName,
        'relationship': relationship,
        'gender': gender,
        'birthDate': birthDate,
        'email': email,
      }),
    );
    return FamilyMember.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deleteMember(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/members/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }

  // Brands
  Future<List<Brand>> getBrands() async {
    final res = await http.get(
      Uri.parse('$baseUrl/api/brands'),
      headers: _headers(),
    );
    final list = _decodeOrThrow(res) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(Brand.fromJson)
        .toList();
  }

  Future<Brand> createBrand({
    required String name,
    String category = 'general',
    String? countryCode,
    String? websiteUrl,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/brands'),
      headers: _headers(),
      body: jsonEncode({
        'name': name,
        'category': category,
        'countryCode': countryCode,
        'websiteUrl': websiteUrl,
      }),
    );
    return Brand.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<Brand> updateBrand({
    required String id,
    required String name,
    String category = 'general',
    String? countryCode,
    String? websiteUrl,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/brands/$id'),
      headers: _headers(),
      body: jsonEncode({
        'name': name,
        'category': category,
        'countryCode': countryCode,
        'websiteUrl': websiteUrl,
      }),
    );
    return Brand.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deleteBrand(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/brands/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }

  // Measurements
  Future<List<Measurement>> getMeasurements({String? memberId}) async {
    final uri = memberId == null
        ? Uri.parse('$baseUrl/api/measurements')
        : Uri.parse('$baseUrl/api/measurements?memberId=$memberId');
    final res = await http.get(uri, headers: _headers());
    final list = _decodeOrThrow(res) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(Measurement.fromJson)
        .toList();
  }

  Future<Measurement> createMeasurement({
    required String familyMemberId,
    required String category,
    required String measurementType,
    required double value,
    required String unit,
    String source = 'manual',
    String? notes,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/measurements'),
      headers: _headers(),
      body: jsonEncode({
        'familyMemberId': familyMemberId,
        'category': category,
        'measurementType': measurementType,
        'value': value,
        'unit': unit,
        'source': source,
        'notes': notes,
      }),
    );
    return Measurement.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deleteMeasurement(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/measurements/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }

  Future<Measurement> updateMeasurement({
    required String id,
    required String category,
    required String measurementType,
    required double value,
    required String unit,
    String source = 'manual',
    String? notes,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/measurements/$id'),
      headers: _headers(),
      body: jsonEncode({
        'category': category,
        'measurementType': measurementType,
        'value': value,
        'unit': unit,
        'source': source,
        'notes': notes,
      }),
    );
    return Measurement.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  // Sizes
  Future<List<SavedSize>> getSizes({String? memberId}) async {
    final uri = memberId == null
        ? Uri.parse('$baseUrl/api/sizes')
        : Uri.parse('$baseUrl/api/sizes?memberId=$memberId');
    final res = await http.get(uri, headers: _headers());
    final list = _decodeOrThrow(res) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(SavedSize.fromJson)
        .toList();
  }

  Future<SavedSize> createSize({
    required String familyMemberId,
    required String brandId,
    required String category,
    required String sizeLabel,
    String fitPreference = 'regular',
    String confidence = 'verified',
    String? notes,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/sizes'),
      headers: _headers(),
      body: jsonEncode({
        'familyMemberId': familyMemberId,
        'brandId': brandId,
        'category': category,
        'sizeLabel': sizeLabel,
        'fitPreference': fitPreference,
        'confidence': confidence,
        'notes': notes,
      }),
    );
    return SavedSize.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<SavedSize> updateSize({
    required String id,
    required String brandId,
    required String category,
    required String sizeLabel,
    String fitPreference = 'regular',
    String confidence = 'verified',
    String? notes,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/sizes/$id'),
      headers: _headers(),
      body: jsonEncode({
        'brandId': brandId,
        'category': category,
        'sizeLabel': sizeLabel,
        'fitPreference': fitPreference,
        'confidence': confidence,
        'notes': notes,
      }),
    );
    return SavedSize.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deleteSize(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/sizes/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }

  // Purchases
  Future<List<Purchase>> getPurchases({String? memberId}) async {
    final uri = memberId == null
        ? Uri.parse('$baseUrl/api/purchases')
        : Uri.parse('$baseUrl/api/purchases?memberId=$memberId');
    final res = await http.get(uri, headers: _headers());
    final list = _decodeOrThrow(res) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(Purchase.fromJson)
        .toList();
  }

  Future<Purchase> createPurchase({
    required String familyMemberId,
    String? brandId,
    required String itemName,
    required String category,
    String? sizeLabel,
    double? price,
    String currency = 'USD',
    String? purchasedAt,
    String? storeName,
    String status = 'kept',
    String? notes,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/purchases'),
      headers: _headers(),
      body: jsonEncode({
        'familyMemberId': familyMemberId,
        'brandId': brandId,
        'itemName': itemName,
        'category': category,
        'sizeLabel': sizeLabel,
        'price': price,
        'currency': currency,
        'purchasedAt': purchasedAt,
        'storeName': storeName,
        'status': status,
        'notes': notes,
      }),
    );
    return Purchase.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<Purchase> updatePurchase({
    required String id,
    String? brandId,
    required String itemName,
    required String category,
    String? sizeLabel,
    double? price,
    String currency = 'USD',
    String? purchasedAt,
    String? storeName,
    String status = 'kept',
    String? notes,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/purchases/$id'),
      headers: _headers(),
      body: jsonEncode({
        'brandId': brandId,
        'itemName': itemName,
        'category': category,
        'sizeLabel': sizeLabel,
        'price': price,
        'currency': currency,
        'purchasedAt': purchasedAt,
        'storeName': storeName,
        'status': status,
        'notes': notes,
      }),
    );
    return Purchase.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deletePurchase(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/purchases/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }

  // Notes
  Future<List<NoteItem>> getNotes({String? memberId}) async {
    final uri = memberId == null
        ? Uri.parse('$baseUrl/api/notes')
        : Uri.parse('$baseUrl/api/notes?memberId=$memberId');
    final res = await http.get(uri, headers: _headers());
    final list = _decodeOrThrow(res) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(NoteItem.fromJson)
        .toList();
  }

  Future<NoteItem> createNote({
    required String userId,
    String? familyMemberId,
    String? title,
    required String content,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/notes'),
      headers: _headers(),
      body: jsonEncode({
        'userId': userId,
        'familyMemberId': familyMemberId,
        'title': title,
        'content': content,
      }),
    );
    return NoteItem.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<NoteItem> updateNote({
    required String id,
    String? familyMemberId,
    String? title,
    required String content,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl/api/notes/$id'),
      headers: _headers(),
      body: jsonEncode({
        'familyMemberId': familyMemberId,
        'title': title,
        'content': content,
      }),
    );
    return NoteItem.fromJson(_decodeOrThrow(res) as Map<String, dynamic>);
  }

  Future<void> deleteNote(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/api/notes/$id'),
      headers: _headers(),
    );
    _decodeOrThrow(res);
  }
}
