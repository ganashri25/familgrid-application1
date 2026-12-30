import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native-web';
import { getPurchases } from '../services/api';
import { Purchase } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface PurchasesScreenProps {
  apiBaseUrl: string;
  token: string;
}

export const PurchasesScreen: React.FC<PurchasesScreenProps> = ({ apiBaseUrl, token }) => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setPurchases(await getPurchases(apiBaseUrl, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchases');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [apiBaseUrl, token]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Purchases</Text>
          <Text style={styles.subtitle}>Order history and fit ratings from PostgreSQL.</Text>
        </View>
        <Pressable style={styles.button} onPress={load}>
          <Text style={styles.buttonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {error && <View style={styles.errorBanner}><Text style={styles.bannerText}>{error}</Text></View>}
      {!loading && !error && purchases.length === 0 && (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No purchases recorded yet</Text></View>
      )}

      {purchases.map((p) => (
        <View key={p.id} style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.itemTitle}>{p.itemName}</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{p.status.toUpperCase()}</Text>
            </View>
          </View>
          <Text style={styles.itemMeta}>
            {p.category}
            {p.sizeLabel ? ` • Size ${p.sizeLabel}` : ''}
            {p.price != null ? ` • ${p.currency} ${p.price.toFixed(2)}` : ''}
            {` • ${p.purchasedAt}`}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary },
  button: { backgroundColor: colors.teal, paddingHorizontal: spacing.lg, paddingVertical: 9, borderRadius: radii.sm },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  errorBanner: { backgroundColor: colors.softCoralBg, borderWidth: 1.5, borderColor: colors.coral, borderRadius: radii.sm, padding: spacing.md },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.xl, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  card: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.lg, borderWidth: 1.5, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: colors.coral, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.textSecondary },
  statusBadge: { backgroundColor: colors.mint, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radii.pill },
  statusText: { color: colors.navy, fontSize: 11, fontWeight: '600' },
});
