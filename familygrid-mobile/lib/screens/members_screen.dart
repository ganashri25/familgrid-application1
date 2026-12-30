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
  List<FamilyMember> _members = [];
  String _source = '';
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
      ).getMembers();
      setState(() {
        _members = result.members;
        _source = result.source;
      });
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading members...');
    if (_error != null) return FgErrorState(message: _error!, onRetry: _load);
    if (_members.isEmpty) {
      return const FgEmptyState(
        icon: Icons.group,
        title: 'No family members yet',
        subtitle: 'Add members via the backend API once PostgreSQL is connected.',
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_source.isNotEmpty)
            Align(
              alignment: Alignment.centerLeft,
              child: FgBadge(label: 'SOURCE: ${_source.toUpperCase()}'),
            ),
          const SizedBox(height: 12),
          ..._members.map(
            (m) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                leading: CircleAvatar(
                  backgroundColor: AppTheme.navy,
                  child: Text(
                    m.fullName.isNotEmpty ? m.fullName[0].toUpperCase() : '?',
                    style: const TextStyle(
                      color: AppTheme.mint,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                title: Text(
                  m.fullName,
                  style: const TextStyle(
                    color: AppTheme.navy,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                subtitle: Text(
                  m.email != null ? '${m.relationship} • ${m.email}' : m.relationship,
                ),
                trailing: FgBadge(
                  label: m.relationship.toUpperCase(),
                  backgroundColor: AppTheme.coral,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
