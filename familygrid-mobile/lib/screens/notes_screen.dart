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
      final notes = await _api.getNotes();
      if (!mounted) return;
      setState(() {
        _members = membersRes.members;
        _notes = notes;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _memberName(String? id) {
    if (id == null) return 'General';
    for (final m in _members) {
      if (m.id == id) return m.fullName;
    }
    return 'General';
  }

  Future<void> _openDialog({NoteItem? existing}) async {
    final titleCtrl = TextEditingController(text: existing?.title ?? '');
    final contentCtrl = TextEditingController(text: existing?.content ?? '');
    String? memberId = existing?.familyMemberId;

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add Note' : 'Edit Note'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_members.isNotEmpty)
                  DropdownButtonFormField<String?>(
                    value: memberId,
                    decoration: const InputDecoration(labelText: 'Family Member (optional)'),
                    items: [
                      const DropdownMenuItem<String?>(value: null, child: Text('General')),
                      ..._members.map(
                        (m) => DropdownMenuItem<String?>(value: m.id, child: Text(m.fullName)),
                      ),
                    ],
                    onChanged: (v) => setDialogState(() => memberId = v),
                  ),
                const SizedBox(height: 10),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Title (optional)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: contentCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Content *'),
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

    final title = titleCtrl.text.trim();
    final content = contentCtrl.text.trim();
    titleCtrl.dispose();
    contentCtrl.dispose();

    if (saved != true) return;
    if (content.isEmpty) {
      setState(() {
        _error = 'Note content is required.';
        _success = null;
      });
      return;
    }

    try {
      if (existing == null) {
        final userId = widget.authState.user?.id ?? '';
        await _api.createNote(
          userId: userId,
          familyMemberId: memberId,
          title: title.isEmpty ? null : title,
          content: content,
        );
        if (!mounted) return;
        setState(() => _success = 'Note saved.');
      } else {
        await _api.updateNote(
          id: existing.id,
          familyMemberId: memberId,
          title: title.isEmpty ? null : title,
          content: content,
        );
        if (!mounted) return;
        setState(() => _success = 'Note updated.');
      }
      await _load();
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _delete(NoteItem note) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Note'),
        content: Text('Delete "${note.title?.isNotEmpty == true ? note.title! : 'Family Note'}"?'),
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
      await _api.deleteNote(note.id);
      if (!mounted) return;
      setState(() => _success = 'Note deleted.');
      await _load();
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const FgLoadingView(label: 'Loading notes...');

    return Scaffold(
      backgroundColor: AppTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppTheme.teal,
        foregroundColor: Colors.white,
        onPressed: () => _openDialog(),
        icon: const Icon(Icons.note_add),
        label: const Text('Add Note'),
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
            if (_notes.isEmpty)
              const FgEmptyState(
                icon: Icons.note,
                title: 'No notes yet',
                subtitle: 'Tap Add Note below to save reminders to PostgreSQL.',
              )
            else
              ..._notes.map(
                (n) => Card(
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
                    subtitle: Text('${_memberName(n.familyMemberId)} • ${n.content}'),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(icon: const Icon(Icons.edit, color: AppTheme.teal), onPressed: () => _openDialog(existing: n)),
                        IconButton(icon: const Icon(Icons.delete_outline, color: Color(0xFFB91C1C)), onPressed: () => _delete(n)),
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
