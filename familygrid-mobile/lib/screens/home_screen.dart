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
  List<FamilyMember> _members = [];
  List<SavedSize> _sizes = [];
  List<Brand> _brands = [];
  List<Purchase> _purchases = [];
  List<String> _errors = [];
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    setState(() {
      _loading = true;
      _errors = [];
    });

    final api = ApiService(
      baseUrl: widget.authState.apiBaseUrl,
      token: widget.authState.token,
    );
    final nextErrors = <String>[];

    HealthResponse? health;
    List<FamilyMember> members = [];
    List<SavedSize> sizes = [];
    List<Brand> brands = [];
    List<Purchase> purchases = [];

    try {
      health = await api.getHealth();
    } catch (_) {
      nextErrors.add('Health check failed');
    }
    try {
      members = (await api.getMembers()).members;
    } catch (_) {
      nextErrors.add('Members unavailable');
    }
    try {
      sizes = await api.getSizes();
    } catch (_) {
      nextErrors.add('Sizes unavailable');
    }
    try {
      brands = await api.getBrands();
    } catch (_) {
      nextErrors.add('Brands unavailable');
    }
    try {
      purchases = await api.getPurchases();
    } catch (_) {
      nextErrors.add('Purchases unavailable');
    }

    if (!mounted) return;
    setState(() {
      _health = health;
      _members = members;
      _sizes = sizes;
      _brands = brands;
      _purchases = purchases;
      _errors = nextErrors;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final userName = widget.authState.user?.fullName ?? 'Member';
    final dbConnected = _health?.database == 'connected';

    return RefreshIndicator(
      onRefresh: _loadDashboard,
      child: ListView(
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
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'FAMILYGRID DASHBOARD',
                      style: TextStyle(
                        color: AppTheme.mint,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 1.0,
                      ),
                    ),
                    FgBadge(
                      label: _loading
                          ? 'LOADING'
                          : dbConnected
                              ? 'DB CONNECTED'
                              : 'DB OFFLINE',
                      backgroundColor: dbConnected ? AppTheme.mint : AppTheme.coral,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  'Welcome back, $userName',
                  style: const TextStyle(
                    color: AppTheme.cream,
                    fontSize: 22,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Live overview loaded from PostgreSQL through the Kotlin API.',
                  style: TextStyle(color: AppTheme.cream, fontSize: 13),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (_errors.isNotEmpty && !_loading)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: FgStatusBanner(
                message: 'Could not load: ${_errors.join(', ')}.',
                isError: true,
              ),
            ),
          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: Center(child: CircularProgressIndicator(color: AppTheme.teal)),
            ),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _statCard(context, 'Members', _members.length, AppRoutes.members),
              _statCard(context, 'Saved Sizes', _sizes.length, AppRoutes.sizes),
              _statCard(context, 'Brands', _brands.length, AppRoutes.brands),
              _statCard(context, 'Purchases', _purchases.length, AppRoutes.purchases),
            ],
          ),
          const SizedBox(height: 16),
          _sectionCard(
            context,
            title: 'Family Members',
            route: AppRoutes.members,
            child: _members.isEmpty
                ? const Text('No family members loaded yet.')
                : Column(
                    children: _members.take(3).map((m) {
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: CircleAvatar(
                          radius: 16,
                          backgroundColor: AppTheme.navy,
                          child: Text(
                            m.fullName.isNotEmpty ? m.fullName[0].toUpperCase() : '?',
                            style: const TextStyle(color: AppTheme.mint, fontSize: 13),
                          ),
                        ),
                        title: Text(m.fullName, style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500)),
                        subtitle: Text(m.relationship),
                      );
                    }).toList(),
                  ),
          ),
          _sectionCard(
            context,
            title: 'Saved Sizes',
            route: AppRoutes.sizes,
            child: _sizes.isEmpty
                ? const Text('No saved sizes loaded yet.')
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: _sizes.take(3).map((s) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        child: Text(
                          '${s.category} • Size ${s.sizeLabel} (${s.fitPreference})',
                          style: const TextStyle(color: AppTheme.navy),
                        ),
                      );
                    }).toList(),
                  ),
          ),
          _sectionCard(
            context,
            title: 'Brands',
            route: AppRoutes.brands,
            child: _brands.isEmpty
                ? const Text('No brands loaded yet.')
                : Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: _brands.take(6).map((b) {
                      return FgBadge(
                        label: b.name,
                        backgroundColor: AppTheme.softMintBg,
                      );
                    }).toList(),
                  ),
          ),
          _sectionCard(
            context,
            title: 'Recent Purchases',
            route: AppRoutes.purchases,
            child: _purchases.isEmpty
                ? const Text('No recent purchases loaded yet.')
                : Column(
                    children: _purchases.take(3).map((p) {
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(p.itemName, style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500)),
                        subtitle: Text('${p.category}${p.sizeLabel != null ? ' • Size ${p.sizeLabel}' : ''}'),
                        trailing: FgBadge(label: p.status.toUpperCase(), backgroundColor: AppTheme.coral),
                      );
                    }).toList(),
                  ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              ElevatedButton.icon(
                onPressed: () => Navigator.of(context).pushNamed(AppRoutes.notes),
                icon: const Icon(Icons.note),
                label: const Text('Notes'),
              ),
              OutlinedButton.icon(
                onPressed: () => Navigator.of(context).pushNamed(AppRoutes.settings),
                icon: const Icon(Icons.settings),
                label: const Text('Settings'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _statCard(BuildContext context, String label, int count, String route) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => Navigator.of(context).pushNamed(route),
      child: Container(
        width: 155,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.border, width: 1.5),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '$count',
              style: const TextStyle(
                color: AppTheme.navy,
                fontSize: 24,
                fontWeight: FontWeight.w600,
              ),
            ),
            Text(
              label,
              style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 4),
            const Text(
              'Open →',
              style: TextStyle(
                color: AppTheme.teal,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionCard(
    BuildContext context, {
    required String title,
    required String route,
    required Widget child,
  }) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: AppTheme.navy,
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                TextButton(
                  onPressed: () => Navigator.of(context).pushNamed(route),
                  child: const Text(
                    'View All',
                    style: TextStyle(
                      color: AppTheme.teal,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            const Divider(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}
