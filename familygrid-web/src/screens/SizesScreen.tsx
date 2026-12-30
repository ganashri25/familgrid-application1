import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native-web';
import { getSizes } from '../services/api';
import { SavedSize } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface SizesScreenProps {
  apiBaseUrl: string;
  token: string;
}

export const SizesScreen: React.FC<SizesScreenProps> = ({ apiBaseUrl, token }) => {
  const [sizes, setSizes] = useState<SavedSize[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSizes(await getSizes(apiBaseUrl, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sizes');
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
          <Text style={styles.title}>Saved Sizes</Text>
          <Text style={styles.subtitle}>Best-fitting brand sizes from PostgreSQL.</Text>
        </View>
        <Pressable style={styles.button} onPress={load}>
          <Text style={styles.buttonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {error && <View style={styles.errorBanner}><Text style={styles.bannerText}>{error}</Text></View>}
      {!loading && !error && sizes.length === 0 && (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No saved sizes yet</Text></View>
      )}

      {sizes.map((s) => (
        <View key={s.id} style={styles.card}>
          <Text style={styles.itemTitle}>{s.category} • Size {s.sizeLabel}</Text>
          <Text style={styles.itemMeta}>{s.fitPreference} fit • {s.confidence}</Text>
          {s.notes && <Text style={styles.notes}>{s.notes}</Text>}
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
  card: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.lg, borderWidth: 1.5, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: colors.mint, gap: 4 },
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.teal },
  notes: { fontSize: 13, color: colors.textSecondary },
});
