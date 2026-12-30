import 'package:flutter/material.dart';
import 'screens/auth_screen.dart';
import 'screens/events_screen.dart';
import 'screens/home_screen.dart';
import 'screens/members_screen.dart';
import 'screens/settings_screen.dart';
import 'services/api_service.dart';
import 'services/auth_service.dart';
import 'theme/app_theme.dart';

class FamilyGridApp extends StatefulWidget {
  const FamilyGridApp({super.key});

  @override
  State<FamilyGridApp> createState() => _FamilyGridAppState();
}

class _FamilyGridAppState extends State<FamilyGridApp> {
  int _currentIndex = 0;
  String _apiBaseUrl = ApiService.defaultBaseUrl;
  String? _jwtToken;
  AuthUser? _user;

  void _handleAuthenticated(AuthResult result) {
    setState(() {
      _jwtToken = result.token;
      _user = result.user;
    });
  }

  Future<void> _handleLogout() async {
    final token = _jwtToken;
    if (token != null) {
      try {
        await AuthService(baseUrl: _apiBaseUrl).logout(token);
      } catch (_) {
        // Clear local session even if backend is unreachable
      }
    }
    setState(() {
      _jwtToken = null;
      _user = null;
      _currentIndex = 0;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_user == null || _jwtToken == null) {
      return MaterialApp(
        title: 'FamilyGrid',
        theme: AppTheme.light(),
        home: AuthScreen(
          apiBaseUrl: _apiBaseUrl,
          onAuthenticated: _handleAuthenticated,
        ),
      );
    }

    final screens = [
      HomeScreen(apiBaseUrl: _apiBaseUrl),
      MembersScreen(apiBaseUrl: _apiBaseUrl),
      EventsScreen(apiBaseUrl: _apiBaseUrl),
      SettingsScreen(
        apiBaseUrl: _apiBaseUrl,
        onSaveApiBaseUrl: (next) => setState(() => _apiBaseUrl = next),
      ),
    ];

    final titles = ['FamilyGrid', 'Members', 'Events', 'Settings'];

    return MaterialApp(
      title: 'FamilyGrid',
      theme: AppTheme.light(),
      home: Scaffold(
        appBar: AppBar(
          title: Text(titles[_currentIndex]),
          actions: [
            IconButton(
              onPressed: _handleLogout,
              tooltip: 'Logout',
              icon: const Icon(Icons.logout),
            ),
          ],
        ),
        body: screens[_currentIndex],
        bottomNavigationBar: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) => setState(() => _currentIndex = index),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.home), label: 'Home'),
            NavigationDestination(icon: Icon(Icons.group), label: 'Members'),
            NavigationDestination(icon: Icon(Icons.event), label: 'Events'),
            NavigationDestination(icon: Icon(Icons.settings), label: 'Settings'),
          ],
        ),
      ),
    );
  }
}
