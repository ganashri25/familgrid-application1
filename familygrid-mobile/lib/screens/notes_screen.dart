import 'package:flutter/material.dart';
import '../models/api_models.dart';
import '../providers/auth_state.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/fg_widgets.dart';

class NotesScreen extends StatefulWidget {
  final AuthState authState;

  const NotesScreen({super.key, required this.authState});

  @override
  State<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends State<NotesScreen> {
  List<NoteItem> _notes = [];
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
      ).getNotes();
      setState(() => _notes = result);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading notes...');
    if (_error != null) return FgErrorState(message: _error!, onRetry: _load);
    if (_notes.isEmpty) {
      return const FgEmptyState(
        icon: Icons.note,
        title: 'No notes yet',
        subtitle: 'Fit tips and shopping reminders from PostgreSQL appear here.',
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _notes.length,
        itemBuilder: (context, index) {
          final n = _notes[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.softCoralBg,
                child: Icon(Icons.note, color: AppTheme.navy),
              ),
              title: Text(
                n.title?.isNotEmpty == true ? n.title! : 'Family Note',
                style: const TextStyle(color: AppTheme.navy, fontWeight: FontWeight.w500),
              ),
              subtitle: Text(n.content),
            ),
          );
        },
      ),
    );
  }
}
