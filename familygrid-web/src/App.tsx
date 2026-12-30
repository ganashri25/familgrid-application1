import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native-web';
import { NavBar } from './components/NavBar';
import { HomeScreen } from './screens/HomeScreen';
import { MembersScreen } from './screens/MembersScreen';
import { EventsScreen } from './screens/EventsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { DEFAULT_API_BASE_URL } from './services/api';
import { TabKey } from './types/api';
import { colors, spacing } from './theme/palette';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);

  return (
    <View style={styles.root}>
      <NavBar activeTab={activeTab} onSelect={setActiveTab} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.inner}>
          {activeTab === 'home' && <HomeScreen apiBaseUrl={apiBaseUrl} />}
          {activeTab === 'members' && <MembersScreen apiBaseUrl={apiBaseUrl} />}
          {activeTab === 'events' && <EventsScreen apiBaseUrl={apiBaseUrl} />}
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
    maxWidth: 860,
  },
});
