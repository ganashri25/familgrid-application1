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
  static const _categories = [
    'tops',
    'bottoms',
    'footwear',
    'outerwear',
    'dresses',
    'accessories',
  ];
  static const _fits = ['slim', 'regular', 'relaxed', 'oversized'];
  static const _confidences = ['estimated', 'tried_on', 'verified'];

  List<SavedSize> _sizes = [];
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
      final sizes = await _api.getSizes();
      if (!mounted) return;
      setState(() {
        _members = membersRes.members;
        _brands = brands;
        _sizes = sizes;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _memberName(String id) {
    for (final m in _members) {
      if (m.id == id) return m.fullName;
    }
    return id;
  }

  String _brandName(String id) {
    for (final b in _brands) {
      if (b.id == id) return b.name;
    }
    return id;
  }

  Future<void> _openDialog({SavedSize? existing}) async {
    final sizeCtrl = TextEditingController(text: existing?.sizeLabel ?? '');
    final notesCtrl = TextEditingController(text: existing?.notes ?? '');
    String memberId = existing?.familyMemberId ?? (_members.isNotEmpty ? _members.first.id : '');
    String brandId = existing?.brandId ?? (_brands.isNotEmpty ? _brands.first.id : '');
    String category = existing?.category ?? 'tops';
    String fit = existing?.fitPreference ?? 'regular';
    String confidence = existing?.confidence ?? 'verified';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Brand Size' : 'Edit Brand Size'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (existing == null && _members.isNotEmpty)
                  DropdownButtonFormField<String>(
                    value: memberId,
                    decoration: const InputDecoration(labelText: 'Family Member'),
                    items: _members
                        .map((m) => DropdownMenuItem(value: m.id, child: Text(m.fullName)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setDialogState(() => memberId = v);
                    },
                  ),
                const SizedBox(height: 10),
                if (_brands.isNotEmpty)
                  DropdownButtonFormField<String>(
                    value: brandId,
                    decoration: const InputDecoration(labelText: 'Brand'),
                    items: _brands
                        .map((b) => DropdownMenuItem(value: b.id, child: Text(b.name)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setDialogState(() => brandId = v);
                    },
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
                  controller: sizeCtrl,
                  decoration: const InputDecoration(labelText: 'Size Label (e.g. M, US 9) *'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: fit,
                  decoration: const InputDecoration(labelText: 'Fit Preference'),
                  items: _fits
                      .map((f) => DropdownMenuItem(value: f, child: Text(f)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => fit = v);
                  },
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: confidence,
                  decoration: const InputDecoration(labelText: 'Confidence'),
                  items: _confidences
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => confidence = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: notesCtrl,
                  decoration: const InputDecoration(labelText: 'Notes (optional)'),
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

    final label = sizeCtrl.text.trim();
    final notes = notesCtrl.text.trim();
    sizeCtrl.dispose();
    notesCtrl.dispose();

    if (saved != true) return;
    if ((existing == null && memberId.isEmpty) || brandId.isEmpty || label.isEmpty) {
      setState(() {
        _error = 'Member, brand, and size label are required.';
        _success = null;
      });
      return;
    }

    try {
      if (existing == null) {
        final created = await _api.createSize(
          familyMemberId: memberId,
          brandId: brandId,
          category: category,
          sizeLabel: label,
          fitPreference: fit,
          confidence: confidence,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _sizes = [created, ..._sizes];
          _error = null;
          _success = 'Brand size saved.';
        });
      } else {
        final updated = await _api.updateSize(
          id: existing.id,
          brandId: brandId,
          category: category,
          sizeLabel: label,
          fitPreference: fit,
          confidence: confidence,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _sizes = _sizes.map((s) => s.id == updated.id ? updated : s).toList();
          _error = null;
          _success = 'Brand size updated.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _delete(SavedSize item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Brand Size'),
        content: Text('Delete ${_brandName(item.brandId)} ${item.category} (${item.sizeLabel})?'),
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
      await _api.deleteSize(item.id);
      if (!mounted) return;
      setState(() {
        _sizes = _sizes.where((s) => s.id != item.id).toList();
        _success = 'Brand size deleted.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading sizes...');

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openDialog(),
        icon: const Icon(Icons.add),
        label: const Text('Add Size'),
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
            if (_sizes.isEmpty)
              const FgEmptyState(
                icon: Icons.straighten,
                title: 'No sizes saved yet',
                subtitle: 'Tap Add Size below to save brand-specific sizes.',
              )
            else
              ..._sizes.map(
                (s) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: AppTheme.softMintBg,
                      child: Icon(Icons.straighten, color: AppTheme.teal),
                    ),
                    title: Text(
                      '${_brandName(s.brandId)} • ${s.category} • ${s.sizeLabel}',
                      style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
                    ),
                    subtitle: Text(
                      '${_memberName(s.familyMemberId)} • ${s.fitPreference} fit • ${s.confidence}',
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.edit, color: AppTheme.teal),
                          onPressed: () => _openDialog(existing: s),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C)),
                          onPressed: () => _delete(s),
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
