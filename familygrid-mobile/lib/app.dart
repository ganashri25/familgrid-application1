import 'package:flutter/material.dart';
import 'providers/auth_state.dart';
import 'routes/app_routes.dart';
import 'screens/welcome_screen.dart';
import 'screens/auth_screen.dart';
import 'screens/brands_screen.dart';
import 'screens/home_screen.dart';
import 'screens/members_screen.dart';
import 'screens/measurements_screen.dart';
import 'screens/notes_screen.dart';
import 'screens/purchases_screen.dart';
import 'screens/settings_screen.dart';
import 'screens/sizes_screen.dart';
import 'theme/app_theme.dart';

class FamilyGridApp extends StatefulWidget {
  const FamilyGridApp({super.key});

  @override
  State<FamilyGridApp> createState() => _FamilyGridAppState();
}

class _FamilyGridAppState extends State<FamilyGridApp> {
  final AuthState _authState = AuthState();
  int _tabIndex = 0;
  String _unauthView = 'welcome';

  @override
  void dispose() {
    _authState.dispose();
    super.dispose();
  }

  Scaffold _shell({required String title, required Widget body, bool showNav = false}) {
    return Scaffold(
      appBar: AppBar(
        title: Text(title),
        actions: [
          if (_authState.isAuthenticated)
            IconButton(
              onPressed: _authState.logout,
              tooltip: 'Logout',
              icon: const Icon(Icons.logout),
            ),
        ],
      ),
      body: body,
      bottomNavigationBar: showNav
          ? NavigationBar(
              selectedIndex: _tabIndex,
              onDestinationSelected: (i) => setState(() => _tabIndex = i),
              destinations: const [
                NavigationDestination(icon: Icon(Icons.home), label: 'Home'),
                NavigationDestination(icon: Icon(Icons.group), label: 'Members'),
                NavigationDestination(icon: Icon(Icons.sell), label: 'Brands'),
                NavigationDestination(icon: Icon(Icons.settings), label: 'Settings'),
              ],
            )
          : null,
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _authState,
      builder: (context, _) {
        if (!_authState.isAuthenticated) {
          return MaterialApp(
            title: 'FamilyGrid',
            theme: AppTheme.light(),
            home: _unauthView == 'welcome'
                ? WelcomeScreen(
                    onGetStarted: () => setState(() => _unauthView = 'signup'),
                    onLogin: () => setState(() => _unauthView = 'login'),
                  )
                : AuthScreen(
                    apiBaseUrl: _authState.apiBaseUrl,
                    startInSignup: _unauthView == 'signup',
                    onBackToWelcome: () => setState(() => _unauthView = 'welcome'),
                    onAuthenticated: _authState.setSession,
                  ),
          );
        }

        final tabScreens = [
          HomeScreen(authState: _authState),
          MembersScreen(authState: _authState),
          BrandsScreen(authState: _authState),
          SettingsScreen(
            apiBaseUrl: _authState.apiBaseUrl,
            onSaveApiBaseUrl: _authState.updateApiBaseUrl,
          ),
        ];
        final tabTitles = ['FamilyGrid', 'Members', 'Brands', 'Settings'];

        return MaterialApp(
          title: 'FamilyGrid',
          theme: AppTheme.light(),
          initialRoute: AppRoutes.home,
          onGenerateRoute: (settings) {
            switch (settings.name) {
              case AppRoutes.members:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Members',
                    body: MembersScreen(authState: _authState),
                  ),
                );
              case AppRoutes.measurements:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Measurements',
                    body: MeasurementsScreen(authState: _authState),
                  ),
                );
              case AppRoutes.brands:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Brands',
                    body: BrandsScreen(authState: _authState),
                  ),
                );
              case AppRoutes.sizes:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Sizes',
                    body: SizesScreen(authState: _authState),
                  ),
                );
              case AppRoutes.purchases:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Purchases',
                    body: PurchasesScreen(authState: _authState),
                  ),
                );
              case AppRoutes.notes:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Notes',
                    body: NotesScreen(authState: _authState),
                  ),
                );
              case AppRoutes.settings:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: 'Settings',
                    body: SettingsScreen(
                      apiBaseUrl: _authState.apiBaseUrl,
                      onSaveApiBaseUrl: _authState.updateApiBaseUrl,
                    ),
                  ),
                );
              case AppRoutes.home:
              default:
                return MaterialPageRoute(
                  builder: (_) => _shell(
                    title: tabTitles[_tabIndex],
                    body: tabScreens[_tabIndex],
                    showNav: true,
                  ),
                );
            }
          },
        );
      },
    );
  }
}
