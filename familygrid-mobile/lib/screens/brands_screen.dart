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
  static const _categories = ['apparel', 'footwear', 'sportswear', 'kids', 'luxury', 'general'];

  List<Brand> _brands = [];
  String _search = '';
  String? _error;
  String? _success;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  ApiService get _api => ApiService(
        baseUrl: widget.authState.apiBaseUrl,
        token: widget.authState.token,
      );

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await _api.getBrands();
      if (!mounted) return;
      setState(() => _brands = result);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openDialog({Brand? existing}) async {
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final countryCtrl = TextEditingController(text: existing?.countryCode ?? '');
    final urlCtrl = TextEditingController(text: existing?.websiteUrl ?? '');
    String category = existing?.category ?? 'apparel';
    if (!_categories.contains(category)) category = 'general';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Brand' : 'Edit Brand'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Brand Name *'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: category,
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: _categories
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => category = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: countryCtrl,
                  decoration: const InputDecoration(labelText: 'Country Code (e.g. US)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: urlCtrl,
                  decoration: const InputDecoration(labelText: 'Website URL (optional)'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              child: Text(existing == null ? 'Save' : 'Update'),
            ),
          ],
        ),
      ),
    );

    final name = nameCtrl.text.trim();
    final cc = countryCtrl.text.trim().toUpperCase();
    final url = urlCtrl.text.trim();
    nameCtrl.dispose();
    countryCtrl.dispose();
    urlCtrl.dispose();

    if (saved != true) return;
    if (name.isEmpty) {
      setState(() {
        _error = 'Brand name is required.';
        _success = null;
      });
      return;
    }

    try {
      if (existing == null) {
        final created = await _api.createBrand(
          name: name,
          category: category,
          countryCode: cc.isEmpty ? null : cc,
          websiteUrl: url.isEmpty ? null : url,
        );
        if (!mounted) return;
        setState(() {
          _brands = [..._brands, created];
          _error = null;
          _success = 'Added ${created.name}.';
        });
      } else {
        final updated = await _api.updateBrand(
          id: existing.id,
          name: name,
          category: category,
          countryCode: cc.isEmpty ? null : cc,
          websiteUrl: url.isEmpty ? null : url,
        );
        if (!mounted) return;
        setState(() {
          _brands = _brands.map((b) => b.id == updated.id ? updated : b).toList();
          _error = null;
          _success = 'Updated ${updated.name}.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _delete(Brand brand) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Brand'),
        content: Text(
          'Permanently delete ${brand.name}? This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.coral,
              foregroundColor: AppTheme.navy,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await _api.deleteBrand(brand.id);
      if (!mounted) return;
      setState(() {
        _brands = _brands.where((b) => b.id != brand.id).toList();
        _success = 'Deleted ${brand.name}.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading brands...');

    final q = _search.trim().toLowerCase();
    final filtered = q.isEmpty
        ? _brands
        : _brands.where((b) {
            return b.name.toLowerCase().contains(q) ||
                b.category.toLowerCase().contains(q) ||
                (b.countryCode?.toLowerCase().contains(q) ?? false);
          }).toList();

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openDialog(),
        icon: const Icon(Icons.add),
        label: const Text('Add Brand'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
          children: [
            TextField(
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search, color: AppTheme.teal),
                hintText: 'Search brands...',
              ),
              onChanged: (v) => setState(() => _search = v),
            ),
            const SizedBox(height: 12),
            if (_error != null) ...[
              FgStatusBanner(message: _error!, isError: true),
              const SizedBox(height: 10),
            ],
            if (_success != null) ...[
              FgStatusBanner(message: _success!),
              const SizedBox(height: 10),
            ],
            if (filtered.isEmpty)
              FgEmptyState(
                icon: Icons.sell,
                title: q.isEmpty ? 'No brands saved yet' : 'No matching brands',
                subtitle: 'Tap Add Brand below to save brands to PostgreSQL.',
              )
            else
              ...filtered.map(
                (b) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: AppTheme.softMintBg,
                      child: Icon(Icons.sell, color: AppTheme.teal),
                    ),
                    title: Text(
                      b.name,
                      style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
                    ),
                    subtitle: Text(
                      b.countryCode != null ? '${b.category} • ${b.countryCode}' : b.category,
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.edit, color: AppTheme.teal),
                          onPressed: () => _openDialog(existing: b),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C)),
                          onPressed: () => _delete(b),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
