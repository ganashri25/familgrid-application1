import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class PurchasesScreen extends StatefulWidget {
  final AuthState authState;

  const PurchasesScreen({super.key, required this.authState});

  @override
  State<PurchasesScreen> createState() => _PurchasesScreenState();
}

class _PurchasesScreenState extends State<PurchasesScreen> {
  List<Purchase> _purchases = [];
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
      ).getPurchases();
      setState(() => _purchases = result);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading purchases...');
    if (_error != null) return FgErrorState(message: _error!, onRetry: _load);
    if (_purchases.isEmpty) {
      return const FgEmptyState(
        icon: Icons.shopping_bag,
        title: 'No purchases logged yet',
        subtitle: 'Purchases recorded via the API will appear here.',
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _purchases.length,
        itemBuilder: (context, index) {
          final p = _purchases[index];
          final priceText = p.price != null ? ' • ${p.currency} ${p.price!.toStringAsFixed(2)}' : '';
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.softMintBg,
                child: Icon(Icons.shopping_bag, color: AppTheme.teal),
              ),
              title: Text(p.itemName, style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500)),
              subtitle: Text('${p.category}${p.sizeLabel != null ? ' • Size ${p.sizeLabel}' : ''}$priceText'),
              trailing: FgBadge(label: p.status.toUpperCase()),
            ),
          );
        },
      ),
    );
  }
}
