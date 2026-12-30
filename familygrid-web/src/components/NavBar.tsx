import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native-web';
import { TabKey } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface NavBarProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  userEmail?: string;
  onLogout?: () => void;
}

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'home', label: 'Home', icon: '⌂' },
  { key: 'members', label: 'Members', icon: '☺' },
  { key: 'events', label: 'Events', icon: '◷' },
  { key: 'settings', label: 'Settings', icon: '⚙' },
];

export const NavBar: React.FC<NavBarProps> = ({ activeTab, onSelect, userEmail, onLogout }) => {
  return (
    <View style={styles.container}>
      <View style={styles.brandWrap}>
        <View style={styles.logoDot}>
          <Text style={styles.logoLetter}>F</Text>
        </View>
        <View>
          <Text style={styles.brand}>FamilyGrid</Text>
          <Text style={styles.tagline}>Stay connected</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelect(tab.key)}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabTextActive]}>
                {tab.icon}
              </Text>
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
        {onLogout && (
          <Pressable onPress={onLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>
              {userEmail ? `Logout` : 'Sign Out'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 3,
    borderBottomColor: colors.mint,
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoDot: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '600',
  },
  brand: {
    color: colors.cream,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  tagline: {
    color: colors.mint,
    fontSize: 12,
    fontWeight: '600',
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 248, 237, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  tabButtonActive: {
    backgroundColor: colors.mint,
    borderColor: colors.mint,
  },
  tabIcon: {
    color: colors.cream,
    fontSize: 14,
    fontWeight: '500',
  },
  tabText: {
    color: colors.cream,
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.navy,
  },
  logoutButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.coral,
  },
  logoutText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '600',
  },
});
