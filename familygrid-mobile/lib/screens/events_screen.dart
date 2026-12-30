import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class EventsScreen extends StatefulWidget {
  final String apiBaseUrl;

  const EventsScreen({super.key, required this.apiBaseUrl});

  @override
  State<EventsScreen> createState() => _EventsScreenState();
}

class _EventsScreenState extends State<EventsScreen> {
  List<FamilyEvent> _events = [];
  String _source = 'unknown';
  String? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _loadEvents();
  }

  Future<void> _loadEvents() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await ApiService(baseUrl: widget.apiBaseUrl).getEvents();
      setState(() {
        _events = result.events;
        _source = result.source;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: AppTheme.teal));
    }
    if (_error != null) {
      return Padding(
        padding: const EdgeInsets.all(16),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppTheme.softCoralBg,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppTheme.coral, width: 1.5),
          ),
          child: Text(
            'Error loading events:\n$_error',
            style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w600),
          ),
        ),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: AppTheme.mint,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              'SOURCE: ${_source.toUpperCase()}',
              style: const TextStyle(
                color: AppTheme.navy,
                fontSize: 12,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        ..._events.map(
          (event) => Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.softMintBg,
                child: Icon(Icons.event, color: AppTheme.teal),
              ),
              title: Text(
                event.title,
                style: const TextStyle(
                  color: AppTheme.navy,
                  fontWeight: FontWeight.w700,
                ),
              ),
              subtitle: Text(
                '${event.eventDate}${event.location != null ? ' • ${event.location}' : ''}',
                style: const TextStyle(color: AppTheme.textSecondary),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
