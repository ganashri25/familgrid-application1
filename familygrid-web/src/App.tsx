import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator } from 'react-native-web';
import { NavBar } from './components/NavBar';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { AuthScreen } from './screens/AuthScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { MembersScreen } from './screens/MembersScreen';
import { MeasurementsScreen } from './screens/MeasurementsScreen';
import { BrandsScreen } from './screens/BrandsScreen';
import { SizesScreen } from './screens/SizesScreen';
import { PurchasesScreen } from './screens/PurchasesScreen';
import { NotesScreen } from './screens/NotesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { DEFAULT_API_BASE_URL } from './services/api';
import { AuthResponse, getMe, logout, UserSummary } from './services/authApi';
import { TabKey } from './types/api';
import { colors, spacing } from './theme/palette';

const TOKEN_STORAGE_KEY = 'familygrid_jwt_token';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<UserSummary | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(!!token);
  const [unauthView, setUnauthView] = useState<'welcome' | 'login' | 'signup'>('welcome');

  useEffect(() => {
    if (!token) {
      setUser(null);
      setCheckingSession(false);
      return;
    }
    let active = true;
    setCheckingSession(true);
    getMe(apiBaseUrl, token)
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          setToken(null);
          setUser(null);
          try {
            window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [apiBaseUrl, token]);

  const handleAuthenticated = (auth: AuthResponse) => {
    setToken(auth.token);
    setUser(auth.user);
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await logout(apiBaseUrl, token);
      } catch {
        // Clear local session even if backend is unreachable
      }
    }
    setToken(null);
    setUser(null);
    setActiveTab('home');
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  if (checkingSession) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.teal} />
      </View>
    );
  }

  if (!user || !token) {
    if (unauthView === 'welcome') {
      return (
        <WelcomeScreen
          onGetStarted={() => setUnauthView('signup')}
          onLogin={() => setUnauthView('login')}
        />
      );
    }
    return (
      <AuthScreen
        apiBaseUrl={apiBaseUrl}
        initialMode={unauthView}
        onBackToWelcome={() => setUnauthView('welcome')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <View style={styles.root}>
      <NavBar
        activeTab={activeTab}
        onSelect={setActiveTab}
        userEmail={user.email}
        onLogout={handleLogout}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.inner}>
          {activeTab === 'home' && (
            <HomeScreen
              apiBaseUrl={apiBaseUrl}
              token={token}
              userName={user.fullName}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'search' && (
            <SearchScreen
              apiBaseUrl={apiBaseUrl}
              token={token}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'members' && (
            <MembersScreen apiBaseUrl={apiBaseUrl} token={token} userId={user.id} />
          )}
          {activeTab === 'measurements' && (
            <MeasurementsScreen apiBaseUrl={apiBaseUrl} token={token} />
          )}
          {activeTab === 'brands' && (
            <BrandsScreen apiBaseUrl={apiBaseUrl} token={token} />
          )}
          {activeTab === 'sizes' && (
            <SizesScreen apiBaseUrl={apiBaseUrl} token={token} />
          )}
          {activeTab === 'purchases' && (
            <PurchasesScreen apiBaseUrl={apiBaseUrl} token={token} />
          )}
          {activeTab === 'notes' && (
            <NotesScreen apiBaseUrl={apiBaseUrl} token={token} userId={user.id} />
          )}
          {activeTab === 'settings' && (
            <SettingsScreen
              apiBaseUrl={apiBaseUrl}
              onChangeApiBaseUrl={setApiBaseUrl}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  root: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    backgroundColor: colors.cream,
  },
  content: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 1120,
  },
});
