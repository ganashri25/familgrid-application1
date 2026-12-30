import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class MembersScreen extends StatefulWidget {
  final AuthState authState;

  const MembersScreen({super.key, required this.authState});

  @override
  State<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends State<MembersScreen> {
  static const _relationships = [
    'self',
    'spouse',
    'partner',
    'child',
    'parent',
    'sibling',
    'grandparent',
    'other',
    'member',
  ];

  List<FamilyMember> _members = [];
  String _source = '';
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
      final result = await _api.getMembers();
      if (!mounted) return;
      setState(() {
        _members = result.members;
        _source = result.source;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openMemberDialog({FamilyMember? existing}) async {
    final nameCtrl = TextEditingController(text: existing?.fullName ?? '');
    final emailCtrl = TextEditingController(text: existing?.email ?? '');
    final genderCtrl = TextEditingController(text: existing?.gender ?? '');
    final birthDateCtrl = TextEditingController(text: existing?.birthDate ?? '');
    String relationship = existing?.relationship ?? 'member';
    if (!_relationships.contains(relationship)) relationship = 'member';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Member' : 'Edit Member'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Full Name *'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  value: relationship,
                  decoration: const InputDecoration(labelText: 'Relationship'),
                  items: _relationships
                      .map((r) => DropdownMenuItem(value: r, child: Text(r)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => relationship = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Email (optional)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: genderCtrl,
                  decoration: const InputDecoration(labelText: 'Gender (optional)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: birthDateCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Birth Date (YYYY-MM-DD)',
                  ),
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

    if (saved != true) {
      nameCtrl.dispose();
      emailCtrl.dispose();
      genderCtrl.dispose();
      birthDateCtrl.dispose();
      return;
    }

    final name = nameCtrl.text.trim();
    final email = emailCtrl.text.trim();
    final gender = genderCtrl.text.trim();
    final birthDate = birthDateCtrl.text.trim();
    nameCtrl.dispose();
    emailCtrl.dispose();
    genderCtrl.dispose();
    birthDateCtrl.dispose();

    if (name.isEmpty) {
      setState(() {
        _error = 'Full name is required.';
        _success = null;
      });
      return;
    }
    if (email.isNotEmpty &&
        !RegExp(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
            .hasMatch(email)) {
      setState(() {
        _error = 'Please enter a valid email address.';
        _success = null;
      });
      return;
    }
    if (birthDate.isNotEmpty &&
        !RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(birthDate)) {
      setState(() {
        _error = 'Birth date must be formatted as YYYY-MM-DD.';
        _success = null;
      });
      return;
    }

    setState(() {
      _error = null;
      _success = null;
    });

    try {
      if (existing == null) {
        final userId = widget.authState.user?.id ?? '';
        final created = await _api.createMember(
          userId: userId,
          fullName: name,
          relationship: relationship,
          gender: gender.isEmpty ? null : gender,
          birthDate: birthDate.isEmpty ? null : birthDate,
          email: email.isEmpty ? null : email,
        );
        if (!mounted) return;
        setState(() {
          _members = [..._members, created];
          _success = 'Added ${created.fullName}.';
        });
      } else {
        final updated = await _api.updateMember(
          id: existing.id,
          fullName: name,
          relationship: relationship,
          gender: gender.isEmpty ? null : gender,
          birthDate: birthDate.isEmpty ? null : birthDate,
          email: email.isEmpty ? null : email,
        );
        if (!mounted) return;
        setState(() {
          _members = _members
              .map((m) => m.id == updated.id ? updated : m)
              .toList();
          _success = 'Updated ${updated.fullName}.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _confirmAndDelete(FamilyMember member) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Member'),
        content: Text(
          'Are you sure you want to delete ${member.fullName}? This cannot be undone.',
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

    setState(() {
      _error = null;
      _success = null;
    });

    try {
      await _api.deleteMember(member.id);
      if (!mounted) return;
      // Immediately remove the deleted member from UI state
      setState(() {
        _members = _members.where((m) => m.id != member.id).toList();
        _success = 'Deleted ${member.fullName}.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading members...');

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openMemberDialog(),
        icon: const Icon(Icons.person_add),
        label: const Text('Add Member'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
          children: [
            if (_source.isNotEmpty)
              Align(
                alignment: Alignment.centerLeft,
                child: FgBadge(label: 'SOURCE: ${_source.toUpperCase()}'),
              ),
            if (_error != null) ...[
              const SizedBox(height: 10),
              FgStatusBanner(message: _error!, isError: true),
            ],
            if (_success != null) ...[
              const SizedBox(height: 10),
              FgStatusBanner(message: _success!),
            ],
            const SizedBox(height: 12),
            if (_members.isEmpty)
              const FgEmptyState(
                icon: Icons.group,
                title: 'No family members yet',
                subtitle: 'Tap "Add Member" below to save a member to PostgreSQL.',
              )
            else
              ..._members.map(
                (m) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              backgroundColor: AppTheme.navy,
                              child: Text(
                                m.fullName.isNotEmpty
                                    ? m.fullName[0].toUpperCase()
                                    : '?',
                                style: const TextStyle(
                                  color: AppTheme.mint,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    m.fullName,
                                    style: const TextStyle(
                                      color: AppTheme.navy,
                                      fontSize: 16,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                  Text(
                                    [
                                      m.relationship,
                                      if (m.email != null) m.email!,
                                      if (m.birthDate != null) 'Born ${m.birthDate!}',
                                    ].join(' • '),
                                    style: const TextStyle(
                                      color: AppTheme.textSecondary,
                                      fontSize: 13,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            FgBadge(
                              label: m.relationship.toUpperCase(),
                              backgroundColor: AppTheme.coral,
                            ),
                          ],
                        ),
                        const Divider(height: 16),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            TextButton.icon(
                              onPressed: () => _openMemberDialog(existing: m),
                              icon: const Icon(Icons.edit, color: AppTheme.teal, size: 18),
                              label: const Text('Edit', style: TextStyle(color: AppTheme.teal)),
                            ),
                            const SizedBox(width: 8),
                            TextButton.icon(
                              onPressed: () => _confirmAndDelete(m),
                              icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C), size: 18),
                              label: const Text('Delete', style: TextStyle(color: Color(0xFFB91C1C))),
                            ),
                          ],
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
