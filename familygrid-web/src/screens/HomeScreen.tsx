import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native-web';
import {
  getBrands,
  getHealth,
  getMembers,
  getPurchases,
  getSizes,
} from '../services/api';
import {
  Brand,
  FamilyMember,
  HealthResponse,
  Purchase,
  SavedSize,
  TabKey,
} from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface HomeScreenProps {
  apiBaseUrl: string;
  token: string;
  userName?: string;
  onNavigate: (tab: TabKey) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  apiBaseUrl,
  token,
  userName,
  onNavigate,
}) => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [sizes, setSizes] = useState<SavedSize[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrors([]);
    const nextErrors: string[] = [];

    const [healthRes, membersRes, sizesRes, brandsRes, purchasesRes] =
      await Promise.allSettled([
        getHealth(apiBaseUrl, token),
        getMembers(apiBaseUrl, token),
        getSizes(apiBaseUrl, token),
        getBrands(apiBaseUrl, token),
        getPurchases(apiBaseUrl, token),
      ]);

    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value);
    } else {
      setHealth(null);
      nextErrors.push('Health check failed');
    }

    if (membersRes.status === 'fulfilled') {
      setMembers(membersRes.value.members);
    } else {
      setMembers([]);
      nextErrors.push('Members unavailable');
    }

    if (sizesRes.status === 'fulfilled') {
      setSizes(sizesRes.value);
    } else {
      setSizes([]);
      nextErrors.push('Sizes unavailable');
    }

    if (brandsRes.status === 'fulfilled') {
      setBrands(brandsRes.value);
    } else {
      setBrands([]);
      nextErrors.push('Brands unavailable');
    }

    if (purchasesRes.status === 'fulfilled') {
      setPurchases(purchasesRes.value);
    } else {
      setPurchases([]);
      nextErrors.push('Purchases unavailable');
    }

    setErrors(nextErrors);
    setLoading(false);
  }, [apiBaseUrl, token]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const dbConnected = health?.database === 'connected';

  return (
    <View style={styles.container}>
      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTop}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroEyebrow}>FAMILYGRID DASHBOARD</Text>
            <Text style={styles.title}>
              {userName ? `Welcome back, ${userName}` : 'FamilyGrid Dashboard'}
            </Text>
            <Text style={styles.subtitle}>
              Live overview of your family members, saved sizes, brands, and recent purchases from PostgreSQL.
            </Text>
          </View>
          <View style={[styles.statusBadge, dbConnected ? styles.badgeMint : styles.badgeCoral]}>
            <Text style={styles.statusBadgeText}>
              {loading ? 'LOADING...' : dbConnected ? 'DB CONNECTED' : 'DB OFFLINE'}
            </Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <Pressable style={styles.heroRefreshBtn} onPress={loadDashboard}>
            <Text style={styles.heroRefreshText}>↻ Refresh Dashboard</Text>
          </Pressable>
          <Pressable style={styles.heroSecondaryBtn} onPress={() => onNavigate('notes')}>
            <Text style={styles.heroSecondaryText}>Open Notes</Text>
          </Pressable>
          <Pressable style={styles.heroSecondaryBtn} onPress={() => onNavigate('settings')}>
            <Text style={styles.heroSecondaryText}>Settings</Text>
          </Pressable>
        </View>
      </View>

      {errors.length > 0 && !loading && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorTitle}>Some live data could not be loaded:</Text>
          <Text style={styles.errorText}>
            {errors.join(' • ')}. Make sure the Kotlin backend ({apiBaseUrl}) and PostgreSQL database are running.
          </Text>
        </View>
      )}

      {loading && <ActivityIndicator size="small" color={colors.teal} />}

      {/* Summary Stat Cards */}
      <View style={styles.statsGrid}>
        <Pressable style={styles.statCard} onPress={() => onNavigate('members')}>
          <Text style={styles.statValue}>{members.length}</Text>
          <Text style={styles.statLabel}>Family Members</Text>
          <Text style={styles.statLink}>View Members →</Text>
        </Pressable>

        <Pressable style={styles.statCard} onPress={() => onNavigate('sizes')}>
          <Text style={styles.statValue}>{sizes.length}</Text>
          <Text style={styles.statLabel}>Saved Sizes</Text>
          <Text style={styles.statLink}>View Sizes →</Text>
        </Pressable>

        <Pressable style={styles.statCard} onPress={() => onNavigate('brands')}>
          <Text style={styles.statValue}>{brands.length}</Text>
          <Text style={styles.statLabel}>Brands</Text>
          <Text style={styles.statLink}>View Brands →</Text>
        </Pressable>

        <Pressable style={styles.statCard} onPress={() => onNavigate('purchases')}>
          <Text style={styles.statValue}>{purchases.length}</Text>
          <Text style={styles.statLabel}>Recent Purchases</Text>
          <Text style={styles.statLink}>View Purchases →</Text>
        </Pressable>
      </View>

      {/* Live Preview Panels */}
      <View style={styles.panelGrid}>
        {/* Family Members */}
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Family Members</Text>
            <Pressable style={styles.smallBtn} onPress={() => onNavigate('members')}>
              <Text style={styles.smallBtnText}>Manage</Text>
            </Pressable>
          </View>
          {members.length === 0 ? (
            <Text style={styles.emptyText}>No family members loaded from the database yet.</Text>
          ) : (
            members.slice(0, 4).map((m) => (
              <View key={m.id} style={styles.rowItem}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{m.fullName.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{m.fullName}</Text>
                  <Text style={styles.rowMeta}>{m.relationship}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Saved Sizes */}
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Saved Sizes</Text>
            <Pressable style={styles.smallBtn} onPress={() => onNavigate('sizes')}>
              <Text style={styles.smallBtnText}>Open</Text>
            </Pressable>
          </View>
          {sizes.length === 0 ? (
            <Text style={styles.emptyText}>No saved sizes found in PostgreSQL yet.</Text>
          ) : (
            sizes.slice(0, 4).map((s) => (
              <View key={s.id} style={styles.rowItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>
                    {s.category} • Size {s.sizeLabel}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {s.fitPreference} fit • {s.confidence}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Brands */}
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Brands</Text>
            <Pressable style={styles.smallBtn} onPress={() => onNavigate('brands')}>
              <Text style={styles.smallBtnText}>Manage</Text>
            </Pressable>
          </View>
          {brands.length === 0 ? (
            <Text style={styles.emptyText}>No brands saved in PostgreSQL yet.</Text>
          ) : (
            <View style={styles.chipWrap}>
              {brands.slice(0, 8).map((b) => (
                <View key={b.id} style={styles.brandChip}>
                  <Text style={styles.brandChipText}>{b.name}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Purchases */}
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Recent Purchases</Text>
            <Pressable style={styles.smallBtn} onPress={() => onNavigate('purchases')}>
              <Text style={styles.smallBtnText}>Open</Text>
            </Pressable>
          </View>
          {purchases.length === 0 ? (
            <Text style={styles.emptyText}>No recent purchases recorded in PostgreSQL yet.</Text>
          ) : (
            purchases.slice(0, 4).map((p) => (
              <View key={p.id} style={styles.rowItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{p.itemName}</Text>
                  <Text style={styles.rowMeta}>
                    {p.category}
                    {p.sizeLabel ? ` • Size ${p.sizeLabel}` : ''}
                    {p.price != null ? ` • ${p.currency} ${p.price.toFixed(2)}` : ''}
                  </Text>
                </View>
                <View style={styles.pillCoral}>
                  <Text style={styles.pillText}>{p.status}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  heroBanner: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    borderLeftWidth: 6,
    borderLeftColor: colors.coral,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  heroTextWrap: { flex: 1, minWidth: 240, gap: 6 },
  heroEyebrow: {
    color: colors.mint,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  title: { fontSize: 26, fontWeight: '600', color: colors.cream },
  subtitle: { fontSize: 14, color: colors.cream, lineHeight: 21 },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  badgeMint: { backgroundColor: colors.mint },
  badgeCoral: { backgroundColor: colors.coral },
  statusBadgeText: { color: colors.navy, fontSize: 11, fontWeight: '600' },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  heroRefreshBtn: {
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.mint,
  },
  heroRefreshText: { color: colors.white, fontSize: 13, fontWeight: '500' },
  heroSecondaryBtn: {
    backgroundColor: 'rgba(255, 248, 237, 0.14)',
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 237, 0.35)',
  },
  heroSecondaryText: { color: colors.cream, fontSize: 13, fontWeight: '500' },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 4,
  },
  errorTitle: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  errorText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: 180,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: 4,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  statValue: { color: colors.navy, fontSize: 28, fontWeight: '600' },
  statLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
  statLink: { color: colors.teal, fontSize: 12, fontWeight: '600', marginTop: 4 },
  panelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  panel: {
    flex: 1,
    minWidth: 280,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  panelTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  smallBtn: {
    backgroundColor: colors.teal,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  smallBtnText: { color: colors.white, fontSize: 12, fontWeight: '500' },
  emptyText: { color: colors.textMuted, fontSize: 13, paddingVertical: spacing.sm },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.cream,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.mint, fontSize: 14, fontWeight: '600' },
  rowTitle: { color: colors.navy, fontSize: 14, fontWeight: '500' },
  rowMeta: { color: colors.textSecondary, fontSize: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingTop: 4 },
  brandChip: {
    backgroundColor: colors.softMintBg,
    borderWidth: 1,
    borderColor: colors.teal,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  brandChipText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  pillCoral: {
    backgroundColor: colors.coral,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  pillText: { color: colors.navy, fontSize: 11, fontWeight: '600' },
});
