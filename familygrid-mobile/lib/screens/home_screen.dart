import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class HomeScreen extends StatefulWidget {
  final String apiBaseUrl;

  const HomeScreen({super.key, required this.apiBaseUrl});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  HealthResponse? _health;
  String? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _checkHealth();
  }

  @override
  void didUpdateWidget(covariant HomeScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.apiBaseUrl != widget.apiBaseUrl) {
      _checkHealth();
    }
  }

  Future<void> _checkHealth() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await ApiService(baseUrl: widget.apiBaseUrl).getHealth();
      setState(() => _health = result);
    } catch (e) {
      setState(() {
        _health = null;
        _error = e.toString();
      });
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final badgeColor = _health != null
        ? (_health!.database == 'connected' ? AppTheme.mint : AppTheme.coral)
        : (_error != null ? AppTheme.coral : AppTheme.border);
    final badgeLabel = _health != null
        ? (_health!.database == 'connected' ? 'CONNECTED' : 'FALLBACK')
        : (_error != null ? 'OFFLINE' : 'CHECKING');

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: AppTheme.navy,
            borderRadius: BorderRadius.circular(16),
            border: const Border(
              left: BorderSide(color: AppTheme.coral, width: 6),
            ),
          ),
          child: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'FAMILYGRID HUB',
                style: TextStyle(
                  color: AppTheme.mint,
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.2,
                ),
              ),
              SizedBox(height: 6),
              Text(
                'Welcome to FamilyGrid',
                style: TextStyle(
                  color: AppTheme.cream,
                  fontSize: 24,
                  fontWeight: FontWeight.w800,
                ),
              ),
              SizedBox(height: 6),
              Text(
                'Stay connected with family members, events, and live backend status.',
                style: TextStyle(
                  color: AppTheme.cream,
                  fontSize: 14,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'Connection Status',
                      style: TextStyle(
                        color: AppTheme.navy,
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: badgeColor,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        badgeLabel,
                        style: const TextStyle(
                          color: AppTheme.navy,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.cream,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppTheme.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'API URL',
                        style: TextStyle(
                          color: AppTheme.teal,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        widget.apiBaseUrl,
                        style: const TextStyle(
                          color: AppTheme.navy,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                if (_loading)
                  const CircularProgressIndicator(color: AppTheme.teal),
                if (!_loading && _health != null) ...[
                  Text(
                    '● Backend: ${_health!.status.toUpperCase()}',
                    style: const TextStyle(
                      color: AppTheme.teal,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    '● Database: ${_health!.database.toUpperCase()}',
                    style: TextStyle(
                      color: _health!.database == 'connected'
                          ? AppTheme.teal
                          : const Color(0xFFB45309),
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(_health!.message),
                ],
                if (!_loading && _error != null) ...[
                  const Text(
                    '● Backend unreachable',
                    style: TextStyle(
                      color: Color(0xFFB91C1C),
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(_error!),
                ],
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: _checkHealth,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Refresh Status'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
