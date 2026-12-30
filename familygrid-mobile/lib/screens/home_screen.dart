import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../routes/app_routes.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class HomeScreen extends StatefulWidget {
  final AuthState authState;

  const HomeScreen({super.key, required this.authState});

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

  Future<void> _checkHealth() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await ApiService(
        baseUrl: widget.authState.apiBaseUrl,
        token: widget.authState.token,
      ).getHealth();
      setState(() => _health = result);
    } catch (e) {
      setState(() {
        _health = null;
        _error = e.toString().replaceFirst('Exception: ', '');
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final userName = widget.authState.user?.fullName ?? 'Member';
    final badgeLabel = _health != null
        ? (_health!.database == 'connected' ? 'CONNECTED' : 'DB OFFLINE')
        : (_error != null ? 'OFFLINE' : 'CHECKING');
    final badgeBg = (_health?.database == 'connected')
        ? AppTheme.mint
        : AppTheme.coral;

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
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'FAMILYGRID HUB',
                style: TextStyle(
                  color: AppTheme.mint,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 1.0,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Welcome, $userName',
                style: const TextStyle(
                  color: AppTheme.cream,
                  fontSize: 22,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Connected to your live FamilyGrid Kotlin API and PostgreSQL database.',
                style: TextStyle(color: AppTheme.cream, fontSize: 13),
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
                      'Backend Status',
                      style: TextStyle(
                        color: AppTheme.navy,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    FgBadge(label: badgeLabel, backgroundColor: badgeBg),
                  ],
                ),
                const SizedBox(height: 8),
                Text('API: ${widget.authState.apiBaseUrl}'),
                const SizedBox(height: 8),
                if (_loading)
                  const CircularProgressIndicator(color: AppTheme.teal),
                if (!_loading && _health != null) ...[
                  Text('Backend: ${_health!.status.toUpperCase()}'),
                  Text('Database: ${_health!.database.toUpperCase()}'),
                  Text('SSL Mode: ${_health!.sslMode}'),
                ],
                if (!_loading && _error != null)
                  FgStatusBanner(message: _error!, isError: true),
                const SizedBox(height: 12),
                ElevatedButton.icon(
                  onPressed: _checkHealth,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Refresh'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'Explore Features',
          style: TextStyle(
            color: AppTheme.navy,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _navChip(context, 'Members', Icons.group, AppRoutes.members),
            _navChip(context, 'Brands', Icons.sell, AppRoutes.brands),
            _navChip(context, 'Sizes', Icons.straighten, AppRoutes.sizes),
            _navChip(context, 'Purchases', Icons.shopping_bag, AppRoutes.purchases),
            _navChip(context, 'Notes', Icons.note, AppRoutes.notes),
            _navChip(context, 'Settings', Icons.settings, AppRoutes.settings),
          ],
        ),
      ],
    );
  }

  Widget _navChip(
    BuildContext context,
    String label,
    IconData icon,
    String route,
  ) {
    return ActionChip(
      avatar: Icon(icon, size: 18, color: AppTheme.teal),
      label: Text(
        label,
        style: const TextStyle(
          color: AppTheme.navy,
          fontWeight: FontWeight.w500,
        ),
      ),
      backgroundColor: Colors.white,
      side: const BorderSide(color: AppTheme.border, width: 1.5),
      onPressed: () => Navigator.of(context).pushNamed(route),
    );
  }
}
