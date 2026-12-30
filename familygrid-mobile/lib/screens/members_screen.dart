import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class MembersScreen extends StatefulWidget {
  final String apiBaseUrl;

  const MembersScreen({super.key, required this.apiBaseUrl});

  @override
  State<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends State<MembersScreen> {
  List<FamilyMember> _members = [];
  String _source = 'unknown';
  String? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _loadMembers();
  }

  Future<void> _loadMembers() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await ApiService(baseUrl: widget.apiBaseUrl).getMembers();
      setState(() {
        _members = result.members;
        _source = result.source;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: AppTheme.teal));
    }
    if (_error != null) {
      return Padding(
        padding: const EdgeInsets.all(16),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppTheme.softCoralBg,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppTheme.coral, width: 1.5),
          ),
          child: Text(
            'Error loading members:\n$_error',
            style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w600),
          ),
        ),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: AppTheme.mint,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              'SOURCE: ${_source.toUpperCase()}',
              style: const TextStyle(
                color: AppTheme.navy,
                fontSize: 12,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        ..._members.map(
          (member) => Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: AppTheme.navy,
                child: Text(
                  member.fullName.isNotEmpty
                      ? member.fullName[0].toUpperCase()
                      : '?',
                  style: const TextStyle(
                    color: AppTheme.mint,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              title: Text(
                member.fullName,
                style: const TextStyle(
                  color: AppTheme.navy,
                  fontWeight: FontWeight.w700,
                ),
              ),
              subtitle: Text(
                member.email != null
                    ? '${member.role} • ${member.email}'
                    : member.role,
                style: const TextStyle(color: AppTheme.textSecondary),
              ),
              trailing: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppTheme.coral,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  member.role,
                  style: const TextStyle(
                    color: AppTheme.navy,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
