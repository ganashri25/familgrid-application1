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
  static const _categories = ['tops', 'bottoms', 'footwear', 'outerwear', 'dresses', 'accessories', 'other'];
  static const _statuses = ['ordered', 'kept', 'returned', 'exchanged', 'gifted'];

  List<Purchase> _purchases = [];
  List<FamilyMember> _members = [];
  List<Brand> _brands = [];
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
      final membersRes = await _api.getMembers();
      final brands = await _api.getBrands();
      final purchases = await _api.getPurchases();
      if (!mounted) return;
      setState(() {
        _members = membersRes.members;
        _brands = brands;
        _purchases = purchases;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _brandName(String? id) {
    if (id == null) return '';
    for (final b in _brands) {
      if (b.id == id) return b.name;
    }
    return '';
  }

  Future<void> _openDialog({Purchase? existing}) async {
    final nameCtrl = TextEditingController(text: existing?.itemName ?? '');
    final sizeCtrl = TextEditingController(text: existing?.sizeLabel ?? '');
    final priceCtrl = TextEditingController(text: existing?.price != null ? '${existing!.price}' : '');
    final dateCtrl = TextEditingController(text: existing?.purchasedAt ?? '');
    final notesCtrl = TextEditingController(text: existing?.notes ?? '');
    String memberId = existing?.familyMemberId ?? (_members.isNotEmpty ? _members.first.id : '');
    String? brandId = existing?.brandId;
    String category = existing?.category ?? 'tops';
    String status = existing?.status ?? 'kept';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Purchase' : 'Edit Purchase'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (existing == null && _members.isNotEmpty)
                  DropdownButtonFormField<String>(
                    value: memberId,
                    decoration: const InputDecoration(labelText: 'Family Member'),
                    items: _members.map((m) => DropdownMenuItem(value: m.id, child: Text(m.fullName))).toList(),
                    onChanged: (v) { if (v != null) setDialogState(() => memberId = v); },
                  ),
                const SizedBox(height: 10),
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Product Name *')),
                const SizedBox(height: 10),
                if (_brands.isNotEmpty)
                  DropdownButtonFormField<String?>(
                    value: brandId,
                    decoration: const InputDecoration(labelText: 'Brand (optional)'),
                    items: [
                      const DropdownMenuItem<String?>(value: null, child: Text('None')),
                      ..._brands.map((b) => DropdownMenuItem<String?>(value: b.id, child: Text(b.name))),
                    ],
                    onChanged: (v) => setDialogState(() => brandId = v),
                  ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: category,
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: _categories.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
                  onChanged: (v) { if (v != null) setDialogState(() => category = v); },
                ),
                const SizedBox(height: 10),
                TextField(controller: sizeCtrl, decoration: const InputDecoration(labelText: 'Size')),
                const SizedBox(height: 10),
                TextField(controller: priceCtrl, keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(labelText: 'Price')),
                const SizedBox(height: 10),
                TextField(controller: dateCtrl, decoration: const InputDecoration(labelText: 'Date (YYYY-MM-DD)')),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: status,
                  decoration: const InputDecoration(labelText: 'Status'),
                  items: _statuses.map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
                  onChanged: (v) { if (v != null) setDialogState(() => status = v); },
                ),
                const SizedBox(height: 10),
                TextField(controller: notesCtrl, decoration: const InputDecoration(labelText: 'Notes (optional)')),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
            ElevatedButton(onPressed: () => Navigator.of(ctx).pop(true), child: Text(existing == null ? 'Save' : 'Update')),
          ],
        ),
      ),
    );

    final name = nameCtrl.text.trim();
    final size = sizeCtrl.text.trim();
    final price = double.tryParse(priceCtrl.text.trim());
    final date = dateCtrl.text.trim();
    final notes = notesCtrl.text.trim();
    nameCtrl.dispose();
    sizeCtrl.dispose();
    priceCtrl.dispose();
    dateCtrl.dispose();
    notesCtrl.dispose();

    if (saved != true) return;
    if ((existing == null && memberId.isEmpty) || name.isEmpty) {
      setState(() {
        _error = 'Member and product name are required.';
        _success = null;
      });
      return;
    }

    try {
      if (existing == null) {
        final created = await _api.createPurchase(
          familyMemberId: memberId,
          brandId: brandId,
          itemName: name,
          category: category,
          sizeLabel: size.isEmpty ? null : size,
          price: price,
          purchasedAt: date.isEmpty ? null : date,
          status: status,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _purchases = [created, ..._purchases];
          _error = null;
          _success = 'Purchase saved.';
        });
      } else {
        final updated = await _api.updatePurchase(
          id: existing.id,
          brandId: brandId,
          itemName: name,
          category: category,
          sizeLabel: size.isEmpty ? null : size,
          price: price,
          purchasedAt: date.isEmpty ? null : date,
          status: status,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _purchases = _purchases.map((p) => p.id == updated.id ? updated : p).toList();
          _error = null;
          _success = 'Purchase updated.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _delete(Purchase item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Purchase'),
        content: Text('Delete ${item.itemName}?'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.coral, foregroundColor: AppTheme.navy),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await _api.deletePurchase(item.id);
      if (!mounted) return;
      setState(() {
        _purchases = _purchases.where((p) => p.id != item.id).toList();
        _success = 'Purchase deleted.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading purchases...');

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openDialog(),
        icon: const Icon(Icons.add),
        label: const Text('Add Purchase'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
          children: [
            if (_error != null) ...[
              FgStatusBanner(message: _error!, isError: true),
              const SizedBox(height: 10),
            ],
            if (_success != null) ...[
              FgStatusBanner(message: _success!),
              const SizedBox(height: 10),
            ],
            if (_purchases.isEmpty)
              const FgEmptyState(
                icon: Icons.shopping_bag,
                title: 'No purchases logged yet',
                subtitle: 'Tap Add Purchase below to store history in PostgreSQL.',
              )
            else
              ..._purchases.map((p) {
                final bName = _brandName(p.brandId);
                final priceText = p.price != null ? ' • ${p.currency} ${p.price!.toStringAsFixed(2)}' : '';
                return Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: AppTheme.softMintBg,
                      child: Icon(Icons.shopping_bag, color: AppTheme.teal),
                    ),
                    title: Text(
                      bName.isNotEmpty ? '${p.itemName} ($bName)' : p.itemName,
                      style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
                    ),
                    subtitle: Text(
                      '${p.category}${p.sizeLabel != null ? ' • Size ${p.sizeLabel}' : ''}$priceText • ${p.purchasedAt}',
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(icon: const Icon(Icons.edit, color: AppTheme.teal), onPressed: () => _openDialog(existing: p)),
                        IconButton(icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C)), onPressed: () => _delete(p)),
                      ],
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}
