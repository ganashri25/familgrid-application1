# FamilyGrid Mobile (Flutter Android App)

Real Flutter Android app connected to the **FamilyGrid Kotlin Ktor API** — no placeholder data for working features.

## Architecture
```text
familygrid-mobile/lib/
├── main.dart
├── app.dart                      # Auth gate + named routing + bottom navigation
├── providers/auth_state.dart     # ChangeNotifier JWT authentication & API URL state
├── routes/app_routes.dart        # Named route constants
├── models/api_models.dart        # DTOs for health, members, brands, measurements, sizes, purchases, notes
├── services/
│   ├── api_service.dart          # Authenticated HTTP client for all /api/* endpoints
│   └── auth_service.dart         # Real JWT signup, login, logout, forgot & reset password
├── theme/app_theme.dart          # FamilyGrid palette + Inter (400/500/600) typography
├── widgets/fg_widgets.dart       # Reusable FgBadge, FgStatusBanner, FgLoadingView, FgEmptyState, FgErrorState
└── screens/
    ├── auth_screen.dart
    ├── home_screen.dart
    ├── members_screen.dart
    ├── brands_screen.dart
    ├── sizes_screen.dart
    ├── purchases_screen.dart
    ├── notes_screen.dart
    └── settings_screen.dart
```

## Run (once Flutter SDK is installed)
```powershell
cd familygrid-mobile
flutter create . --org com.familygrid --project-name familygrid_mobile
flutter pub get
flutter test
flutter run
```
> Default API URL for Android Emulator is `http://10.0.2.2:8080`. Update it in **Settings** if running on a physical device or iOS simulator.
