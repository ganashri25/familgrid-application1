import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class SizesScreen extends StatefulWidget {
  final AuthState authState;

  const SizesScreen({super.key, required this.authState});

  @override
  State<SizesScreen> createState() => _SizesScreenState();
}

class _SizesScreenState extends State<SizesScreen> {
  List<SavedSize> _sizes = [];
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
      ).getSizes();
      setState(() => _sizes = result);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading sizes...');
    if (_error != null) return FgErrorState(message: _error!, onRetry: _load);
    if (_sizes.isEmpty) {
      return const FgEmptyState(
        icon: Icons.straighten,
        title: 'No sizes saved yet',
        subtitle: 'Save brand-specific sizes for each family member.',
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _sizes.length,
        itemBuilder: (context, index) {
          final s = _sizes[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.softMintBg,
                child: Icon(Icons.straighten, color: AppTheme.teal),
              ),
              title: Text(
                '${s.category} • ${s.sizeLabel}',
                style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
              ),
              subtitle: Text('${s.fitPreference} fit • ${s.confidence}'),
            ),
          );
        },
      ),
    );
  }
}
