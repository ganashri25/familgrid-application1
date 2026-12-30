class HealthResponse {
  final String status;
  final String service;
  final String database;
  final String sslMode;
  final String message;
  final String timestamp;

  HealthResponse({
    required this.status,
    required this.service,
    required this.database,
    required this.sslMode,
    required this.message,
    required this.timestamp,
  });

  factory HealthResponse.fromJson(Map<String, dynamic> json) => HealthResponse(
        status: json['status']?.toString() ?? 'unknown',
        service: json['service']?.toString() ?? 'familygrid-backend',
        database: json['database']?.toString() ?? 'disconnected',
        sslMode: json['sslMode']?.toString() ?? 'unknown',
        message: json['message']?.toString() ?? '',
        timestamp: json['timestamp']?.toString() ?? '',
      );
}

class FamilyMember {
  final String id;
  final String userId;
  final String fullName;
  final String relationship;
  final String? gender;
  final String? birthDate;
  final String? email;

  FamilyMember({
    required this.id,
    required this.userId,
    required this.fullName,
    required this.relationship,
    this.gender,
    this.birthDate,
    this.email,
  });

  factory FamilyMember.fromJson(Map<String, dynamic> json) => FamilyMember(
        id: json['id']?.toString() ?? '',
        userId: json['userId']?.toString() ?? '',
        fullName: json['fullName']?.toString() ?? '',
        relationship: json['relationship']?.toString() ?? 'member',
        gender: json['gender']?.toString(),
        birthDate: json['birthDate']?.toString(),
        email: json['email']?.toString(),
      );
}

class MembersResponse {
  final String source;
  final List<FamilyMember> members;

  MembersResponse({required this.source, required this.members});

  factory MembersResponse.fromJson(Map<String, dynamic> json) {
    final list = (json['members'] as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .map(FamilyMember.fromJson)
        .toList();
    return MembersResponse(
      source: json['source']?.toString() ?? 'unknown',
      members: list,
    );
  }
}

class Brand {
  final String id;
  final String name;
  final String category;
  final String? countryCode;
  final String? websiteUrl;

  Brand({
    required this.id,
    required this.name,
    required this.category,
    this.countryCode,
    this.websiteUrl,
  });

  factory Brand.fromJson(Map<String, dynamic> json) => Brand(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        category: json['category']?.toString() ?? 'general',
        countryCode: json['countryCode']?.toString(),
        websiteUrl: json['websiteUrl']?.toString(),
      );
}

class Measurement {
  final String id;
  final String familyMemberId;
  final String category;
  final String measurementType;
  final double value;
  final String unit;
  final String source;
  final String? notes;

  Measurement({
    required this.id,
    required this.familyMemberId,
    required this.category,
    required this.measurementType,
    required this.value,
    required this.unit,
    required this.source,
    this.notes,
  });

  factory Measurement.fromJson(Map<String, dynamic> json) => Measurement(
        id: json['id']?.toString() ?? '',
        familyMemberId: json['familyMemberId']?.toString() ?? '',
        category: json['category']?.toString() ?? 'general',
        measurementType: json['measurementType']?.toString() ?? '',
        value: (json['value'] as num?)?.toDouble() ?? 0.0,
        unit: json['unit']?.toString() ?? 'cm',
        source: json['source']?.toString() ?? 'manual',
        notes: json['notes']?.toString(),
      );
}

class SavedSize {
  final String id;
  final String familyMemberId;
  final String brandId;
  final String category;
  final String sizeLabel;
  final String fitPreference;
  final String confidence;
  final String? notes;

  SavedSize({
    required this.id,
    required this.familyMemberId,
    required this.brandId,
    required this.category,
    required this.sizeLabel,
    required this.fitPreference,
    required this.confidence,
    this.notes,
  });

  factory SavedSize.fromJson(Map<String, dynamic> json) => SavedSize(
        id: json['id']?.toString() ?? '',
        familyMemberId: json['familyMemberId']?.toString() ?? '',
        brandId: json['brandId']?.toString() ?? '',
        category: json['category']?.toString() ?? 'tops',
        sizeLabel: json['sizeLabel']?.toString() ?? '',
        fitPreference: json['fitPreference']?.toString() ?? 'regular',
        confidence: json['confidence']?.toString() ?? 'verified',
        notes: json['notes']?.toString(),
      );
}

class Purchase {
  final String id;
  final String familyMemberId;
  final String? brandId;
  final String itemName;
  final String category;
  final String? sizeLabel;
  final double? price;
  final String currency;
  final String purchasedAt;
  final String? storeName;
  final int? fitRating;
  final String status;
  final String? notes;

  Purchase({
    required this.id,
    required this.familyMemberId,
    this.brandId,
    required this.itemName,
    required this.category,
    this.sizeLabel,
    this.price,
    required this.currency,
    required this.purchasedAt,
    this.storeName,
    this.fitRating,
    required this.status,
    this.notes,
  });

  factory Purchase.fromJson(Map<String, dynamic> json) => Purchase(
        id: json['id']?.toString() ?? '',
        familyMemberId: json['familyMemberId']?.toString() ?? '',
        brandId: json['brandId']?.toString(),
        itemName: json['itemName']?.toString() ?? '',
        category: json['category']?.toString() ?? 'other',
        sizeLabel: json['sizeLabel']?.toString(),
        price: (json['price'] as num?)?.toDouble(),
        currency: json['currency']?.toString() ?? 'USD',
        purchasedAt: json['purchasedAt']?.toString() ?? '',
        storeName: json['storeName']?.toString(),
        fitRating: (json['fitRating'] as num?)?.toInt(),
        status: json['status']?.toString() ?? 'kept',
        notes: json['notes']?.toString(),
      );
}

class NoteItem {
  final String id;
  final String userId;
  final String? familyMemberId;
  final String? brandId;
  final String? purchaseId;
  final String? title;
  final String content;

  NoteItem({
    required this.id,
    required this.userId,
    this.familyMemberId,
    this.brandId,
    this.purchaseId,
    this.title,
    required this.content,
  });

  factory NoteItem.fromJson(Map<String, dynamic> json) => NoteItem(
        id: json['id']?.toString() ?? '',
        userId: json['userId']?.toString() ?? '',
        familyMemberId: json['familyMemberId']?.toString(),
        brandId: json['brandId']?.toString(),
        purchaseId: json['purchaseId']?.toString(),
        title: json['title']?.toString(),
        content: json['content']?.toString() ?? '',
      );
}
