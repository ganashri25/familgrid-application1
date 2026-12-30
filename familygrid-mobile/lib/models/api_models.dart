class HealthResponse {
  final String status;
  final String service;
  final String database;
  final String message;
  final String timestamp;

  HealthResponse({
    required this.status,
    required this.service,
    required this.database,
    required this.message,
    required this.timestamp,
  });

  factory HealthResponse.fromJson(Map<String, dynamic> json) {
    return HealthResponse(
      status: json['status']?.toString() ?? 'unknown',
      service: json['service']?.toString() ?? 'familygrid-backend',
      database: json['database']?.toString() ?? 'disconnected',
      message: json['message']?.toString() ?? '',
      timestamp: json['timestamp']?.toString() ?? '',
    );
  }
}

class FamilyMember {
  final int id;
  final String fullName;
  final String role;
  final String? email;

  FamilyMember({
    required this.id,
    required this.fullName,
    required this.role,
    this.email,
  });

  factory FamilyMember.fromJson(Map<String, dynamic> json) {
    return FamilyMember(
      id: (json['id'] as num?)?.toInt() ?? 0,
      fullName: json['fullName']?.toString() ?? '',
      role: json['role']?.toString() ?? 'Member',
      email: json['email']?.toString(),
    );
  }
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

class FamilyEvent {
  final int id;
  final String title;
  final String eventDate;
  final String? location;
  final String? notes;

  FamilyEvent({
    required this.id,
    required this.title,
    required this.eventDate,
    this.location,
    this.notes,
  });

  factory FamilyEvent.fromJson(Map<String, dynamic> json) {
    return FamilyEvent(
      id: (json['id'] as num?)?.toInt() ?? 0,
      title: json['title']?.toString() ?? '',
      eventDate: json['eventDate']?.toString() ?? '',
      location: json['location']?.toString(),
      notes: json['notes']?.toString(),
    );
  }
}

class EventsResponse {
  final String source;
  final List<FamilyEvent> events;

  EventsResponse({required this.source, required this.events});

  factory EventsResponse.fromJson(Map<String, dynamic> json) {
    final list = (json['events'] as List<dynamic>? ?? [])
        .whereType<Map<String, dynamic>>()
        .map(FamilyEvent.fromJson)
        .toList();
    return EventsResponse(
      source: json['source']?.toString() ?? 'unknown',
      events: list,
    );
  }
}
