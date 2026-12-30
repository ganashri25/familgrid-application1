# FamilyGrid Mobile (Flutter)

Starter Flutter mobile app with bottom-tab navigation and API integration to the Kotlin backend.

## Folder Structure
```text
familygrid-mobile/
├── pubspec.yaml
├── analysis_options.yaml
├── lib/
│   ├── main.dart
│   ├── app.dart
│   ├── models/api_models.dart
│   ├── services/api_service.dart
│   ├── theme/app_theme.dart
│   └── screens/
│       ├── home_screen.dart
│       ├── members_screen.dart
│       ├── events_screen.dart
│       └── settings_screen.dart
└── test/widget_test.dart
```

## Setup & Run (once Flutter SDK is installed)
```powershell
cd familygrid-mobile
flutter create . --org com.familygrid --project-name familygrid_mobile
flutter pub get
flutter test
flutter run
```
> Note: `http://10.0.2.2:8080` is the default URL for Android Emulator. For iOS Simulator or Web, update the URL in the Settings tab to `http://localhost:8080`.
