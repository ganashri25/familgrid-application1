import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class BrandsScreen extends StatefulWidget {
  final AuthState authState;

  const BrandsScreen({super.key, required this.authState});

  @override
  State<BrandsScreen> createState() => _BrandsScreenState();
}

class _BrandsScreenState extends State<BrandsScreen> {
  List<Brand> _brands = [];
  String? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await ApiService(
        baseUrl: widget.authState.apiBaseUrl,
        token: widget.authState.token,
      ).getBrands();
      setState(() => _brands = result);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading brands...');
    if (_error != null) return FgErrorState(message: _error!, onRetry: _load);
    if (_brands.isEmpty) {
      return const FgEmptyState(
        icon: Icons.sell,
        title: 'No brands saved yet',
        subtitle: 'Create brands in PostgreSQL to track sizes across stores.',
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _brands.length,
        itemBuilder: (context, index) {
          final b = _brands[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.softMintBg,
                child: Icon(Icons.sell, color: AppTheme.teal),
              ),
              title: Text(b.name, style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500)),
              subtitle: Text(b.countryCode != null ? '${b.category} • ${b.countryCode}' : b.category),
            ),
          );
        },
      ),
    );
  }
}
