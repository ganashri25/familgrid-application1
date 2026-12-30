import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class MeasurementsScreen extends StatefulWidget {
  final AuthState authState;

  const MeasurementsScreen({super.key, required this.authState});

  @override
  State<MeasurementsScreen> createState() => _MeasurementsScreenState();
}

class _MeasurementsScreenState extends State<MeasurementsScreen> {
  static const _categories = [
    'tops',
    'bottoms',
    'footwear',
    'outerwear',
    'dresses',
    'accessories',
    'general',
  ];
  static const _units = ['cm', 'in', 'kg', 'lb', 'mm'];
  static const _sources = ['manual', 'tailor', 'store', 'estimated'];

  List<Measurement> _items = [];
  List<FamilyMember> _members = [];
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
      final list = await _api.getMeasurements();
      if (!mounted) return;
      setState(() {
        _members = membersRes.members;
        _items = list;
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

  Future<void> _openMemberDialog({Measurement? existing}) async {
    final typeCtrl = TextEditingController(text: existing?.measurementType ?? '');
    final valueCtrl = TextEditingController(text: existing != null ? '${existing.value}' : '');
    final notesCtrl = TextEditingController(text: existing?.notes ?? '');
    String memberId = existing?.familyMemberId ?? (_members.isNotEmpty ? _members.first.id : '');
    String category = existing?.category ?? 'tops';
    String unit = existing?.unit ?? 'cm';
    String source = existing?.source ?? 'manual';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Measurement' : 'Edit Measurement'),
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
                  controller: typeCtrl,
                  decoration: const InputDecoration(labelText: 'Type (e.g. chest, waist) *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: valueCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(labelText: 'Value *'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: unit,
                  decoration: const InputDecoration(labelText: 'Unit'),
                  items: _units
                      .map((u) => DropdownMenuItem(value: u, child: Text(u)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => unit = v);
                  },
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: source,
                  decoration: const InputDecoration(labelText: 'Source'),
                  items: _sources
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => source = v);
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

    final type = typeCtrl.text.trim();
    final valueNum = double.tryParse(valueCtrl.text.trim());
    final notes = notesCtrl.text.trim();
    typeCtrl.dispose();
    valueCtrl.dispose();
    notesCtrl.dispose();

    if (saved != true) return;
    if ((existing == null && memberId.isEmpty) || type.isEmpty || valueNum == null || valueNum <= 0) {
      setState(() {
        _error = 'Select a member, enter a type, and provide a value greater than 0.';
        _success = null;
      });
      return;
    }

    try {
      if (existing == null) {
        final created = await _api.createMeasurement(
          familyMemberId: memberId,
          category: category,
          measurementType: type,
          value: valueNum,
          unit: unit,
          source: source,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _items = [created, ..._items];
          _error = null;
          _success = 'Measurement saved.';
        });
      } else {
        final updated = await _api.updateMeasurement(
          id: existing.id,
          category: category,
          measurementType: type,
          value: valueNum,
          unit: unit,
          source: source,
          notes: notes.isEmpty ? null : notes,
        );
        if (!mounted) return;
        setState(() {
          _items = _items.map((m) => m.id == updated.id ? updated : m).toList();
          _error = null;
          _success = 'Measurement updated.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _delete(Measurement item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Measurement'),
        content: Text('Delete ${item.measurementType} (${item.value} ${item.unit})?'),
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
      await _api.deleteMeasurement(item.id);
      if (!mounted) return;
      setState(() {
        _items = _items.where((m) => m.id != item.id).toList();
        _success = 'Measurement deleted.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading measurements...');

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openMemberDialog(),
        icon: const Icon(Icons.straighten),
        label: const Text('Add'),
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
            if (_items.isEmpty)
              const FgEmptyState(
                icon: Icons.straighten,
                title: 'No measurements yet',
                subtitle: 'Tap Add below to save measurements to PostgreSQL.',
              )
            else
              ..._items.map(
                (item) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: AppTheme.softMintBg,
                      child: Icon(Icons.straighten, color: AppTheme.teal),
                    ),
                    title: Text(
                      '${item.measurementType}: ${item.value} ${item.unit}',
                      style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
                    ),
                    subtitle: Text(
                      '${_memberName(item.familyMemberId)} • ${item.category} • ${item.source}',
                    ),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.edit, color: AppTheme.teal),
                          onPressed: () => _openMemberDialog(existing: item),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C)),
                          onPressed: () => _delete(item),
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
