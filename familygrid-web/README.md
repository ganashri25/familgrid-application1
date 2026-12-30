# FamilyGrid Web (React Native Web + Vite + TypeScript)

Starter web frontend built with real React Native primitives via `react-native-web`.

## Folder Structure
```text
familygrid-web/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── components/NavBar.tsx
    ├── screens/
    │   ├── HomeScreen.tsx
    │   ├── MembersScreen.tsx
    │   ├── EventsScreen.tsx
    │   └── SettingsScreen.tsx
    ├── services/api.ts
    └── types/api.ts
```

## Run
```powershell
cd familygrid-web
npm install
npm run dev
```

Build for production:
```powershell
npm run build
```
