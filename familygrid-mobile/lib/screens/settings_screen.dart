import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

class SettingsScreen extends StatefulWidget {
  final String apiBaseUrl;
  final ValueChanged<String> onSaveApiBaseUrl;

  const SettingsScreen({
    super.key,
    required this.apiBaseUrl,
    required this.onSaveApiBaseUrl,
  });

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.apiBaseUrl);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _save() {
    final cleaned = _controller.text.trim().replaceAll(RegExp(r'/+$'), '');
    if (cleaned.isEmpty) return;
    widget.onSaveApiBaseUrl(cleaned);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: AppTheme.navy,
        content: Text(
          'API URL updated',
          style: TextStyle(color: AppTheme.mint, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Backend Base URL',
                  style: TextStyle(
                    color: AppTheme.navy,
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _controller,
                  style: const TextStyle(color: AppTheme.navy),
                  decoration: const InputDecoration(
                    hintText: 'http://10.0.2.2:8080',
                  ),
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: _save,
                  icon: const Icon(Icons.save),
                  label: const Text('Save API URL'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
